export interface CBContextFile {
	references: string[]
	instructions: string
}

export interface FileChange {
	path: string
	content: string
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
