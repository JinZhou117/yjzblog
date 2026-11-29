import categories from '~/data/review-categories.json'

export const reviewCategories = categories as { id: string; name: string }[]

export function categoryName(id?: string) {
	if (!id) return ''
	return reviewCategories.find((category) => category.id === id)?.name ?? ''
}

export function formatDate(value?: string | Date) {
	if (!value) return ''
	const date = value instanceof Date ? value : new Date(value)
	if (Number.isNaN(date.getTime())) return String(value)
	return new Intl.DateTimeFormat('zh-CN', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
	}).format(date)
}

export function formatScore(score: number) {
	return score.toFixed(1)
}

export function isPublic(entry: { draft?: boolean }) {
	return import.meta.dev || entry.draft !== true
}

const recommendationOrder = ['写作', '开发', '系统']

export function sortCategories(names: string[]) {
	return [...names].sort((a, b) => {
		const ai = recommendationOrder.indexOf(a)
		const bi = recommendationOrder.indexOf(b)
		if (ai === -1 && bi === -1) return a.localeCompare(b, 'zh')
		if (ai === -1) return 1
		if (bi === -1) return -1
		return ai - bi
	})
}
