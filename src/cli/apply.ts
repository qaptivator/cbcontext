import { Command } from 'commander'
import clipboard from 'clipboardy'
import chalk from 'chalk'
import { applyChanges } from '../core/apply'

export function applyCommand(): Command {
	return new Command('apply')
		.description('Apply changes from LLM JSON')
		.action(async () => {
			try {
				const json = await clipboard.read()

				// Parse and validate JSON
				let changeSet
				try {
					changeSet = JSON.parse(json)
				} catch {
					console.error(chalk.red('❌ Invalid JSON in clipboard'))
					process.exit(1)
				}

				await applyChanges(changeSet)
				console.log(chalk.green('✅ Changes applied!'))
			} catch (error) {
				console.error(chalk.red(`❌ Error: ${error}`))
				process.exit(1)
			}
		})
}
