export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const kind = assertKind(getRouterParam(event, 'kind') ?? '')
	const slug = getRouterParam(event, 'slug') ?? ''
	await deleteEntry(kind, slug)
	return { ok: true }
})