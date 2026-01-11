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
	summary?: string
	changes: FileChange[]
}

function applyFuzzy(original: string, patch: string): string {
	let result = original

	// Split by blank line + separator to handle multiple blocks
	const blockStrings = patch.split(/\n\n+/)

	for (const blockStr of blockStrings) {
		const parts = blockStr.split(/\n---\n\+\+\+\n/)

		if (parts.length !== 2) {
			continue // Skip malformed blocks
		}

		const [search, replace] = parts

		if (!search.trim() || replace === undefined) {
			continue
		}

		if (!result.includes(search)) {
			throw new Error(
				`Fuzzy search block not found. Expected:\n${search
					.substring(0, 80)
					.replace(/\n/g, '\\n')}...`
			)
		}

		result = result.replace(search, replace)
	}

	return result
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

		// Try to read from clipboard first
		let responseText = ''
		try {
			responseText = await clipboardy.read()
			console.log(chalk.gray('✓ Loaded response from clipboard\n'))
		} catch {
			console.log(
				chalk.gray('⚠️  Could not read clipboard, please paste manually:\n')
			)
			responseText = await question(
				chalk.yellow('Paste the LLM response JSON:\n> ')
			)
		}

		let response: LLMResponse

		try {
			// Clean up potential markdown code blocks if the LLM ignored instructions
			const cleanJson = responseText
				.replace(/^```json\s*/i, '')
				.replace(/^```\s*/i, '')
				.replace(/```\s*$/, '')
				.trim()

			response = JSON.parse(cleanJson)
		} catch (error) {
			console.error(chalk.red('❌ Invalid JSON format received.'))
			console.error(chalk.gray('Make sure the response is valid JSON.'))
			rl.close()
			process.exit(1)
		}

		if (!response.changes || !Array.isArray(response.changes)) {
			console.error(chalk.red('❌ Response must contain a "changes" array'))
			rl.close()
			process.exit(1)
		}

		// --- DISPLAY SUMMARY ---
		if (response.summary) {
			console.log(chalk.magenta.bold('🤖 AI Summary:'))
			console.log(chalk.white(response.summary))
			console.log()
		}

		// --- DISPLAY CHANGES ---
		console.log(
			chalk.blue(`Found ${response.changes.length} file change(s):\n`)
		)

		for (const change of response.changes) {
			const exists = fs.existsSync(change.path)
			const typeLabel = change.type === 'fuzzy' ? 'FUZZY' : 'FULL'
			const symbol = exists ? 'MOD' : 'NEW'
			const color = exists ? chalk.cyan : chalk.green

			console.log(color(`  [${symbol}] ${change.path} (${typeLabel})`))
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
		const errors: Array<{ file: string; error: string }> = []

		for (const change of response.changes) {
			try {
				const filePath = path.resolve(process.cwd(), change.path)
				const dir = path.dirname(filePath)

				await fs.ensureDir(dir)

				if (change.type === 'fuzzy' && fs.existsSync(filePath)) {
					const original = await fs.readFile(filePath, 'utf-8')
					const patched = applyFuzzy(original, change.content)
					await fs.writeFile(filePath, patched, 'utf-8')
					console.log(chalk.yellow(`✓ Fuzzy-applied ${change.path}`))
				} else {
					await fs.writeFile(filePath, change.content, 'utf-8')
					console.log(chalk.green(`✓ Wrote ${change.path}`))
				}

				successCount++
			} catch (error) {
				const errorMsg = error instanceof Error ? error.message : String(error)
				console.error(chalk.red(`✗ Failed to apply ${change.path}`))
				errors.push({
					file: change.path,
					error: errorMsg,
				})
			}
		}

		console.log(
			chalk.bold(
				`\n✅ Applied ${successCount}/${response.changes.length} changes successfully!\n`
			)
		)

		if (errors.length > 0) {
			console.error(chalk.red.bold('⚠️  Errors encountered:'))
			errors.forEach(({ file, error }) => {
				console.error(chalk.red(`  • ${file}: ${error}`))
			})
		}

		rl.close()
	} catch (error) {
		console.error(chalk.red('❌ Error applying changes:'), error)
		process.exit(1)
	}
}
