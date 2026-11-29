export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const kind = assertKind(getRouterParam(event, 'kind') ?? '')
	const slug = getRouterParam(event, 'slug') ?? ''
	const restored = await restoreTrash(kind, slug)
	const categories = kind === 'reviews' && restored.category && restored.categoryName
		? await ensureReviewCategory(restored.category, restored.categoryName)
		: undefined
	return { ok: true, categories }
})
