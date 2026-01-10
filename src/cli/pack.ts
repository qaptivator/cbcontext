import { Command } from 'commander'
import clipboard from 'clipboardy'
import chalk from 'chalk'
import { parseCBContext, loadCursorRules } from '../core/parser'
import { packContext } from '../core/pack'

export function packCommand(): Command {
	return new Command('pack')
		.description('Pack codebase context into clipboard')
		.action(async () => {
			try {
				console.log(chalk.blue('🔍 Reading .cbcontext...'))

				const cbctx = await parseCBContext()
				const cursorRules = await loadCursorRules()

				const payload = await packContext(cbctx, cursorRules)

				await clipboard.write(payload)

				console.log(chalk.green('✨ Context packed to clipboard!'))
				console.log(chalk.gray('Paste into ChatGPT/Claude to start coding.'))
			} catch (error) {
				console.error(chalk.red(`❌ Error: ${error}`))
				process.exit(1)
			}
		})
}
