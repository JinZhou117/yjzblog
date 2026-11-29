export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const body = ((await readBody(event)) ?? {}) as { name?: string }
	return { categories: await addReviewCategory(String(body.name ?? '')) }
})
