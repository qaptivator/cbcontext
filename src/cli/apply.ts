import chalk from 'chalk'
import clipboardy from 'clipboardy'
import fs from 'fs-extra'
import path from 'path'
import * as readline from 'readline'

export type ChangeType = 'full' | 'fuzzy'

export interface FileChange {
	path: string
	content: string
	type?: ChangeType
}

export interface LLMResponse {
	changes: FileChange[]
}

function applyFuzzy(original: string, patch: string): string {
	let result = original
	const blocks = patch.split(/\n---+\n/)
	for (const block of blocks) {
		const [search, replace] = block.split(/\n\+\+\+\n/)
		if (!search || replace === undefined) continue
		if (result.includes(search)) {
			result = result.replace(search, replace)
		}
	}
	return result
}

export async function apply(): Promise<void> {
	const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
	const json = await clipboardy.read()
	let parsed: LLMResponse

	try {
		parsed = JSON.parse(json)
	} catch {
		console.error(chalk.red('Clipboard does not contain valid JSON'))
		rl.close()
		return
	}

	for (const change of parsed.changes) {
		const filePath = path.resolve(process.cwd(), change.path)
		await fs.ensureDir(path.dirname(filePath))

		if (change.type === 'fuzzy' && (await fs.pathExists(filePath))) {
			const original = await fs.readFile(filePath, 'utf8')
			const next = applyFuzzy(original, change.content)
			await fs.writeFile(filePath, next, 'utf8')
			console.log(chalk.yellow(`Fuzzy-applied ${change.path}`))
		} else {
			await fs.writeFile(filePath, change.content, 'utf8')
			console.log(chalk.green(`Wrote ${change.path}`))
		}
	}

	rl.close()
}
