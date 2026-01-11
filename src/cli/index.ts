#!/usr/bin/env node

import { Command } from 'commander'
import { pack } from './pack'
import { apply } from './apply'
import fs from 'fs-extra'

const program = new Command()

program.name('cbctx').description('Codebase context for LLMs').version('0.1.0')

program
	.command('pack')
	.description('Generate context from your codebase')
	.action(async () => {
		const hasCBContext = await fs.pathExists('.cbcontext')
		if (!hasCBContext) {
			console.error('❌ .cbcontext file not found in current directory')
			process.exit(1)
		}
		await pack()
	})

program
	.command('apply')
	.description('Apply changes from LLM response')
	.action(async () => {
		await apply()
	})

program.parse()

/*import { Command } from 'commander'
import { packCommand } from './pack'
import { applyCommand } from './apply'

const program = new Command()

program.name('cbctx').description('Codebase context for LLMs').version('0.1.0')

program.addCommand(packCommand())
program.addCommand(applyCommand())

program.parse(process.argv)*/
