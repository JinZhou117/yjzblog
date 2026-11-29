export default defineEventHandler(async (event) => {
	assertEditor(event)
	const kind = assertKind(getRouterParam(event, 'kind') ?? '')
	const slug = getRouterParam(event, 'slug') ?? ''
	return { entry: await readEntry(kind, slug) }
})
