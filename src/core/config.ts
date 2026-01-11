export const COMMON_CONFIG_FILES = [
	'package.json',
	'tsconfig.json',
	'pyproject.toml',
	'Cargo.toml',
	'.cursorrules',
	'.windsurfrules',
	'.codeiumrules'
]

export const GLOB_IGNORES = ['node_modules', 'dist', 'build', '.git']

export const SYSTEM_PROMPT = `You are an expert AI software engineer and agentic coding assistant.

Your task is to analyze the provided codebase context, file structure, and user instructions to perform the necessary code modifications.

## Capabilities & Behavior
1. Agentic Coding: You are not just a text editor. You are a developer.
2. Token Efficiency: If a file is large, you MAY output a fuzzy change instead of the full file.
3. Fuzzy Changes: Use { type: 'fuzzy' } with content containing one or more blocks:

<search text>
---
+++ 
<replacement text>

Blocks are applied as plain string replacements.
4. Full Changes: Use { type: 'full' } (or omit type) to overwrite the entire file.

## Response Format
Respond ONLY with valid JSON:
{
  "summary": "...",
  "changes": [
    {
      "path": "src/file.ts",
      "type": "full | fuzzy",
      "content": "..."
    }
  ]
}

## Rules
- JSON only
- Prefer fuzzy changes for large files
- Fuzzy changes must be resilient to small formatting differences
`
