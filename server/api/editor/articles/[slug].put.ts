export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const slug = getRouterParam(event, 'slug') ?? ''
	const body = ((await readBody(event)) ?? {}) as Record<string, unknown>
	const entry = await updateEntry('articles', slug, readEntryInput('articles', body))
	return { entry }
})
