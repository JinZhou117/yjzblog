import { writeReviewOrder } from '../../utils/editor-order'

export default defineEventHandler(async (event) => {
	assertEditor(event, true)
	const body = ((await readBody(event)) ?? {}) as { slugs?: unknown }
	const slugs = Array.isArray(body.slugs) ? body.slugs.map((item) => String(item)) : []
	const known = new Set((await listEntries('reviews')).map((entry) => entry.slug))
	const order = await writeReviewOrder(slugs.filter((slug) => known.has(slug)))
	const missing = [...known].filter((slug) => !order.includes(slug))
	if (missing.length === 0) return { order }
	return { order: await writeReviewOrder([...missing, ...order]) }
})
