<script setup lang="ts">
if (!import.meta.dev) {
	throw createError({ statusCode: 404, statusMessage: 'Not found', fatal: true })
}

const kinds = [
	{ id: 'reviews', label: '软件集', path: '/reviews' },
	{ id: 'articles', label: '博客', path: '/articles' },
	{ id: 'notes', label: '随记', path: '/notes' },
] as const

type Kind = (typeof kinds)[number]['id']

type EntrySummary = {
	slug: string
	title: string
	description: string
	pubDate: string
	draft: boolean
	category?: string
	tags?: string[]
	software?: string
	site?: string
	score?: number | null
	verdict?: string
}

type Entry = EntrySummary & {
	tags: string[]
	body: string
	software?: string
	site?: string
	platforms?: string[]
	price?: string
	score?: number | null
	verdict?: string
	category?: string
}

type TrashItem = EntrySummary & {
	kind: Kind
	category: string
	categoryName: string
	deletedAt: string
}

const kind = ref<Kind>('reviews')
const editorOpen = ref(false)
const trashOpen = ref(false)
const listCategory = ref('all')
const query = ref('')
const entryMenu = ref<{ slug: string; title: string; x: number; y: number } | null>(null)

const reviewGrid = ref<HTMLElement | null>(null)
const reviewCategories = ref<{ id: string; name: string }[]>([])
const entries = ref<EntrySummary[]>([])
const trashItems = ref<TrashItem[]>([])
const notice = ref('')
const noticeError = ref(false)
const slug = ref('')
const title = ref('')
const description = ref('')
const pubDate = ref(today())
const tags = ref('')
const draft = ref(false)
const body = ref('')
const software = ref('')
const site = ref('')
const platforms = ref('')
const price = ref('')
const score = ref<number | ''>('')
const verdict = ref('推荐')
const category = ref('')
const existing = ref(false)
const status = ref('')
const statusError = ref(false)

const current = computed(() => kinds.find((item) => item.id === kind.value) ?? kinds[0])
const visibleEntries = computed(() => {
	let list = entries.value
	if (kind.value === 'reviews' && listCategory.value !== 'all') {
		list = list.filter((entry) => (entry.category ?? '') === listCategory.value)
	}
	if (kind.value !== 'reviews') return list
	const keyword = query.value.trim().toLowerCase()
	if (!keyword) return list
	return list.filter((entry) => {
		const haystack = [entry.title, entry.description, entry.software, ...(entry.tags ?? [])]
			.filter(Boolean)
			.join('\n')
			.toLowerCase()
		return haystack.includes(keyword)
	})
})
const categoryCounts = computed(() => {
	const counts: Record<string, number> = {}
	if (kind.value !== 'reviews') return counts
	for (const entry of entries.value) {
		if (!entry.category) continue
		counts[entry.category] = (counts[entry.category] ?? 0) + 1
	}
	return counts
})

function kindLabel(id: Kind) {
	return kinds.find((item) => item.id === id)?.label ?? id
}

function pickCategory(id: string) {
	listCategory.value = id
	if (!existing.value) category.value = id === 'all' ? '' : id
}

useSeoMeta({ title: '编辑', description: '只在本机开发时使用的编辑器。' })

const headers = { 'x-editor-request': '1' }

function today() {
	return new Date().toISOString().slice(0, 10)
}

function splitList(value: string) {
	return value.split(/[,，]/).map((item) => item.trim()).filter(Boolean)
}

function apply(entry: Entry) {
	slug.value = entry.slug
	title.value = entry.title
	description.value = entry.description
	pubDate.value = entry.pubDate
	tags.value = entry.tags.join(', ')
	draft.value = entry.draft
	body.value = entry.body
	software.value = entry.software ?? ''
	site.value = entry.site ?? ''
	platforms.value = (entry.platforms ?? []).join(', ')
	price.value = entry.price ?? ''
	score.value = entry.score ?? ''
	verdict.value = entry.verdict || '推荐'
	category.value = entry.category ?? ''
	existing.value = true
	status.value = ''
}

function blank() {
	slug.value = ''
	title.value = ''
	description.value = ''
	pubDate.value = today()
	tags.value = ''
	draft.value = true
	body.value = ''
	software.value = ''
	site.value = ''
	platforms.value = ''
	price.value = ''
	score.value = ''
	verdict.value = '推荐'
	category.value = ''
	existing.value = false
	status.value = `新${current.value.label}还没保存。`
	statusError.value = false
}

let listRequest = 0

async function refresh() {
	const request = ++listRequest
	const requested = kind.value
	const data = await $fetch<{ entries: EntrySummary[] }>(`/api/editor/${requested}`)
	if (request !== listRequest || requested !== kind.value) return
	entries.value = data.entries
}

async function refreshTrash() {
	const data = await $fetch<{ entries: TrashItem[] }>('/api/editor/trash')
	trashItems.value = data.entries
}

function showNotice(message: string, error = false) {
	notice.value = message
	noticeError.value = error
}

async function openEntry(name: string) {
	const data = await $fetch<{ entry: Entry }>(`/api/editor/${kind.value}/${name}`)
	apply(data.entry)
	editorOpen.value = true
}

function startNew() {
	blank()
	if (kind.value === 'reviews' && listCategory.value !== 'all') category.value = listCategory.value
	editorOpen.value = true
}

async function switchKind(next: Kind) {
	trashOpen.value = false
	if (next === kind.value) return
	kind.value = next
	listCategory.value = 'all'
	query.value = ''
	editorOpen.value = false
	closeEntryMenu()
	blank()
	status.value = ''
	showNotice('')
	await refresh()
}

async function openTrash() {
	trashOpen.value = true
	editorOpen.value = false
	closeEntryMenu()
	showNotice('')
	await refreshTrash()
}

function payload() {
	return {
		title: title.value,
		description: description.value,
		pubDate: pubDate.value,
		tags: splitList(tags.value),
		draft: draft.value,
		body: body.value,
		software: software.value,
		site: site.value,
		platforms: splitList(platforms.value),
		price: price.value,
		score: score.value === '' ? null : Number(score.value),
		verdict: verdict.value,
		category: category.value,
	}
}

async function save() {
	try {
		const data = existing.value
			? await $fetch<{ entry: Entry }>(`/api/editor/${kind.value}/${slug.value}`, { method: 'PUT', headers, body: payload() })
			: await $fetch<{ entry: Entry }>(`/api/editor/${kind.value}`, { method: 'POST', headers, body: { ...payload(), slug: slug.value.trim() } })
		apply(data.entry)
		await refresh()
		status.value = draft.value ? '已存成草稿。本地能看到，生成静态站时会跳过。' : '已写入文件。'
		statusError.value = false
	} catch (error) {
		status.value = messageOf(error, '保存失败')
		statusError.value = true
	}
}

function openEntryMenu(entry: EntrySummary, event: MouseEvent) {
	const width = 132
	const height = 52
	entryMenu.value = {
		slug: entry.slug,
		title: entry.title || entry.slug,
		x: Math.min(event.clientX, window.innerWidth - width - 8),
		y: Math.min(event.clientY, window.innerHeight - height - 8),
	}
}

function closeEntryMenu() {
	entryMenu.value = null
}

async function removeEntry(slugName: string, label: string) {
	closeEntryMenu()
	const { ask } = useConfirm()
	if (!await ask(`删除「${label}」？它会进回收站，之后可以复原。`)) return
	try {
		await $fetch(`/api/editor/${kind.value}/${slugName}`, { method: 'DELETE', headers })
		if (existing.value && slug.value === slugName) {
			blank()
			editorOpen.value = false
		}
		status.value = '已放进回收站。'
		statusError.value = false
		showNotice('已放进回收站。')
		await Promise.all([refresh(), refreshTrash()])
	} catch (error) {
		const message = messageOf(error, '删除失败')
		status.value = message
		statusError.value = true
		showNotice(message, true)
	}
}

async function onCategoryRemoved(id: string) {
	const removedOpen = existing.value && category.value === id
	if (listCategory.value === id) listCategory.value = 'all'
	if (removedOpen) {
		editorOpen.value = false
		blank()
	}
	await Promise.all([refresh(), refreshTrash()])
}

async function restoreItem(item: TrashItem) {
	try {
		const data = await $fetch<{ categories?: { id: string; name: string }[] }>(`/api/editor/trash/${item.kind}/${item.slug}/restore`, {
			method: 'POST',
			headers,
		})
		if (data.categories) reviewCategories.value = data.categories
		showNotice(`已复原「${item.title || item.slug}」。`)
		await Promise.all([refreshTrash(), item.kind === kind.value ? refresh() : Promise.resolve()])
	} catch (error) {
		showNotice(messageOf(error, '复原失败'), true)
	}
}

async function purgeItem(item: TrashItem) {
	const { ask } = useConfirm()
	if (!await ask(`彻底删除「${item.title || item.slug}」？删掉之后不能恢复。`)) return
	try {
		await $fetch(`/api/editor/trash/${item.kind}/${item.slug}`, { method: 'DELETE', headers })
		showNotice(`已彻底删除「${item.title || item.slug}」。`)
		await refreshTrash()
	} catch (error) {
		showNotice(messageOf(error, '删除失败'), true)
	}
}

async function remove() {
	if (!existing.value) return
	await removeEntry(slug.value, title.value || slug.value)
}

const dragSlug = ref('')
const cardGhost = ref<{ title: string; x: number; y: number; width: number; height: number; tilt: number; lift: boolean; settling: boolean } | null>(null)
let cardPointer: { slug: string; x: number; y: number } | null = null
let cardGrabbed: { left: number; top: number } | null = null
let cardSnapshot: string[] | null = null
let cardMoved = false
let lastCardX = 0
let cardFlip = 0
let cardSettle = 0

function cardRest(node: HTMLElement) {
	const rect = node.getBoundingClientRect()
	const raw = getComputedStyle(node).transform
	const shift = raw && raw !== 'none' ? new DOMMatrix(raw) : new DOMMatrix()
	return {
		left: rect.left - shift.m41,
		top: rect.top - shift.m42,
		right: rect.right - shift.m41,
		bottom: rect.bottom - shift.m42,
		width: rect.width,
		height: rect.height,
	}
}

function cardTarget(x: number, y: number) {
	const cards = [...(reviewGrid.value?.querySelectorAll<HTMLElement>('[data-slug]') ?? [])]
	let target = cards.length
	for (let index = 0; index < cards.length; index += 1) {
		const rect = cardRest(cards[index])
		const passed = y > rect.bottom - 2 || (y >= rect.top && x > rect.left + rect.width / 2)
		if (!passed) {
			target = index
			break
		}
	}
	const from = visibleEntries.value.findIndex((item) => item.slug === dragSlug.value)
	if (from > -1 && from < target) target -= 1
	return Math.max(0, target)
}

async function slideCards(target: number) {
	const visible = visibleEntries.value
	const from = visible.findIndex((item) => item.slug === dragSlug.value)
	if (!reviewGrid.value || from < 0 || from === target) return
	const token = ++cardFlip
	const before = new Map<string, { left: number; top: number }>()
	for (const node of reviewGrid.value.querySelectorAll<HTMLElement>('[data-slug]')) {
		const slugName = node.dataset.slug
		if (!slugName) continue
		const rect = node.getBoundingClientRect()
		before.set(slugName, { left: rect.left, top: rect.top })
		node.getAnimations().forEach((anim) => anim.cancel())
	}
	const nextVisible = visible.slice()
	const [item] = nextVisible.splice(from, 1)
	nextVisible.splice(target, 0, item)
	const queue = nextVisible.slice()
	const moving = new Set(visible.map((entry) => entry.slug))
	entries.value = entries.value.map((entry) => (moving.has(entry.slug) ? queue.shift() ?? entry : entry))
	await nextTick()
	if (token !== cardFlip || !reviewGrid.value) return
	for (const node of reviewGrid.value.querySelectorAll<HTMLElement>('[data-slug]')) {
		const slugName = node.dataset.slug
		const prev = slugName ? before.get(slugName) : undefined
		if (!prev) continue
		const rect = node.getBoundingClientRect()
		const dx = prev.left - rect.left
		const dy = prev.top - rect.top
		if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue
		node.animate(
			[{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
			{ duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
		)
	}
}

function clearCardDrag() {
	document.body.classList.remove('is-grabbing')
	cardPointer = null
	cardGrabbed = null
	dragSlug.value = ''
	cardGhost.value = null
}

function cancelCardDrag() {
	if (cardSnapshot) {
		const bySlug = new Map(entries.value.map((entry) => [entry.slug, entry]))
		entries.value = cardSnapshot.map((slugName) => bySlug.get(slugName)).filter((entry): entry is EntrySummary => Boolean(entry))
	}
	cardSnapshot = null
	cardMoved = false
	cardFlip += 1
	cardSettle += 1
	clearCardDrag()
}

async function commitCardDrag() {
	const previous = cardSnapshot
	cardSnapshot = null
	if (!previous) return
	const next = entries.value.map((entry) => entry.slug)
	if (next.join('\n') === previous.join('\n')) return
	try {
		await $fetch('/api/editor/review-order', { method: 'PUT', headers, body: { slugs: next } })
	} catch (error) {
		const bySlug = new Map(entries.value.map((entry) => [entry.slug, entry]))
		entries.value = previous.map((slugName) => bySlug.get(slugName)).filter((entry): entry is EntrySummary => Boolean(entry))
		showNotice(messageOf(error, '顺序没保存'), true)
	}
}

function onCardPointerDown(entry: EntrySummary, event: PointerEvent) {
	if (event.button !== 0) return
	cardSettle += 1
	cardMoved = false
	const row = event.currentTarget as HTMLElement
	try {
		row.setPointerCapture?.(event.pointerId)
	} catch {
		/* 合成事件没有真实指针，仍然按坐标排序。 */
	}
	dragSlug.value = ''
	cardPointer = { slug: entry.slug, x: event.clientX, y: event.clientY }
}

function onCardPointerMove(event: PointerEvent) {
	if (!cardPointer) return
	const moved = Math.abs(event.clientX - cardPointer.x) + Math.abs(event.clientY - cardPointer.y)
	if (!dragSlug.value && moved < 4) return
	if (!dragSlug.value) {
		const row = reviewGrid.value?.querySelector<HTMLElement>(`[data-slug="${cardPointer.slug}"]`)
		const rect = row?.getBoundingClientRect()
		const item = entries.value.find((entry) => entry.slug === cardPointer?.slug)
		if (!rect || !item) return
		document.body.classList.add('is-grabbing')
		cardSnapshot = entries.value.map((entry) => entry.slug)
		cardGrabbed = { left: rect.left, top: rect.top }
		lastCardX = event.clientX
		dragSlug.value = cardPointer.slug
		cardGhost.value = {
			title: item.title || item.slug,
			x: rect.left,
			y: rect.top,
			width: rect.width,
			height: rect.height,
			tilt: 0,
			lift: true,
			settling: false,
		}
	}
	if (!cardGhost.value || !cardGrabbed || !cardPointer) return
	cardMoved = true
	const velocity = event.clientX - lastCardX
	lastCardX = event.clientX
	const tilt = Math.max(-8, Math.min(8, cardGhost.value.tilt * 0.55 + velocity * 0.45))
	cardGhost.value = {
		...cardGhost.value,
		x: cardGrabbed.left + event.clientX - cardPointer.x,
		y: cardGrabbed.top + event.clientY - cardPointer.y,
		tilt,
	}
	void slideCards(cardTarget(event.clientX, event.clientY))
}

function onCardPointerUp() {
	const dragged = dragSlug.value
	const didDrag = cardMoved
	cardPointer = null
	cardGrabbed = null
	const row = dragged ? reviewGrid.value?.querySelector<HTMLElement>(`[data-slug="${dragged}"]`) : null
	if (cardGhost.value && row) {
		const rect = cardRest(row)
		const token = ++cardSettle
		cardGhost.value = { ...cardGhost.value, x: rect.left, y: rect.top, tilt: 0, lift: false, settling: true }
		window.setTimeout(() => {
			if (cardSettle === token) clearCardDrag()
		}, 200)
	} else {
		clearCardDrag()
	}
	if (dragged) void commitCardDrag()
	else if (!didDrag) cardMoved = false
}

function onCardClick(slugName: string) {
	if (cardMoved) {
		cardMoved = false
		return
	}
	void openEntry(slugName)
}

function reviewTags(entry: EntrySummary) {
	return entry.draft ? ['草稿', ...(entry.tags ?? [])] : (entry.tags ?? [])
}

function reviewBadge(entry: EntrySummary) {
	if (entry.score == null) return undefined
	return `${formatScore(entry.score)} ${entry.verdict ?? ''}`.trim()
}

function reviewEmpty() {
	if (entries.value.length === 0) return '软件集还是空的。'
	if (query.value.trim()) return '没有找到相关软件。'
	return '这个分类下还没有软件。'
}

function onEditorKey(event: KeyboardEvent) {
	if (event.key !== 'Escape') return
	if (dragSlug.value || cardPointer) {
		cancelCardDrag()
		return
	}
	if (useConfirm().pending.value) return
	if (document.activeElement?.closest('.editor-categories')) return
	if (entryMenu.value) {
		closeEntryMenu()
		return
	}
	if (document.querySelector('.category-menu')) return
	editorOpen.value = false
}

onMounted(() => {
	window.addEventListener('click', closeEntryMenu)
	window.addEventListener('scroll', closeEntryMenu, true)
	window.addEventListener('keydown', onEditorKey)
})

onBeforeUnmount(() => {
	cancelCardDrag()
	window.removeEventListener('click', closeEntryMenu)
	window.removeEventListener('scroll', closeEntryMenu, true)
	window.removeEventListener('keydown', onEditorKey)
})

function messageOf(error: unknown, fallback: string) {
	if (error && typeof error === 'object' && 'data' in error) {
		const data = (error as { data?: { statusMessage?: string; message?: string } }).data
		if (data?.statusMessage) return data.statusMessage
		if (data?.message) return data.message
	}
	return error instanceof Error ? error.message : fallback
}

const [categoryData] = await Promise.all([
	$fetch<{ categories: { id: string; name: string }[] }>('/api/editor/review-categories'),
	refresh(),
	refreshTrash(),
])
reviewCategories.value = categoryData.categories
</script>

<template>
	<div class="editor-page">
		<div class="editor-bars">
			<nav class="editor-nav" aria-label="编辑栏目">
				<button
					v-for="item in kinds"
					:key="item.id"
					type="button"
					:class="{ 'is-active': !trashOpen && kind === item.id }"
					@click="switchKind(item.id)"
				>
					{{ item.label }}
				</button>
			</nav>
			<nav class="editor-nav" aria-label="回收站">
				<button type="button" :class="{ 'is-active': trashOpen }" @click="openTrash">
					回收站<span v-if="trashItems.length" class="editor-trash-count">{{ trashItems.length }}</span>
				</button>
			</nav>
		</div>
		<p v-if="notice" class="editor-notice" :class="{ 'is-error': noticeError }">{{ notice }}</p>
		<div v-if="kind === 'reviews' && !trashOpen" class="editor-categories" aria-label="软件集分类">
			<button type="button" :class="{ 'is-active': listCategory === 'all' }" @click="pickCategory('all')">全部</button>
			<EditorCategories
				v-model="reviewCategories"
				:counts="categoryCounts"
				:active="listCategory"
				@select="pickCategory"
				@removed="onCategoryRemoved"
				@notice="showNotice"
			/>
			<input v-model="query" class="list-search" type="search" placeholder="搜索" aria-label="搜索软件">
		</div>
		<div v-if="trashOpen" class="editor-cards">
			<p v-if="trashItems.length === 0" class="hint editor-cards-empty">回收站是空的。</p>
			<article v-for="item in trashItems" :key="`${item.kind}-${item.slug}`" class="editor-card is-trash">
				<strong>{{ item.title || item.slug }}</strong>
				<p v-if="item.description">{{ item.description }}</p>
				<small>{{ kindLabel(item.kind) }}<template v-if="item.categoryName"> · {{ item.categoryName }}</template>{{ item.draft ? ' · 草稿' : '' }} · {{ item.pubDate }}</small>
				<div class="trash-actions">
					<button type="button" @click="restoreItem(item)">复原</button>
					<button type="button" class="danger" @click="purgeItem(item)">彻底删除</button>
				</div>
			</article>
		</div>
		<div v-else-if="kind === 'reviews'" ref="reviewGrid" class="review-grid">
			<button type="button" class="editor-card is-new" @click="startNew">新建软件集</button>
			<p v-if="visibleEntries.length === 0" class="hint editor-cards-empty">{{ reviewEmpty() }}</p>
			<PostCard
				v-for="entry in visibleEntries"
				:key="entry.slug"
				:data-slug="entry.slug"
				:class="{ 'is-current': editorOpen && existing && entry.slug === slug, 'is-placeholder': dragSlug === entry.slug }"
				:title="entry.title || entry.slug"
				:description="entry.description"
				:date="entry.pubDate"
				:tags="reviewTags(entry)"
				:site="entry.site"
				:badge="reviewBadge(entry)"
				@pointerdown="onCardPointerDown(entry, $event)"
				@pointermove="onCardPointerMove"
				@pointerup="onCardPointerUp"
				@pointercancel="onCardPointerUp"
				@click="onCardClick(entry.slug)"
				@contextmenu.prevent="openEntryMenu(entry, $event)"
			/>
		</div>
		<div v-else class="editor-cards">
			<button type="button" class="editor-card is-new" @click="startNew">新建{{ current.label }}</button>
			<p v-if="visibleEntries.length === 0" class="hint editor-cards-empty">这个分类下还没有文章。</p>
			<button
				v-for="entry in visibleEntries"
				:key="entry.slug"
				type="button"
				class="editor-card"
				:class="{ 'is-current': editorOpen && existing && entry.slug === slug }"
				@click="openEntry(entry.slug)"
				@contextmenu.prevent="openEntryMenu(entry, $event)"
			>
				<strong>{{ entry.title || entry.slug }}</strong>
				<p v-if="entry.description">{{ entry.description }}</p>
				<small>{{ entry.draft ? '草稿 · ' : '' }}{{ entry.pubDate }}</small>
			</button>
		</div>
		<div v-if="editorOpen" class="editor-dialog" @click.self="editorOpen = false">
			<article role="dialog" aria-modal="true" :aria-labelledby="'editor-dialog-title'">
				<header>
					<strong id="editor-dialog-title">{{ existing ? (title || slug) : `新${current.label}` }}</strong>
					<button type="button" @click="editorOpen = false">关闭</button>
				</header>
			<form class="editor-form" @submit.prevent="save">
				<label>网址名
					<input v-model="slug" :readonly="existing" required pattern="[a-z0-9]+(-[a-z0-9]+)*" autocomplete="off" spellcheck="false">
				</label>
				<p class="hint">只用小写英文、数字和短横线。保存之后不能改，它会变成 {{ current.path }}/网址名。</p>
				<label>标题 <input v-model="title" required></label>
				<label>摘要 <textarea v-model="description" rows="3" required /></label>
				<label>日期 <input v-model="pubDate" type="date" required></label>
				<label>标签 <input v-model="tags" placeholder="写作, 方法"></label>
				<div v-if="kind === 'reviews'" class="review-fields">
					<label>软件名 <input v-model="software" required></label>
					<label>价格 <input v-model="price" placeholder="免费" required></label>
					<label>分数 <input v-model="score" type="number" min="0" max="10" step="0.1" required></label>
					<label>结论
						<select v-model="verdict">
							<option>推荐</option>
							<option>可以试试</option>
							<option>不推荐</option>
						</select>
					</label>
					<label>分类
						<select v-model="category">
							<option value="">未分类</option>
							<option v-for="item in reviewCategories" :key="item.id" :value="item.id">{{ item.name }}</option>
						</select>
					</label>
					<label>平台 <input v-model="platforms" placeholder="Windows, macOS"></label>
					<label class="span-2">官网 <input v-model="site" placeholder="https://"></label>
				</div>
				<label class="editor-check"><input v-model="draft" type="checkbox">存成草稿</label>
				<label>正文（Markdown） <textarea v-model="body" class="body" /></label>
				<div class="editor-actions">
					<button class="primary" type="submit">{{ existing ? '保存' : '创建' }}</button>
					<button v-if="existing" type="button" @click="blank">新建</button>
					<button v-if="existing" type="button" @click="remove">删除</button>
					<NuxtLink v-if="existing" :to="`${current.path}/${slug}`">查看</NuxtLink>
				</div>
				<p class="editor-status" :style="statusError ? 'color:#9a4038' : ''">{{ status }}</p>
			</form>
			</article>
		</div>
		<div v-if="entryMenu" class="category-menu" :style="{ left: `${entryMenu.x}px`, top: `${entryMenu.y}px` }" @click.stop>
			<button type="button" class="danger" @click="removeEntry(entryMenu.slug, entryMenu.title)">删除</button>
		</div>
		<Teleport to="body">
			<div
				v-if="cardGhost"
				class="review-ghost"
				:class="{ 'is-settling': cardGhost.settling }"
				:style="{
					left: `${cardGhost.x}px`,
					top: `${cardGhost.y}px`,
					width: `${cardGhost.width}px`,
					height: `${cardGhost.height}px`,
					transform: `scale(${cardGhost.lift ? 1.04 : 1}) rotate(${cardGhost.tilt}deg)`,
				}"
			>{{ cardGhost.title }}</div>
		</Teleport>
	</div>
</template>
