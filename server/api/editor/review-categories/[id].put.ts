export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const id = getRouterParam(event, 'id') ?? ''
	const body = ((await readBody(event)) ?? {}) as { name?: string }
	return { categories: await renameReviewCategory(id, String(body.name ?? '')) }
})
