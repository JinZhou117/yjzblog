export default defineEventHandler(async (event) => {
	assertEditor(event)
	const kind = assertKind(getRouterParam(event, 'kind') ?? '')
	return { entries: await listEntries(kind) }
})
