/*import fs from 'fs-extra'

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
}*/

import fs from 'fs-extra'
import path from 'path'
import glob from 'fast-glob'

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

			if (trimmed.startsWith('//')) continue

			if (trimmed.startsWith('@@') || trimmed.startsWith('@')) {
				const ref = trimmed.match(/^(@+)(.+?)(\s*\/\/.*)?$/)
				if (ref) {
					references.push(trimmed)
				}
			} else if (trimmed) {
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
	const ruleFiles = ['.cursorrules', '.windsurfrules', '.codeiumrules']

	for (const file of ruleFiles) {
		try {
			return await fs.readFile(file, 'utf-8')
		} catch {
			continue
		}
	}

	return ''
}

export async function resolveReferences(
	references: string[]
): Promise<Map<string, { type: 'skeleton' | 'full'; content: string }>> {
	const result = new Map()

	for (const ref of references) {
		const isSkeleton = ref.startsWith('@@')
		const pattern = ref.replace(/^(@+)/, '').trim().split('//')[0].trim()

		if (pattern === 'all') {
			const files = await glob('**/*', {
				ignore: ['node_modules', 'dist', '.git', 'build'],
				absolute: false,
			})

			for (const file of files) {
				if ((await fs.stat(file)).isFile()) {
					const content = await fs.readFile(file, 'utf-8')
					const type = isSkeleton ? 'skeleton' : 'full'
					result.set(file, { type, content })
				}
			}
		} else {
			const files = await glob(pattern, {
				ignore: ['node_modules', 'dist', '.git', 'build'],
				absolute: false,
			})

			for (const file of files) {
				if ((await fs.stat(file)).isFile()) {
					const content = await fs.readFile(file, 'utf-8')
					const type = isSkeleton ? 'skeleton' : 'full'
					result.set(file, { type, content })
				}
			}
		}
	}

	return result
}
