import fs from 'fs-extra'
import path from 'path'
import glob from 'fast-glob'

export interface FileTreeNode {
	name: string
	type: 'file' | 'dir'
	children?: FileTreeNode[]
}

export async function buildFileTree(
	rootDir: string = '.',
	depth: number = 0,
	maxDepth: number = 10
): Promise<FileTreeNode[]> {
	if (depth > maxDepth) return []

	const ignorePatterns = await getIgnorePatterns()
	const entries = await fs.readdir(rootDir, { withFileTypes: true })
	const tree: FileTreeNode[] = []

	for (const entry of entries) {
		const fullPath = path.join(rootDir, entry.name)
		const relativePath = path.relative('.', fullPath)

		if (shouldIgnore(relativePath, ignorePatterns)) continue

		if (entry.isDirectory()) {
			const children = await buildFileTree(fullPath, depth + 1, maxDepth)
			tree.push({
				name: entry.name,
				type: 'dir',
				children: children.length > 0 ? children : undefined,
			})
		} else {
			tree.push({
				name: entry.name,
				type: 'file',
			})
		}
	}

	return tree.sort((a, b) => {
		if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
		return a.name.localeCompare(b.name)
	})
}

export function renderFileTree(
	nodes: FileTreeNode[],
	prefix: string = ''
): string {
	let output = ''

	for (let i = 0; i < nodes.length; i++) {
		const isLast = i === nodes.length - 1
		const current = isLast ? '└── ' : '├── '
		const next = isLast ? '    ' : '│   '

		output += prefix + current + nodes[i].name

		if (nodes[i].type === 'dir') {
			output += '/\n'
			if (nodes[i].children) {
				output += renderFileTree(nodes[i].children!, prefix + next)
			}
		} else {
			output += '\n'
		}
	}

	return output
}

async function getIgnorePatterns(): Promise<string[]> {
	try {
		const gitignore = await fs.readFile('.gitignore', 'utf-8')
		return gitignore
			.split('\n')
			.filter((line) => line && !line.startsWith('#'))
			.map((line) => line.trim())
	} catch {
		return []
	}
}

function shouldIgnore(filePath: string, patterns: string[]): boolean {
	const commonIgnore = [
		'node_modules',
		'dist',
		'build',
		'.git',
		'.env',
		'.next',
		'coverage',
	]

	// Check common patterns first
	for (const pattern of commonIgnore) {
		if (filePath.includes(pattern)) return true
	}

	// Check .gitignore patterns
	for (const pattern of patterns) {
		const normalized = pattern.replace(/\/$/, '') // Remove trailing slash
		if (filePath.includes(normalized)) return true
		if (filePath.startsWith(normalized)) return true
	}

	return false
}

export async function loadCommonConfigs(): Promise<string> {
	const configs = [
		'package.json',
		'tsconfig.json',
		'pyproject.toml',
		'Cargo.toml',
	]
	let configContent = ''

	for (const config of configs) {
		try {
			const content = await fs.readFile(config, 'utf-8')
			configContent += `\n### ${config}\n\`\`\`json\n${content}\n\`\`\`\n`
		} catch {
			continue
		}
	}

	return configContent
}
