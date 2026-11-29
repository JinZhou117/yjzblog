export default defineEventHandler(async (event) => {
	assertEditor(event)
	const slug = getRouterParam(event, 'slug') ?? ''
	return { entry: await readEntry('articles', slug) }
})
