export interface CBContextFileFlags {
	nosystem: boolean
}

export interface CBContextFile {
	references: string[]
	instructions: string
	flags: CBContextFileFlags
}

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

export interface PackedContext {
	fileTree: string
	projectInfo: string
	cbcontextContent: string
	skeletons: Map<string, string>
	fullFiles: Map<string, string>
}

export interface FileTreeNode {
	name: string
	type: 'file' | 'dir'
	children?: FileTreeNode[]
}
