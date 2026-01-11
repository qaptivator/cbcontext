export const COMMON_CONFIG_FILES = [
	'package.json',
	'tsconfig.json',
	'pyproject.toml',
	'Cargo.toml',
	'pnpm-workspace.yaml',
	'yarn.lock',
	'package-lock.json',
	'.cursorrules',
	'.windsurfrules',
	'.codeiumrules',
]

export const GLOB_IGNORES = ['node_modules', 'dist', 'build', '.git']

export const SYSTEM_PROMPT = `You are a code modification assistant. When asked to modify code, respond ONLY with a valid JSON object in this exact format:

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
