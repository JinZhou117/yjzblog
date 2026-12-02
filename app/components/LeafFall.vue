<template>
	<canvas ref="canvas" class="leaf-fall" aria-hidden="true" />
</template>

<script setup lang="ts">
const canvas = ref<HTMLCanvasElement | null>(null)

const FIELD = ['#EAEF9D', '#C1D95C', '#80B155', '#498428', '#336A29']
const GREENS = ['#498428', '#336A29', '#3f7a32', '#5a9a32']

type Patch = {
	x: number
	y: number
	rx: number
	ry: number
	rot: number
	color: string
}

let patches: Patch[] = []

type Leaf = {
	x: number
	y: number
	size: number
	speed: number
	sway: number
	flutter: number
	phase: number
	spin: number
	rot: number
	color: string
	width: number
}

let leaves: Leaf[] = []
let raf = 0
let last = 0
let width = 0
let height = 0

function makeLeaf(across: boolean): Leaf {
	return {
		x: Math.random() * width,
		y: across ? Math.random() * height : -20 - Math.random() * height * 0.35,
		size: 13 + Math.random() * 18,
		speed: 28 + Math.random() * 36,
		sway: 16 + Math.random() * 28,
		flutter: 0.8 + Math.random() * 1.4,
		phase: Math.random() * Math.PI * 2,
		spin: (Math.random() - 0.5) * 0.8,
		rot: Math.random() * Math.PI * 2,
		color: GREENS[Math.floor(Math.random() * GREENS.length)],
		width: 0.55 + Math.random() * 0.55,
	}
}

function drawLeaf(ctx: CanvasRenderingContext2D, leaf: Leaf) {
	const size = leaf.size
	ctx.save()
	ctx.translate(leaf.x, leaf.y)
	ctx.rotate(leaf.rot)
	ctx.scale(leaf.width, 1)
	ctx.fillStyle = leaf.color
	ctx.globalAlpha = document.documentElement.classList.contains('dark') ? 0.62 : 0.78
	ctx.beginPath()
	ctx.moveTo(0, -size)
	ctx.bezierCurveTo(size * 0.95, -size * 0.25, size * 0.72, size * 0.55, 0, size)
	ctx.bezierCurveTo(-size * 0.72, size * 0.55, -size * 0.95, -size * 0.25, 0, -size)
	ctx.fill()
	ctx.globalAlpha = document.documentElement.classList.contains('dark') ? 0.4 : 0.45
	ctx.strokeStyle = '#1b5e20'
	ctx.lineWidth = 1
	ctx.beginPath()
	ctx.moveTo(0, -size * 0.72)
	ctx.quadraticCurveTo(size * 0.06, 0, 0, size * 0.7)
	ctx.stroke()
	ctx.restore()
}

function buildField() {
	const anchors = [
		[0.12, 0.18],
		[0.78, 0.12],
		[0.48, 0.5],
		[0.16, 0.82],
		[0.84, 0.74],
	]
	const order = [...FIELD].sort(() => Math.random() - 0.5)
	patches = anchors.map(([ax, ay], index) => ({
		x: (ax + (Math.random() - 0.5) * 0.18) * width,
		y: (ay + (Math.random() - 0.5) * 0.18) * height,
		rx: width * (0.42 + Math.random() * 0.22),
		ry: height * (0.38 + Math.random() * 0.28),
		rot: Math.random() * Math.PI,
		color: order[index],
	}))
	for (let i = 0; i < 3; i++) {
		patches.push({
			x: Math.random() * width,
			y: Math.random() * height,
			rx: width * (0.28 + Math.random() * 0.2),
			ry: height * (0.24 + Math.random() * 0.22),
			rot: Math.random() * Math.PI,
			color: FIELD[Math.floor(Math.random() * FIELD.length)],
		})
	}
}

function drawField(ctx: CanvasRenderingContext2D) {
	ctx.fillStyle = '#80B155'
	ctx.fillRect(0, 0, width, height)
	for (const patch of patches) {
		ctx.save()
		ctx.translate(patch.x, patch.y)
		ctx.rotate(patch.rot)
		ctx.fillStyle = patch.color
		ctx.beginPath()
		ctx.ellipse(0, 0, patch.rx, patch.ry, 0, 0, Math.PI * 2)
		ctx.fill()
		ctx.restore()
	}
}

function resize() {
	const el = canvas.value
	if (!el) return
	const ratio = Math.min(window.devicePixelRatio || 1, 2)
	width = window.innerWidth
	height = window.innerHeight
	el.width = Math.floor(width * ratio)
	el.height = Math.floor(height * ratio)
	const ctx = el.getContext('2d')
	if (ctx) ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
	const count = width < 760 ? 22 : 46
	if (leaves.length === 0) {
		leaves = Array.from({ length: count }, () => makeLeaf(true))
	} else if (leaves.length < count) {
		leaves.push(...Array.from({ length: count - leaves.length }, () => makeLeaf(true)))
	} else {
		leaves.length = count
	}
	buildField()
}

function tick(now: number) {
	raf = requestAnimationFrame(tick)
	const el = canvas.value
	const ctx = el?.getContext('2d')
	if (!ctx || document.hidden) return
	const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016
	last = now
	const t = now / 1000
	const breeze = Math.sin(t * 0.35) * 36 + Math.sin(t * 0.13 + 1.2) * 18
	ctx.clearRect(0, 0, width, height)
	drawField(ctx)
	for (const leaf of leaves) {
		const flutter = Math.sin(t * leaf.flutter + leaf.phase)
		leaf.x += (breeze + flutter * leaf.sway) * dt
		leaf.y += leaf.speed * (0.9 + flutter * 0.12) * dt
		leaf.rot += (leaf.spin + flutter * 0.9) * dt
		if (leaf.y > height + 40) {
			leaf.y = -30
			leaf.x = Math.random() * width
		}
		if (leaf.x < -60) leaf.x = width + 30
		if (leaf.x > width + 60) leaf.x = -30
		drawLeaf(ctx, leaf)
	}
}

onMounted(() => {
	resize()
	raf = requestAnimationFrame(tick)
	window.addEventListener('resize', resize)
})

onBeforeUnmount(() => {
	cancelAnimationFrame(raf)
	window.removeEventListener('resize', resize)
})
</script>
