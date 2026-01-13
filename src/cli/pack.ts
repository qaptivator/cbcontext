import chalk from 'chalk'
import {
	parseCBContext,
	loadCursorRules,
	resolveReferences,
} from '../core/parser'
import type { CBContextFile, CBContextFileFlags } from '../types'
import {
	buildFileTree,
	renderFileTree,
	loadCommonConfigs,
} from '../core/fileHandler'
import { formatPackedContext, renderFileContent } from '../core/formatter'
import { countTokens, estimateTokens } from '../core/tokenCounter'
import { extractSkeleton } from '../core/skeletonizer'
import { COMMON_CONFIG_FILES, GLOB_IGNORES } from '../core/config'
import clipboardy from 'clipboardy'
import fs from 'fs-extra'
import path from 'path'
import glob from 'fast-glob'

export async function pack(): Promise<void> {
	try {
		console.log(chalk.blue.bold('\n📦 Packing codebase context...\n'))

		// Find all .cbcontext files in the codebase
		const cbcontextFiles = await glob('**/.cbcontext', {
			ignore: GLOB_IGNORES,
		})

		if (cbcontextFiles.length === 0) {
			console.error(
				chalk.red(
					'❌ No .cbcontext files found in codebase. Consider making one to include relevant files with `@file/path`. Continuing forward without file context, but with file tree'
				)
			)
			process.exit(1)
		} else {
			console.log(
				chalk.cyan(`! Found ${cbcontextFiles.length} .cbcontext file(s)`)
			)
			/*for (const [f, i] of cbcontextFiles.entries()) {
				console.log(chalk.gray(`  ${i + 1}. ${f}`))
			}*/
		}

		// Parse all .cbcontext files
		const allReferences: string[] = []
		const allInstructions: string[] = []
		let contextFlags: CBContextFileFlags = { nosystem: false }

		for (const cbcontextFile of cbcontextFiles) {
			const context = await parseCBContext(cbcontextFile)
			contextFlags = Object.assign(contextFlags, context.flags)
			allReferences.push(...context.references)
			if (context.instructions) {
				allInstructions.push(context.instructions)
			}
		}

		const cursorRules = await loadCursorRules()
		const fileTree = await buildFileTree()
		const commonConfigs = await loadCommonConfigs()

		console.log(chalk.green('✓ Parsed all .cbcontext files'))
		console.log(chalk.green('✓ Built file tree'))

		const resolved = await resolveReferences(allReferences)
		console.log(chalk.green(`✓ Resolved ${resolved.size} file references`))

		const includedFiles = new Set<string>()
		let resolvedContent = ''

		for (const [filePath, { type, content }] of resolved.entries()) {
			const normalizedPath = path.normalize(filePath)

			// Skip if already included or if it's a common config file
			if (
				includedFiles.has(normalizedPath) ||
				COMMON_CONFIG_FILES.includes(normalizedPath)
			) {
				continue
			}

			if (type === 'skeleton') {
				const skeleton = extractSkeleton(content, filePath)
				resolvedContent += renderFileContent(filePath, skeleton, true)
			} else {
				resolvedContent += renderFileContent(filePath, content, false)
			}

			includedFiles.add(normalizedPath)
		}

		const fileTreeStr = renderFileTree(fileTree)
		const combinedInstructions = allInstructions.join('\n\n')
		const packed = formatPackedContext(
			fileTreeStr,
			combinedInstructions,
			commonConfigs,
			cursorRules,
			resolvedContent,
			estimateTokens(resolvedContent + combinedInstructions),
			!contextFlags.nosystem
		)

		const tokens = countTokens(packed)
		console.log(chalk.yellow(`\n📊 Context size: ${estimateTokens(packed)}`))

		if (tokens > 120000) {
			console.log(
				chalk.red(
					'\n⚠️  Warning: Context exceeds typical LLM limits. Consider removing some file references.'
				)
			)
		}

		await clipboardy.write(packed)
		console.log(chalk.green.bold('\n✅ Context copied to clipboard!\n'))

		console.log(chalk.gray('You can now paste this into your LLM chat.\n'))
	} catch (error) {
		console.error(chalk.red('❌ Error packing context:'), error)
		process.exit(1)
	}
}
