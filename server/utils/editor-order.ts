import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const filePath = () => join(process.cwd(), 'app', 'data', 'review-order.json')

export function sortReviewEntries<T extends { slug: string }>(items: T[], order: readonly string[]) {
	if (order.length === 0) return items
	const index = new Map(order.map((slug, position) => [slug, position]))
	return [...items].sort((a, b) => {
		const ai = index.get(a.slug)
		const bi = index.get(b.slug)
		if (ai == null && bi == null) return 0
		if (ai == null) return -1
		if (bi == null) return 1
		return ai - bi
	})
}

export async function readReviewOrder() {
	try {
		const data = JSON.parse(await readFile(filePath(), 'utf8')) as unknown
		if (!Array.isArray(data)) return []
		return data.filter((item): item is string => typeof item === 'string' && slugPattern.test(item))
	} catch {
		return []
	}
}

export async function writeReviewOrder(slugs: string[]) {
	const order: string[] = []
	for (const slug of slugs) {
		if (!slugPattern.test(slug) || order.includes(slug)) continue
		order.push(slug)
	}
	await writeFile(filePath(), `${JSON.stringify(order, null, '\t')}\n`, 'utf8')
	return order
}

export async function rememberReviewOrder(slug: string) {
	const order = await readReviewOrder()
	if (order.length === 0 || order.includes(slug)) return order
	return writeReviewOrder([slug, ...order])
}

export async function forgetReviewOrder(slug: string) {
	const order = await readReviewOrder()
	if (!order.includes(slug)) return order
	return writeReviewOrder(order.filter((item) => item !== slug))
}
