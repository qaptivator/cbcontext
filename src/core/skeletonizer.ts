export function extractSkeleton(content: string, fileType: string): string {
	if (fileType.match(/\.(ts|tsx|js|jsx)$/)) {
		return extractTypeScriptSkeleton(content)
	} else if (fileType.match(/\.(py)$/)) {
		return extractPythonSkeleton(content)
	} else if (fileType.match(/\.(go)$/)) {
		return extractGoSkeleton(content)
	} else if (fileType.match(/\.(rs)$/)) {
		return extractRustSkeleton(content)
	}
	return content
}

function extractTypeScriptSkeleton(content: string): string {
	const lines = content.split('\n')
	const skeleton: string[] = []
	let braceDepth = 0
	let inFunction = false

	for (const line of lines) {
		const trimmed = line.trim()

		if (
			trimmed.match(
				/^(export\s+)?(async\s+)?(function|const|class|interface|type|enum)/
			)
		) {
			skeleton.push(line)
			inFunction = true
		}

		if (inFunction) {
			braceDepth += (line.match(/{/g) || []).length
			braceDepth -= (line.match(/}/g) || []).length

			if (braceDepth === 0 && line.includes('}')) {
				skeleton.push(line)
				inFunction = false
			} else if (inFunction && !line.includes('{')) {
				skeleton.push(line)
			}
		}

		if (trimmed.match(/^(import|export)/)) {
			skeleton.push(line)
		}
	}

	return skeleton.join('\n')
}

function extractPythonSkeleton(content: string): string {
	const lines = content.split('\n')
	const skeleton: string[] = []
	let inDef = false
	let defIndent = 0

	for (const line of lines) {
		const trimmed = line.trim()
		const indent = line.length - line.trimStart().length

		if (trimmed.match(/^(def|class|async def)/)) {
			skeleton.push(line)
			inDef = true
			defIndent = indent
		} else if (
			inDef &&
			trimmed &&
			indent <= defIndent &&
			!trimmed.match(/^(def|class)/)
		) {
			inDef = false
		}

		if (trimmed.match(/^(from|import)/)) {
			skeleton.push(line)
		}
	}

	return skeleton.join('\n')
}

function extractGoSkeleton(content: string): string {
	const lines = content.split('\n')
	const skeleton: string[] = []

	for (const line of lines) {
		const trimmed = line.trim()
		if (trimmed.match(/^(func|type|interface|const|var)/)) {
			skeleton.push(line)
		}
		if (trimmed.match(/^(import|package)/)) {
			skeleton.push(line)
		}
	}

	return skeleton.join('\n')
}

function extractRustSkeleton(content: string): string {
	const lines = content.split('\n')
	const skeleton: string[] = []

	for (const line of lines) {
		const trimmed = line.trim()
		if (trimmed.match(/^(fn|pub fn|struct|enum|impl|trait|mod)/)) {
			skeleton.push(line)
		}
		if (trimmed.match(/^(use|mod)/)) {
			skeleton.push(line)
		}
	}

	return skeleton.join('\n')
}
