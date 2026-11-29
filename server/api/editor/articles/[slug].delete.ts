export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const slug = getRouterParam(event, 'slug') ?? ''
	await deleteEntry('articles', slug)
	return { ok: true }
})