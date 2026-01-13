import { SYSTEM_PROMPT } from './config'

export function createSystemPrompt(): string {
	return SYSTEM_PROMPT
}

export function formatPackedContext(
	fileTree: string,
	cbcontextContent: string,
	commonConfigs: string,
	cursorRules: string,
	resolvedContent: string,
	tokenEstimate: string,
	includeSystemPrompt: boolean = true
): string {
	let context = `# Codebase Context\n\n`

	//context += `**Token estimate: ${tokenEstimate}**\n\n`

	if (includeSystemPrompt)
		context += `## System Prompt\n\n${createSystemPrompt()}\n\n`

	if (cursorRules) {
		context += `## Existing Rules\n\n${cursorRules}\n\n`
	}

	context += `## Project Instructions\n\n${cbcontextContent}\n\n`

	context += `## Project Structure\n\n\`\`\`\n${fileTree}\`\`\`\n\n`

	if (commonConfigs) {
		context += `## Config Files\n\n${commonConfigs}\n\n`
	}

	context += `## Code Context\n\n${resolvedContent}\n\n`

	return context
}

export function renderFileContent(
	filePath: string,
	content: string,
	isSkeleton: boolean = false
): string {
	const header = isSkeleton ? `[SKELETON] ${filePath}` : filePath
	return `### ${header}\n\n\`\`\`\n${content}\n\`\`\`\n`
}
