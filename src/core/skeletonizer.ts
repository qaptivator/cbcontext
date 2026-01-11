type BlockMode = 'full' | 'signature'

interface LanguageConfig {
	blocks: { pattern: RegExp; mode: BlockMode }[]
	keepPatterns: RegExp[]
	ignorePatterns: RegExp[]
	braceBased: boolean // True for TS, Go, Rust. False for Python.
}

const CONFIGS: Record<string, LanguageConfig> = {
	ts: {
		braceBased: true,
		blocks: [
			{ pattern: /^(export\s+)?(interface|type|enum)\b/, mode: 'full' },
			{
				pattern:
					/^(export\s+)?(async\s+)?(function|class|static|private|public|protected)\b/,
				mode: 'signature',
			},
		],
		keepPatterns: [/^import\s/],
		ignorePatterns: [/^\/\//, /^\/\*/],
	},
	py: {
		braceBased: false,
		blocks: [
			{ pattern: /^(class)\b/, mode: 'full' }, // In Python, we usually want the class structure
			{ pattern: /^(async\s+)?(def)\b/, mode: 'signature' },
		],
		keepPatterns: [/^(import|from)\s/],
		ignorePatterns: [/^#/],
	},
	go: {
		braceBased: true,
		blocks: [
			{
				pattern: /^(type|const|var)\s+\w+\s+(struct|interface)\b/,
				mode: 'full',
			},
			{ pattern: /^func\b/, mode: 'signature' },
		],
		keepPatterns: [/^(package|import|type|const|var)\s/],
		ignorePatterns: [/^\/\//],
	},
	rs: {
		braceBased: true,
		blocks: [
			{ pattern: /^(pub\s+)?(struct|enum|trait|type|impl)\b/, mode: 'full' },
			{ pattern: /^(pub\s+)?(async\s+)?fn\b/, mode: 'signature' },
		],
		keepPatterns: [/^use\s/],
		ignorePatterns: [/^\/\//],
	},
}

export function extractSkeleton(content: string, fileName: string): string {
	const ext = fileName.split('.').pop()?.toLowerCase() || ''
	const lang = ['tsx', 'js', 'jsx'].includes(ext) ? 'ts' : ext
	const config = CONFIGS[lang]

	if (!config) return content

	const lines = content.split('\n')
	const skeleton: string[] = []

	let currentMode: BlockMode | null = null
	let braceStack = 0
	let isCapturingSignature = false

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i]
		const trimmed = line.trim()

		if (!trimmed || config.ignorePatterns.some((re) => re.test(trimmed)))
			continue

		// --- 1. HANDLE BRACE TRACKING ---
		const openBraces = (line.match(/{/g) || []).length
		const closeBraces = (line.match(/}/g) || []).length

		// --- 2. SIGNATURE CAPTURE (Multi-line signatures) ---
		if (isCapturingSignature) {
			skeleton.push(line)
			if (line.includes('{') || (lang === 'py' && line.includes(':'))) {
				isCapturingSignature = false
				// If it's a signature-only block, we add a closing hint and move on
				if (currentMode === 'signature' && config.braceBased) {
					// Append a placeholder so it doesn't look like an error
					skeleton[skeleton.length - 1] = skeleton[skeleton.length - 1].replace(
						/{$/,
						'{ /* ... */ }'
					)
					currentMode = null
				}
			}
			if (config.braceBased) braceStack += openBraces - closeBraces
			continue
		}

		// --- 3. FULL BLOCK CAPTURE ---
		if (currentMode === 'full' && config.braceBased) {
			skeleton.push(line)
			braceStack += openBraces - closeBraces
			if (braceStack <= 0) currentMode = null
			continue
		}

		// --- 4. TOP LEVEL / IDLE STATE ---
		// Check "Keep" patterns (Imports, etc.)
		if (config.keepPatterns.some((re) => re.test(trimmed))) {
			skeleton.push(line)
			continue
		}

		// Check Block triggers
		const blockMatch = config.blocks.find((b) => b.pattern.test(trimmed))
		if (blockMatch) {
			currentMode = blockMatch.mode
			skeleton.push(line)

			const hasOpener = config.braceBased
				? line.includes('{')
				: line.includes(':')

			if (!hasOpener) {
				isCapturingSignature = true
			} else if (currentMode === 'signature' && config.braceBased) {
				// One-liner signature: function foo() { ... } -> function foo() { /* ... */ }
				skeleton[skeleton.length - 1] = line.replace(/{.*$/, '{ /* ... */ }')
				currentMode = null
			}

			if (config.braceBased) braceStack += openBraces - closeBraces
			continue
		}
	}

	return skeleton.join('\n')
}
