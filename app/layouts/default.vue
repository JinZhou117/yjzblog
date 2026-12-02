<template>
	<div class="shell">
		<LeafFall />
		<header class="topbar" :class="{ 'is-float': floated }">
			<div class="topbar-inner">
				<nav class="nav" aria-label="页面">
					<NuxtLink v-for="item in nav" :key="item.to" :to="item.to" active-class="is-active">
						<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
							<template v-if="item.to === '/reviews'">
								<rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
								<rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
								<rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
								<rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
							</template>
							<template v-else-if="item.to === '/articles'">
								<path d="M7 4.5h6.5L18 9v10.5a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-14a1 1 0 0 1 1-1z" />
								<path d="M13.5 4.5V9H18" />
								<path d="M9 13h6M9 16.5h4" />
							</template>
							<template v-else>
								<rect x="6" y="4" width="12" height="16" rx="2" />
								<path d="M9 8.5h6M9 12h6M9 15.5h3.5" />
							</template>
						</svg>
						<span class="nav-label"><span>{{ item.label }}</span></span>
					</NuxtLink>
					<NuxtLink v-if="isDev" to="/editor" active-class="is-active">
						<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
							<path d="M4.5 19.5h4L19 9l-4-4L4.5 15.5v4z" />
							<path d="M13 7l4 4" />
						</svg>
						<span class="nav-label"><span>编辑</span></span>
					</NuxtLink>
				</nav>
				<button class="theme-btn" type="button" :aria-label="dark ? '切换到浅色' : '切换到深色'" @click="toggleTheme">
					<span class="theme-icon" :data-mode="dark ? 'dark' : 'light'" />
				</button>
			</div>
		</header>
		<div class="frame">
			<div v-if="isHome" class="banner">
				<div class="banner-copy">
					<p>{{ site.author }}</p>
					<strong>{{ site.name }}</strong>
				</div>
			</div>
			<div class="layout">
				<main class="main">
					<slot />
				</main>
			</div>
		</div>
		<footer class="footer">{{ site.author }} · {{ site.name }}</footer>
		<ConfirmDialog />
	</div>
</template>

<script setup lang="ts">
import { nav, site } from '~/site'

const route = useRoute()
const isDev = import.meta.dev
const isHome = computed(() => route.path === '/')
const floated = ref(false)
const dark = ref(false)

function toggleTheme() {
	dark.value = !dark.value
	document.documentElement.classList.toggle('dark', dark.value)
	localStorage.setItem('theme', dark.value ? 'dark' : 'light')
}

function onScroll() {
	floated.value = window.scrollY > 12
}

onMounted(() => {
	dark.value = document.documentElement.classList.contains('dark')
	onScroll()
	window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
	window.removeEventListener('scroll', onScroll)
})
</script>
