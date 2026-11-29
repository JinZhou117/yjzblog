export default defineEventHandler(async (event) => {
	assertEditor(event)
	return { entries: await listEntries('articles') }
})
