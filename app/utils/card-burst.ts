const RADIUS = 108
const COUNT = 36
const DURATION = 1000

const COLORS = [
	'#ff3b30',
	'#ff6a00',
	'#ffcc00',
	'#c6f531',
	'#34c759',
	'#00d4a8',
	'#2ee6e6',
	'#32ade6',
	'#0a84ff',
	'#5e5ce6',
	'#bf5af2',
	'#ff2d92',
	'#ff4d8d',
]

export function playCardBurst(event: MouseEvent) {
	if (!import.meta.client) return
	const point = burstPoint(event)
	const root = document.createElement('div')
	root.className = 'card-burst'
	root.setAttribute('aria-hidden', 'true')
	root.style.left = `${point.x}px`
	root.style.top = `${point.y}px`
	const shift = Math.floor(Math.random() * COLORS.length)

	for (let i = 0; i < COUNT; i++) {
		const piece = document.createElement('span')
		const angle = ((i + (Math.random() - 0.5) * 0.45) / COUNT) * Math.PI * 2
		const length = 6 + Math.random() * 22
		const color = COLORS[(i + shift) % COLORS.length]
		piece.style.width = `${3 + Math.random() * 2}px`
		piece.style.height = `${length}px`
		piece.style.background = color
		piece.style.setProperty('--glow', color)
		piece.style.setProperty('--dx', `${Math.cos(angle) * RADIUS}px`)
		piece.style.setProperty('--dy', `${Math.sin(angle) * RADIUS}px`)
		piece.style.setProperty('--rot', `${(angle * 180) / Math.PI - 90}deg`)
		root.appendChild(piece)
	}

	document.body.appendChild(root)
	window.setTimeout(() => root.remove(), DURATION + 60)
}

function burstPoint(event: MouseEvent) {
	if (event.clientX || event.clientY) return { x: event.clientX, y: event.clientY }
	const el = event.target
	if (el instanceof Element) {
		const box = el.getBoundingClientRect()
		return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
	}
	return { x: 0, y: 0 }
}
