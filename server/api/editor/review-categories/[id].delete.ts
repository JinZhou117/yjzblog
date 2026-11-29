export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const id = getRouterParam(event, 'id') ?? ''
	const result = await deleteReviewCategory(id)
	return { categories: result.categories, trashed: result.trashed }
})
