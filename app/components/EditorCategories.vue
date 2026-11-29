<script setup lang="ts">
type Category = { id: string; name: string }

const categories = defineModel<Category[]>({ required: true })
const props = defineProps<{ counts?: Record<string, number>; active?: string }>()
const emit = defineEmits<{ removed: [id: string]; select: [id: string]; notice: [message: string, error: boolean] }>()

const name = ref('')
const adding = ref(false)
const editing = ref('')
const draftName = ref('')
const dragId = ref('')
const listEl = ref<HTMLElement | null>(null)
const ghost = ref<{ name: string; x: number; y: number; width: number; height: number; tilt: number; lift: boolean; settling: boolean } | null>(null)
let pointerStart: { id: string; x: number; y: number } | null = null
let grabbed: { left: number; top: number } | null = null
let snapshot: Category[] | null = null
let lastPointerX = 0
let settleToken = 0
const menu = ref<{ id: string; name: string; x: number; y: number } | null>(null)
const headers = { 'x-editor-request': '1' }
let cancelEdit = false

watch(adding, (open) => {
	if (!open) return
	nextTick(() => document.querySelector<HTMLInputElement>('.category-add input')?.focus())
})

function fail(error: unknown) {
	let message = '操作失败'
	if (error && typeof error === 'object' && 'data' in error) {
		const data = (error as { data?: { statusMessage?: string } }).data
		message = data?.statusMessage || message
	}
	emit('notice', message, true)
}

function reload(next: Category[]) {
	categories.value = next
}

async function add() {
	try {
		const data = await $fetch<{ categories: Category[] }>('/api/editor/review-categories', {
			method: 'POST',
			headers,
			body: { name: name.value },
		})
		name.value = ''
		adding.value = false
		reload(data.categories)
	} catch (error) {
		fail(error)
	}
}

async function saveName(id: string) {
	if (cancelEdit) {
		cancelEdit = false
		return
	}
	if (editing.value !== id) return
	try {
		const data = await $fetch<{ categories: Category[] }>(`/api/editor/review-categories/${id}`, {
			method: 'PUT',
			headers,
			body: { name: draftName.value },
		})
		editing.value = ''
		reload(data.categories)
	} catch (error) {
		fail(error)
	}
}

function startRename(id: string, label: string) {
	menu.value = null
	editing.value = id
	draftName.value = label
	nextTick(() => document.querySelector<HTMLInputElement>('.editor-categories li input')?.focus())
}

function restRect(node: HTMLElement) {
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

function targetIndex(x: number, y: number) {
	const rows = [...(listEl.value?.querySelectorAll<HTMLElement>('li') ?? [])]
	let target = rows.length
	for (let index = 0; index < rows.length; index += 1) {
		const rect = restRect(rows[index])
		const past = y > rect.bottom - 2 || (y >= rect.top && x > rect.left + rect.width / 2)
		if (!past) {
			target = index
			break
		}
	}
	const from = categories.value.findIndex((item) => item.id === dragId.value)
	if (from > -1 && from < target) target -= 1
	return target
}

let flipToken = 0

async function slideTo(target: number) {
	const from = categories.value.findIndex((item) => item.id === dragId.value)
	if (!listEl.value || from < 0 || from === target) return
	const token = ++flipToken
	const before = new Map<string, { left: number; top: number }>()
	for (const node of listEl.value.querySelectorAll<HTMLElement>('li')) {
		const id = node.dataset.id
		if (!id) continue
		const rect = node.getBoundingClientRect()
		before.set(id, { left: rect.left, top: rect.top })
		node.getAnimations().forEach((anim) => anim.cancel())
	}
	const next = categories.value.slice()
	const [item] = next.splice(from, 1)
	next.splice(target, 0, item)
	categories.value = next
	await nextTick()
	if (token !== flipToken || !listEl.value) return
	for (const node of listEl.value.querySelectorAll<HTMLElement>('li')) {
		const id = node.dataset.id
		const prev = id ? before.get(id) : undefined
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

function clearDrag() {
	document.body.classList.remove('is-grabbing')
	pointerStart = null
	grabbed = null
	dragId.value = ''
	ghost.value = null
}

function cancelDrag() {
	if (snapshot) categories.value = snapshot.slice()
	snapshot = null
	flipToken += 1
	settleToken += 1
	clearDrag()
}

async function commitDrag(id: string) {
	const previous = snapshot
	snapshot = null
	if (!previous) return
	const index = categories.value.findIndex((item) => item.id === id)
	const original = previous.findIndex((item) => item.id === id)
	if (index < 0 || index === original) return
	try {
		const data = await $fetch<{ categories: Category[] }>(`/api/editor/review-categories/${id}/move`, {
			method: 'POST',
			headers,
			body: { index },
		})
		reload(data.categories)
	} catch (error) {
		categories.value = previous
		fail(error)
	}
}

function onPointerDown(id: string, event: PointerEvent) {
	if (event.button !== 0 || editing.value === id) return
	settleToken += 1
	const row = event.currentTarget as HTMLElement
	if (row.setPointerCapture) {
		try {
			row.setPointerCapture(event.pointerId)
		} catch {
			/* 合成事件没有真实指针，仍然按坐标排序。 */
		}
	}
	dragId.value = ''
	menu.value = null
	pointerStart = { id, x: event.clientX, y: event.clientY }
}

function onPointerMove(event: PointerEvent) {
	if (!pointerStart) return
	const moved = Math.abs(event.clientX - pointerStart.x) + Math.abs(event.clientY - pointerStart.y)
	if (!dragId.value && moved < 4) return
	if (!dragId.value) {
		const row = listEl.value?.querySelector<HTMLElement>(`li[data-id="${pointerStart.id}"]`)
		const rect = row?.getBoundingClientRect()
		const item = categories.value.find((entry) => entry.id === pointerStart.id)
		if (!rect || !item) return
		document.body.classList.add('is-grabbing')
		snapshot = categories.value.slice()
		grabbed = { left: rect.left, top: rect.top }
		lastPointerX = event.clientX
		dragId.value = pointerStart.id
		ghost.value = {
			name: item.name,
			x: rect.left,
			y: rect.top,
			width: rect.width,
			height: rect.height,
			tilt: 0,
			lift: true,
			settling: false,
		}
	}
	if (!ghost.value || !grabbed) return
	const velocity = event.clientX - lastPointerX
	lastPointerX = event.clientX
	const tilt = Math.max(-8, Math.min(8, ghost.value.tilt * 0.55 + velocity * 0.45))
	ghost.value = {
		...ghost.value,
		x: grabbed.left + event.clientX - pointerStart.x,
		y: grabbed.top + event.clientY - pointerStart.y,
		tilt,
	}
	void slideTo(targetIndex(event.clientX, event.clientY))
}

function onPointerUp() {
	const dragged = dragId.value
	const start = pointerStart
	pointerStart = null
	grabbed = null
	const row = dragged ? listEl.value?.querySelector<HTMLElement>(`li[data-id="${dragged}"]`) : null
	if (ghost.value && row) {
		const rect = restRect(row)
		const token = ++settleToken
		ghost.value = {
			...ghost.value,
			x: rect.left,
			y: rect.top,
			tilt: 0,
			lift: false,
			settling: true,
		}
		window.setTimeout(() => {
			if (settleToken === token) clearDrag()
		}, 200)
	} else {
		clearDrag()
	}
	if (dragged) void commitDrag(dragged)
	else if (start) emit('select', start.id)
}

function openMenu(item: Category, event: MouseEvent) {
	const width = 132
	const height = 84
	menu.value = {
		id: item.id,
		name: item.name,
		x: Math.min(event.clientX, window.innerWidth - width - 8),
		y: Math.min(event.clientY, window.innerHeight - height - 8),
	}
}

async function remove(id: string, label: string) {
	menu.value = null
	const count = props.counts?.[id] ?? 0
	const { ask } = useConfirm()
	const message = count > 0
		? `删除分类「${label}」？里面的 ${count} 篇测评会一起进回收站。`
		: `删除分类「${label}」？`
	if (!await ask(message)) return
	try {
		const data = await $fetch<{ categories: Category[]; trashed: number }>(`/api/editor/review-categories/${id}`, {
			method: 'DELETE',
			headers,
		})
		if (editing.value === id) editing.value = ''
		reload(data.categories)
		if (data.trashed > 0) emit('notice', `${data.trashed} 篇测评已进回收站。`, false)
		emit('removed', id)
	} catch (error) {
		fail(error)
	}
}

function closeMenu() {
	menu.value = null
}

onMounted(() => {
	window.addEventListener('click', closeMenu)
	window.addEventListener('scroll', closeMenu, true)
	window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
	cancelDrag()
	window.removeEventListener('click', closeMenu)
	window.removeEventListener('scroll', closeMenu, true)
	window.removeEventListener('keydown', onKey)
})

function onKey(event: KeyboardEvent) {
	if (event.key !== 'Escape') return
	menu.value = null
	cancelEdit = true
	editing.value = ''
	cancelDrag()
}
</script>

<template>
	<ul ref="listEl" class="editor-category-tags">
		<li
			v-for="item in categories"
			:key="item.id"
			:data-id="item.id"
			:class="{ 'is-placeholder': dragId === item.id, 'is-active': active === item.id }"
			title="拖动排序，右键改名或删除"
			@pointerdown="onPointerDown(item.id, $event)"
			@pointermove="onPointerMove"
			@pointerup="onPointerUp"
			@pointercancel="onPointerUp"
			@contextmenu.prevent="openMenu(item, $event)"
		>
			<input
				v-if="editing === item.id"
				v-model="draftName"
				maxlength="16"
				@pointerdown.stop
				@keydown.enter.prevent="saveName(item.id)"
				@blur="saveName(item.id)"
			>
			<strong v-else>{{ item.name }}</strong>
		</li>
	</ul>
	<form class="category-add" @submit.prevent="add">
		<input v-if="adding" v-model="name" maxlength="16" placeholder="新分类" required @keydown.esc="adding = false">
		<button v-if="adding" type="submit">添加</button>
		<button v-else type="button" @click="adding = true">添加</button>
	</form>
	<Teleport to="body">
		<div
			v-if="ghost"
			class="category-ghost"
			:class="{ 'is-settling': ghost.settling }"
			:style="{
				left: `${ghost.x}px`,
				top: `${ghost.y}px`,
				width: `${ghost.width}px`,
				height: `${ghost.height}px`,
				transform: `scale(${ghost.lift ? 1.06 : 1}) rotate(${ghost.tilt}deg)`,
			}"
		>{{ ghost.name }}</div>
	</Teleport>
	<div v-if="menu" class="category-menu" :style="{ left: `${menu.x}px`, top: `${menu.y}px` }" @click.stop>
		<button type="button" @click="startRename(menu.id, menu.name)">改名</button>
		<button type="button" class="danger" @click="remove(menu.id, menu.name)">删除</button>
	</div>
</template>
