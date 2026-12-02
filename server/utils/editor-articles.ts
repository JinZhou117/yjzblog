import { mkdir, readdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { H3Event } from 'h3'
import { forgetReviewOrder, rememberReviewOrder } from './editor-order'

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const verdicts = ['推荐', '可以试试', '不推荐'] as const

export const editorKinds = ['reviews', 'articles', 'notes'] as const
export type EditorKind = (typeof editorKinds)[number]

export type EntryDraft = {
	slug: string
	title: string
	description: string
	pubDate: string
	tags: string[]
	draft: boolean
	body: string
	software: string
	site: string
	platforms: string[]
	price: string
	score: number | null
	verdict: string
	category: string
}

const kindDir: Record<EditorKind, string> = {
	reviews: 'reviews',
	articles: 'articles',
	notes: 'notes',
}

export function assertKind(value: string): EditorKind {
	if (value === 'reviews' || value === 'articles' || value === 'notes') return value
	throw createError({ statusCode: 404, statusMessage: '没有这个栏目' })
}

function contentDir(kind: EditorKind) {
	return join(process.cwd(), 'content', kindDir[kind])
}

function entryPath(kind: EditorKind, slug: string) {
	if (!slugPattern.test(slug)) {
		throw createError({ statusCode: 400, statusMessage: '网址名只能用小写英文、数字和短横线' })
	}
	return join(contentDir(kind), `${slug}.md`)
}

export function assertEditor(event: H3Event, mutate = false) {
	if (!import.meta.dev) {
		throw createError({ statusCode: 404, statusMessage: 'Not found' })
	}
	const host = getRequestHost(event, { xForwardedHost: false }).replace(/^\[|\]$/g, '')
	const hostname = host.split(':')[0]
	if (hostname !== 'localhost' && hostname !== '127.0.0.1' && hostname !== '::1') {
		throw createError({ statusCode: 403, statusMessage: '编辑器只在这台电脑上可用' })
	}
	if (mutate && getHeader(event, 'x-editor-request') !== '1') {
		throw createError({ statusCode: 400, statusMessage: '缺少编辑请求标记' })
	}
}

function unquote(raw: string) {
	const value = raw.trim()
	if (value.startsWith('"') && value.endsWith('"')) return JSON.parse(value) as string
	if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replace(/''/g, "'")
	return value
}

function emptyEntry(slug: string, body: string): EntryDraft {
	return {
		slug,
		title: '',
		description: '',
		pubDate: '',
		tags: [],
		draft: false,
		body,
		software: '',
		site: '',
		platforms: [],
		price: '',
		score: null,
		verdict: '推荐',
		category: '',
	}
}

export function parseEntry(slug: string, text: string): EntryDraft {
	const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
	if (!match) throw createError({ statusCode: 500, statusMessage: `${slug}.md 缺少开头的字段区` })
	const entry = emptyEntry(slug, match[2].replace(/^\r?\n/, '').replace(/\s+$/, ''))
	const lines = match[1].split(/\r?\n/)
	let listKey = ''
	for (const line of lines) {
		if (!line.trim()) continue
		if (line.startsWith('  - ')) {
			const item = unquote(line.slice(4))
			if (listKey === 'tags') entry.tags.push(item)
			if (listKey === 'platforms') entry.platforms.push(item)
			continue
		}
		const splitAt = line.indexOf(':')
		if (splitAt === -1) continue
		const key = line.slice(0, splitAt).trim()
		const value = line.slice(splitAt + 1).trim()
		listKey = value ? '' : key
		if (key === 'title') entry.title = unquote(value)
		if (key === 'description') entry.description = unquote(value)
		if (key === 'pubDate') entry.pubDate = value.slice(0, 10)
		if (key === 'draft') entry.draft = value === 'true'
		if (key === 'software') entry.software = unquote(value)
		if (key === 'site') entry.site = unquote(value)
		if (key === 'price') entry.price = unquote(value)
		if (key === 'score' && value) entry.score = Number(value)
		if (key === 'verdict') entry.verdict = unquote(value)
		if (key === 'category') entry.category = unquote(value)
		if (key === 'tags' && value === '[]') entry.tags = []
		if (key === 'platforms' && value === '[]') entry.platforms = []
	}
	return entry
}

function writeList(lines: string[], key: string, items: string[]) {
	if (items.length === 0) {
		lines.push(`${key}: []`)
		return
	}
	lines.push(`${key}:`)
	for (const item of items) lines.push(`  - ${JSON.stringify(item)}`)
}

export function serializeEntry(kind: EditorKind, entry: EntryDraft) {
	const lines = [
		'---',
		`title: ${JSON.stringify(entry.title)}`,
		`description: ${JSON.stringify(entry.description)}`,
		`pubDate: ${entry.pubDate}`,
	]
	if (kind === 'reviews') {
		lines.push(`software: ${JSON.stringify(entry.software)}`)
		if (entry.site) lines.push(`site: ${JSON.stringify(entry.site)}`)
		writeList(lines, 'platforms', entry.platforms)
		lines.push(`price: ${JSON.stringify(entry.price)}`)
		lines.push(`score: ${entry.score}`)
		lines.push(`verdict: ${JSON.stringify(entry.verdict)}`)
		lines.push(`category: ${JSON.stringify(entry.category)}`)
	}
	writeList(lines, 'tags', entry.tags)
	if (entry.draft) lines.push('draft: true')
	lines.push('---', '', entry.body.replace(/\s+$/, ''), '')
	return lines.join('\n')
}

export function readEntryInput(kind: EditorKind, input: Record<string, unknown> | null) {
	const source = input ?? {}
	const title = String(source.title ?? '').trim()
	const description = String(source.description ?? '').trim()
	const pubDate = String(source.pubDate ?? '').trim()
	const body = String(source.body ?? '').replace(/\r\n/g, '\n')
	const tags = Array.isArray(source.tags) ? source.tags.map((tag) => String(tag).trim()).filter(Boolean) : []
	if (!title) throw createError({ statusCode: 400, statusMessage: '标题不能空' })
	if (!description) throw createError({ statusCode: 400, statusMessage: '摘要不能空' })
	if (!/^\d{4}-\d{2}-\d{2}$/.test(pubDate)) throw createError({ statusCode: 400, statusMessage: '日期要用 2026-11-29 这种格式' })
	if (tags.length > 12 || tags.some((tag) => tag.length > 24)) {
		throw createError({ statusCode: 400, statusMessage: '标签最多 12 个，每个不超过 24 字' })
	}
	const entry: Omit<EntryDraft, 'slug'> = {
		title,
		description,
		pubDate,
		tags,
		draft: source.draft === true,
		body,
		software: '',
		site: '',
		platforms: [],
		price: '',
		score: null,
		verdict: '推荐',
		category: '',
	}
	if (kind === 'reviews') {
		entry.software = String(source.software ?? '').trim()
		entry.site = String(source.site ?? '').trim()
		entry.price = String(source.price ?? '').trim()
		entry.verdict = String(source.verdict ?? '').trim()
		entry.category = String(source.category ?? '').trim()
		entry.platforms = Array.isArray(source.platforms)
			? source.platforms.map((item) => String(item).trim()).filter(Boolean)
			: []
		const score = Number(source.score)
		if (!entry.software) throw createError({ statusCode: 400, statusMessage: '软件名不能空' })
		if (!entry.price) throw createError({ statusCode: 400, statusMessage: '价格不能空' })
		if (!Number.isFinite(score) || score < 0 || score > 10) {
			throw createError({ statusCode: 400, statusMessage: '分数要在 0 到 10 之间' })
		}
		if (!verdicts.includes(entry.verdict as (typeof verdicts)[number])) {
			throw createError({ statusCode: 400, statusMessage: '结论只能是推荐、可以试试或不推荐' })
		}
		if (entry.site && !/^https?:\/\//.test(entry.site)) {
			throw createError({ statusCode: 400, statusMessage: '官网要以 http:// 或 https:// 开头' })
		}
		entry.score = score
	}
	return entry
}

export async function listEntries(kind: EditorKind) {
	await mkdir(contentDir(kind), { recursive: true })
	const names = (await readdir(contentDir(kind))).filter((name) => name.endsWith('.md'))
	const entries = await Promise.all(
		names.map(async (name) => {
			const slug = name.slice(0, -3)
			const text = await readFile(join(contentDir(kind), name), 'utf8')
			const entry = parseEntry(slug, text)
			return {
				slug,
				title: entry.title,
				description: entry.description,
				pubDate: entry.pubDate,
				draft: entry.draft,
				category: entry.category,
				tags: entry.tags,
				software: entry.software,
				site: entry.site,
				score: entry.score,
				verdict: entry.verdict,
			}
		}),
	)
	return entries.sort((a, b) => b.pubDate.localeCompare(a.pubDate))
}

export async function readEntry(kind: EditorKind, slug: string) {
	try {
		const text = await readFile(entryPath(kind, slug), 'utf8')
		return parseEntry(slug, text)
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
			throw createError({ statusCode: 404, statusMessage: '找不到这篇' })
		}
		throw error
	}
}

export async function createEntry(kind: EditorKind, slug: string, input: ReturnType<typeof readEntryInput>) {
	const path = entryPath(kind, slug)
	try {
		await readFile(path, 'utf8')
		throw createError({ statusCode: 409, statusMessage: '这个网址名已经有一篇了' })
	} catch (error) {
		if ((error as { statusCode?: number }).statusCode === 409) throw error
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
	}
	await mkdir(contentDir(kind), { recursive: true })
	await writeFile(path, serializeEntry(kind, { slug, ...input }), 'utf8')
	if (kind === 'reviews') await rememberReviewOrder(slug)
	return readEntry(kind, slug)
}

export async function updateEntry(kind: EditorKind, slug: string, input: ReturnType<typeof readEntryInput>) {
	await readEntry(kind, slug)
	await writeFile(entryPath(kind, slug), serializeEntry(kind, { slug, ...input }), 'utf8')
	return readEntry(kind, slug)
}

function trashPaths(kind: EditorKind, slug: string) {
	if (!slugPattern.test(slug)) {
		throw createError({ statusCode: 400, statusMessage: '网址名只能用小写英文、数字和短横线' })
	}
	const dir = join(process.cwd(), '.trash', kind)
	return { dir, file: join(dir, `${slug}.md`), meta: join(dir, `${slug}.json`) }
}

async function reviewCategoryName(id: string) {
	if (!id) return ''
	try {
		const text = await readFile(join(process.cwd(), 'app', 'data', 'review-categories.json'), 'utf8')
		const data = JSON.parse(text) as { id: string; name: string }[]
		return data.find((item) => item.id === id)?.name ?? ''
	} catch {
		return ''
	}
}

function missingFile(error: unknown) {
	return (error as NodeJS.ErrnoException).code === 'ENOENT'
}

export async function trashEntry(kind: EditorKind, slug: string, categoryName?: string) {
	const from = entryPath(kind, slug)
	let text: string
	try {
		text = await readFile(from, 'utf8')
	} catch (error) {
		if (missingFile(error)) throw createError({ statusCode: 404, statusMessage: '找不到这篇' })
		throw error
	}
	const entry = parseEntry(slug, text)
	const storedName = categoryName ?? (kind === 'reviews' ? await reviewCategoryName(entry.category) : '')
	const target = trashPaths(kind, slug)
	await mkdir(target.dir, { recursive: true })
	await unlink(target.file).catch((error) => {
		if (!missingFile(error)) throw error
	})
	await unlink(target.meta).catch((error) => {
		if (!missingFile(error)) throw error
	})
	await rename(from, target.file)
	await writeFile(target.meta, `${JSON.stringify({ deletedAt: new Date().toISOString(), categoryName: storedName })}\n`, 'utf8')
	if (kind === 'reviews') await forgetReviewOrder(slug)
}

export async function listTrash() {
	const items: {
		kind: EditorKind
		slug: string
		title: string
		description: string
		pubDate: string
		draft: boolean
		category: string
		categoryName: string
		deletedAt: string
	}[] = []
	for (const kind of editorKinds) {
		let names: string[] = []
		try {
			names = (await readdir(join(process.cwd(), '.trash', kind))).filter((name) => name.endsWith('.md'))
		} catch (error) {
			if (missingFile(error)) continue
			throw error
		}
		for (const name of names) {
			const slug = name.slice(0, -3)
			const target = trashPaths(kind, slug)
			const entry = parseEntry(slug, await readFile(target.file, 'utf8'))
			let deletedAt = ''
			let categoryName = ''
			try {
				const meta = JSON.parse(await readFile(target.meta, 'utf8')) as { deletedAt?: string; categoryName?: string }
				deletedAt = meta.deletedAt ?? ''
				categoryName = meta.categoryName ?? ''
			} catch {
				deletedAt = ''
			}
			items.push({
				kind,
				slug,
				title: entry.title,
				description: entry.description,
				pubDate: entry.pubDate,
				draft: entry.draft,
				category: entry.category,
				categoryName,
				deletedAt,
			})
		}
	}
	return items.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
}

export async function restoreTrash(kind: EditorKind, slug: string) {
	const target = trashPaths(kind, slug)
	let text: string
	try {
		text = await readFile(target.file, 'utf8')
	} catch (error) {
		if (missingFile(error)) throw createError({ statusCode: 404, statusMessage: '回收站里没有这篇' })
		throw error
	}
	const dest = entryPath(kind, slug)
	try {
		await readFile(dest, 'utf8')
		throw createError({ statusCode: 409, statusMessage: '原来的位置已经有同名文章，先处理那篇再复原' })
	} catch (error) {
		if ((error as { statusCode?: number }).statusCode === 409) throw error
		if (!missingFile(error)) throw error
	}
	let categoryName = ''
	try {
		const meta = JSON.parse(await readFile(target.meta, 'utf8')) as { categoryName?: string }
		categoryName = meta.categoryName ?? ''
	} catch {
		categoryName = ''
	}
	await mkdir(contentDir(kind), { recursive: true })
	await rename(target.file, dest)
	await unlink(target.meta).catch((error) => {
		if (!missingFile(error)) throw error
	})
	if (kind === 'reviews') await rememberReviewOrder(slug)
	const entry = parseEntry(slug, text)
	return { category: entry.category, categoryName }
}

export async function purgeTrash(kind: EditorKind, slug: string) {
	const target = trashPaths(kind, slug)
	try {
		await unlink(target.file)
	} catch (error) {
		if (missingFile(error)) throw createError({ statusCode: 404, statusMessage: '回收站里没有这篇' })
		throw error
	}
	await unlink(target.meta).catch((error) => {
		if (!missingFile(error)) throw error
	})
}

export async function deleteEntry(kind: EditorKind, slug: string) {
	await trashEntry(kind, slug)
}
