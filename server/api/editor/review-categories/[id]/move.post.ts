export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const id = getRouterParam(event, 'id') ?? ''
	const body = ((await readBody(event)) ?? {}) as { direction?: number; index?: number }
	if (typeof body.index === 'number' && Number.isFinite(body.index)) {
		return { categories: await placeReviewCategory(id, body.index) }
	}
	const direction = body.direction === 1 ? 1 : -1
	return { categories: await moveReviewCategory(id, direction) }
})