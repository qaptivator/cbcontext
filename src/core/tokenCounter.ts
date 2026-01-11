import { encodingForModel, type TiktokenModel } from 'js-tiktoken'

export function countTokens(
	text: string,
	model: TiktokenModel = 'gpt-4'
): number {
	try {
		const enc = encodingForModel(model)
		return enc.encode(text).length
	} catch {
		return Math.ceil(text.length / 4)
	}
}

export function estimateTokens(text: string): string {
	const tokens = countTokens(text)
	if (tokens > 100000) {
		return `~${(tokens / 1000).toFixed(1)}k tokens`
	}
	return `~${tokens} tokens`
}
