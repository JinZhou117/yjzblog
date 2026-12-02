import { readReviewOrder, sortReviewEntries } from '../../../utils/editor-order'

export default defineEventHandler(async (event) => {
	assertEditor(event)
	const kind = assertKind(getRouterParam(event, 'kind') ?? '')
	const entries = await listEntries(kind)
	if (kind !== 'reviews') return { entries }
	return { entries: sortReviewEntries(entries, await readReviewOrder()) }
})
