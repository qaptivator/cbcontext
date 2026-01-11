import chalk from 'chalk'
import {
	parseCBContext,
	loadCursorRules,
	resolveReferences,
} from '../core/parser'
import {
	buildFileTree,
	renderFileTree,
	loadCommonConfigs,
} from '../core/fileHandler'
import { formatPackedContext, renderFileContent } from '../core/formatter'
import { countTokens, estimateTokens } from '../core/tokenCounter'
import { extractSkeleton } from '../core/skeletonizer'
import { COMMON_CONFIG_FILES } from '../core/config'
import clipboardy from 'clipboardy'
import fs from 'fs-extra'
import path from 'path'

export async function pack(): Promise<void> {
	try {
		console.log(chalk.blue.bold('\n📦 Packing codebase context...\n'))

		const cbcontext = await parseCBContext()
		const cursorRules = await loadCursorRules()
		const fileTree = await buildFileTree()
		const commonConfigs = await loadCommonConfigs()

		console.log(chalk.green('✓ Parsed .cbcontext'))
		console.log(chalk.green('✓ Built file tree'))

		const resolved = await resolveReferences(cbcontext.references)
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
		const packed = formatPackedContext(
			fileTreeStr,
			cbcontext.instructions,
			commonConfigs,
			cursorRules,
			resolvedContent,
			estimateTokens(resolvedContent + cbcontext.instructions)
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
