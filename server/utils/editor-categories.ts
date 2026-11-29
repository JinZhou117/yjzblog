import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseEntry, trashEntry } from './editor-articles'

export type ReviewCategory = { id: string; name: string }

const filePath = () => join(process.cwd(), 'app', 'data', 'review-categories.json')
const reviewsDir = () => join(process.cwd(), 'content', 'reviews')

export async function readReviewCategories() {
	const text = await readFile(filePath(), 'utf8')
	const data = JSON.parse(text) as ReviewCategory[]
	return Array.isArray(data) ? data : []
}

async function writeReviewCategories(categories: ReviewCategory[]) {
	await writeFile(filePath(), `${JSON.stringify(categories, null, '\t')}\n`, 'utf8')
}

function assertName(name: string, categories: ReviewCategory[], ignoreId = '') {
	const trimmed = name.trim()
	if (!trimmed) throw createError({ statusCode: 400, statusMessage: '分类名不能空' })
	if (trimmed.length > 16) throw createError({ statusCode: 400, statusMessage: '分类名最多 16 个字' })
	if (categories.some((item) => item.name === trimmed && item.id !== ignoreId)) {
		throw createError({ statusCode: 400, statusMessage: '已经有这个分类名' })
	}
	return trimmed
}

export async function addReviewCategory(name: string) {
	const categories = await readReviewCategories()
	if (categories.length >= 24) throw createError({ statusCode: 400, statusMessage: '分类最多 24 个' })
	const trimmed = assertName(name, categories)
	categories.push({ id: `c${Date.now().toString(36)}`, name: trimmed })
	await writeReviewCategories(categories)
	return categories
}

export async function renameReviewCategory(id: string, name: string) {
	const categories = await readReviewCategories()
	const current = categories.find((item) => item.id === id)
	if (!current) throw createError({ statusCode: 404, statusMessage: '找不到这个分类' })
	current.name = assertName(name, categories, id)
	await writeReviewCategories(categories)
	return categories
}

export async function placeReviewCategory(id: string, index: number) {
	const categories = await readReviewCategories()
	const from = categories.findIndex((item) => item.id === id)
	if (from < 0) throw createError({ statusCode: 404, statusMessage: '找不到这个分类' })
	const [item] = categories.splice(from, 1)
	const target = Math.max(0, Math.min(Math.trunc(index), categories.length))
	categories.splice(target, 0, item)
	await writeReviewCategories(categories)
	return categories
}

export async function moveReviewCategory(id: string, direction: number) {
	const categories = await readReviewCategories()
	const index = categories.findIndex((item) => item.id === id)
	if (index < 0) return categories
	return placeReviewCategory(id, index + direction)
}

export async function ensureReviewCategory(id: string, name: string) {
	const categories = await readReviewCategories()
	const trimmed = name.trim()
	if (!trimmed || categories.some((item) => item.id === id)) return categories
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return categories
	if (trimmed.length > 16 || categories.some((item) => item.name === trimmed) || categories.length >= 24) return categories
	categories.push({ id, name: trimmed })
	await writeReviewCategories(categories)
	return categories
}

export async function deleteReviewCategory(id: string) {
	const categories = await readReviewCategories()
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
		throw createError({ statusCode: 400, statusMessage: '分类编号不合法' })
	}
	const current = categories.find((item) => item.id === id)
	if (!current) throw createError({ statusCode: 404, statusMessage: '找不到这个分类' })
	const next = categories.filter((item) => item.id !== id)
	const names = await readdir(reviewsDir()).catch(() => [] as string[])
	let trashed = 0
	for (const name of names) {
		if (!name.endsWith('.md')) continue
		const slug = name.slice(0, -3)
		const path = join(reviewsDir(), name)
		const entry = parseEntry(slug, await readFile(path, 'utf8'))
		if (entry.category !== id) continue
		await trashEntry('reviews', slug, current.name)
		trashed += 1
	}
	await writeReviewCategories(next)
	return { categories: next, trashed }
}
