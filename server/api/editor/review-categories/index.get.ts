export default defineEventHandler(async (event) => {
	assertEditor(event)
	return { categories: await readReviewCategories() }
})
