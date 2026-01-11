import chalk from 'chalk'
import clipboardy from 'clipboardy'
import fs from 'fs-extra'
import path from 'path'
import * as readline from 'readline'

export interface FileChange {
	path: string
	content: string
}

export interface LLMResponse {
	changes: FileChange[]
}

export async function apply(): Promise<void> {
	try {
		console.log(chalk.blue.bold('\n📝 Applying changes from LLM response...\n'))

		const rl = readline.createInterface({
			input: process.stdin,
			output: process.stdout,
		})

		const question = (prompt: string): Promise<string> => {
			return new Promise((resolve) => {
				rl.question(prompt, resolve)
			})
		}

		const responseText = await question(
			chalk.yellow('Paste the LLM response JSON:\n> ')
		)

		let response: LLMResponse

		try {
			response = JSON.parse(responseText)
		} catch (error) {
			console.error(chalk.red('❌ Invalid JSON format'))
			rl.close()
			process.exit(1)
		}

		if (!response.changes || !Array.isArray(response.changes)) {
			console.error(chalk.red('❌ Response must contain a "changes" array'))
			rl.close()
			process.exit(1)
		}

		console.log(
			chalk.blue(`\nFound ${response.changes.length} file changes:\n`)
		)

		for (const change of response.changes) {
			console.log(chalk.cyan(`  • ${change.path}`))
		}

		const confirm = await question(
			chalk.yellow('\nApply these changes? (yes/no): ')
		)

		if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
			console.log(chalk.gray('Cancelled.'))
			rl.close()
			return
		}

		let successCount = 0
		const errors: string[] = []

		for (const change of response.changes) {
			try {
				const dir = path.dirname(change.path)

				if (dir !== '.') {
					await fs.ensureDir(dir)
				}

				await fs.writeFile(change.path, change.content, 'utf-8')
				console.log(chalk.green(`✓ Updated ${change.path}`))
				successCount++
			} catch (error) {
				const errorMsg = `Failed to write ${change.path}: ${error}`
				console.error(chalk.red(`✗ ${errorMsg}`))
				errors.push(errorMsg)
			}
		}

		console.log(
			chalk.bold(
				`\n✅ Applied ${successCount}/${response.changes.length} changes successfully!\n`
			)
		)

		if (errors.length > 0) {
			console.error(chalk.red('Errors encountered:'))
			errors.forEach((err) => console.error(chalk.red(`  - ${err}`)))
		}

		rl.close()
	} catch (error) {
		console.error(chalk.red('❌ Error applying changes:'), error)
		process.exit(1)
	}
}
