export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const kind = assertKind(getRouterParam(event, 'kind') ?? '')
	const slug = getRouterParam(event, 'slug') ?? ''
	const body = ((await readBody(event)) ?? {}) as Record<string, unknown>
	const entry = await updateEntry(kind, slug, readEntryInput(kind, body))
	return { entry }
})
