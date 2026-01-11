type BlockMode = 'full' | 'signature'

interface LanguageConfig {
	blocks: { pattern: RegExp; mode: BlockMode }[]
	keepPatterns: RegExp[]
	ignorePatterns: RegExp[]
	braceBased: boolean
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
	js: {
		braceBased: true,
		blocks: [
			{ pattern: /^(export\s+)?(class)\b/, mode: 'full' },
			{
				pattern:
					/^(export\s+)?(async\s+)?(function|const|let|var)\s+\w+\s*=\s*(async\s*)?\(/,
				mode: 'signature',
			},
			{ pattern: /^(export\s+)?(async\s+)?function\b/, mode: 'signature' },
		],
		keepPatterns: [/^import\s/, /^export\s+(default|{)/],
		ignorePatterns: [/^\/\//, /^\/\*/],
	},
	py: {
		braceBased: false,
		blocks: [
			{ pattern: /^(class)\b/, mode: 'full' },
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
		keepPatterns: [/^package|import\b/],
		ignorePatterns: [/^\/\//],
	},
	rs: {
		braceBased: true,
		blocks: [
			{
				pattern: /^(pub\s+)?(struct|enum|trait)\b/,
				mode: 'full',
			},
			{
				pattern: /^(pub\s+)?(async\s+)?fn\b/,
				mode: 'signature',
			},
			{
				pattern: /^(pub\s+)?impl\b/,
				mode: 'full',
			},
		],
		keepPatterns: [/^use\s/],
		ignorePatterns: [/^\/\//, /^\/\*/],
	},
}

export function extractSkeleton(content: string, fileName: string): string {
	const ext = fileName.split('.').pop()?.toLowerCase() || ''
	const lang = ['tsx', 'js', 'jsx'].includes(ext) ? 'ts' : ext
	const config = CONFIGS[lang]

	if (!config) return content

	const lines = content.split('\n')
	const skeleton: string[] = []

	let braceStack = 0
	let isCapturingSignature = false
	let skipUntilBraceLevel: number | null = null
	let currentBlockMode: BlockMode | null = null

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i]
		const trimmed = line.trim()

		// 1. Skip comments and empty lines
		if (!trimmed || config.ignorePatterns.some((re) => re.test(trimmed)))
			continue

		const openBraces = (line.match(/{/g) || []).length
		const closeBraces = (line.match(/}/g) || []).length

		// 2. Are we currently skipping a function body?
		if (skipUntilBraceLevel !== null) {
			braceStack += openBraces - closeBraces
			if (braceStack <= skipUntilBraceLevel) {
				skipUntilBraceLevel = null // We are back at the top level
			}
			continue
		}

		// 3. Multi-line Signature Capture (Waiting for the opening { )
		if (isCapturingSignature) {
			skeleton.push(line)
			braceStack += openBraces - closeBraces

			if (line.includes('{')) {
				isCapturingSignature = false
				if (currentBlockMode === 'signature') {
					// Replace the { with a placeholder and start skipping the body
					skeleton[skeleton.length - 1] = line.split('{')[0] + '{ /* ... */ }'
					skipUntilBraceLevel = braceStack - 1
				}
			}
			continue
		}

		// 4. Full Block Capture (Interfaces/Types)
		if (currentBlockMode === 'full') {
			skeleton.push(line)
			braceStack += openBraces - closeBraces
			if (braceStack <= 0) currentBlockMode = null
			continue
		}

		// 5. Check Top-Level Patterns
		if (config.keepPatterns.some((re) => re.test(trimmed))) {
			skeleton.push(line)
			continue
		}

		// 6. Detect new Blocks
		const blockMatch = config.blocks.find((b) => b.pattern.test(trimmed))
		if (blockMatch) {
			currentBlockMode = blockMatch.mode
			const hasOpener = line.includes('{')

			if (!hasOpener) {
				skeleton.push(line)
				isCapturingSignature = true
			} else {
				if (currentBlockMode === 'signature') {
					// Keep only the signature part, ignore the body immediately
					skeleton.push(line.split('{')[0] + '{ /* ... */ }')
					braceStack += openBraces - closeBraces
					skipUntilBraceLevel = braceStack - 1
				} else {
					// Keep the whole line for interfaces
					skeleton.push(line)
					braceStack += openBraces - closeBraces
				}
			}
			continue
		}
	}

	return skeleton.join('\n')
}
