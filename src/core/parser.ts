import fs from 'fs-extra'
import path from 'path'
import glob from 'fast-glob'
import { COMMON_CONFIG_FILES, GLOB_IGNORES } from './config'

export interface CBContextFileFlags {
	nosystem: boolean
}

export interface CBContextFile {
	references: string[]
	instructions: string
	flags: CBContextFileFlags
}

export async function parseCBContext(
	filePath: string = '.cbcontext'
): Promise<CBContextFile> {
	try {
		const content = await fs.readFile(filePath, 'utf-8')
		const lines = content.split('\n')

		const references: string[] = []
		const instructionLines: string[] = []
		const flags: CBContextFileFlags = {
			nosystem: false,
		}

		for (const line of lines) {
			// for the md (markdown) vscode extension
			const trimmed = line.trim().replaceAll('\\*', '*')

			if (trimmed.startsWith('//')) continue

			if (trimmed.startsWith('@nosystem')) {
				flags.nosystem = true
				continue
			}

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

		return { references, instructions, flags }
	} catch (error) {
		throw new Error(`Failed to parse .cbcontext: ${error}`)
	}
}

export async function loadCursorRules(): Promise<string> {
	const ruleFiles = COMMON_CONFIG_FILES.filter(
		(f) => f.startsWith('.') && f.endsWith('rules')
	)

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
				ignore: GLOB_IGNORES,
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
				ignore: GLOB_IGNORES,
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
