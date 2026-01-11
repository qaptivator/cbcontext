export function createSystemPrompt(): string {
	return `You are a code modification assistant. When asked to modify code, respond ONLY with a valid JSON object in this exact format:

{
  "changes": [
    {
      "path": "path/to/file.ts",
      "content": "full file content here"
    }
  ]
}

Rules:
- Each change must include the FULL file content, not just diffs
- Path must be relative to project root
- Only modify files that were presented in the context
- Content must be valid for the file type
- Do not include markdown code blocks or any other text
- Response must be pure valid JSON only`
}

export function formatPackedContext(
	fileTree: string,
	cbcontextContent: string,
	commonConfigs: string,
	cursorRules: string,
	resolvedContent: string,
	tokenEstimate: string
): string {
	let context = `# Codebase Context\n\n`

	context += `**Token estimate: ${tokenEstimate}**\n\n`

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
