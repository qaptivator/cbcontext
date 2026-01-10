#!/usr/bin/env node

import { Command } from 'commander'
import { packCommand } from './pack'
import { applyCommand } from './apply'

const program = new Command()

program.name('cbctx').description('Codebase context for LLMs').version('0.1.0')

program.addCommand(packCommand())
program.addCommand(applyCommand())

program.parse(process.argv)
