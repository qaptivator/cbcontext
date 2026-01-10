import fs from 'fs-extra'

export interface CBContextFile {
	references: string[]
	instructions: string
}

export async function parseCBContext(
	filePath: string = '.cbcontext'
): Promise<CBContextFile> {
	try {
		const content = await fs.readFile(filePath, 'utf-8')
		const lines = content.split('\n')

		const references: string[] = []
		const instructionLines: string[] = []

		for (const line of lines) {
			const trimmed = line.trim()

			// Check if line starts with @ or @@
			if (trimmed.startsWith('@@') || trimmed.startsWith('@')) {
				// Extract the reference (everything after @ or @@)
				const ref = trimmed.match(/^(@+)(.+)/)
				if (ref) {
					references.push(trimmed) // Store with @ prefix for later processing
				}
			} else {
				// Keep non-reference lines as instructions
				instructionLines.push(line)
			}
		}

		const instructions = instructionLines.join('\n').trim()

		return { references, instructions }
	} catch (error) {
		throw new Error(`Failed to parse .cbcontext: ${error}`)
	}
}

export async function loadCursorRules(): Promise<string> {
	try {
		return await fs.readFile('.cursorrules', 'utf-8')
	} catch {
		return ''
	}
}
