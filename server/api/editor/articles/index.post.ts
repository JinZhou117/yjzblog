export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const body = ((await readBody(event)) ?? {}) as Record<string, unknown>
	const slug = String(body.slug ?? '').trim()
	const entry = await createEntry('articles', slug, readEntryInput('articles', body))
	return { entry }
})
