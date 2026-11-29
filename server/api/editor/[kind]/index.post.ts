export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const kind = assertKind(getRouterParam(event, 'kind') ?? '')
	const body = ((await readBody(event)) ?? {}) as Record<string, unknown>
	const slug = String(body.slug ?? '').trim()
	const entry = await createEntry(kind, slug, readEntryInput(kind, body))
	return { entry }
})
