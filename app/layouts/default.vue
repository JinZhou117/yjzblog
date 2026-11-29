<template>
	<div class="shell">
		<header class="topbar" :class="{ 'is-float': floated }">
			<div class="topbar-inner">
				<NuxtLink class="brand" to="/">{{ site.name }}</NuxtLink>
				<nav class="nav" aria-label="页面">
					<NuxtLink v-for="item in nav" :key="item.to" :to="item.to" active-class="is-active">{{ item.label }}</NuxtLink>
					<NuxtLink v-if="isDev" to="/editor" active-class="is-active">编辑</NuxtLink>
					<button class="theme-btn" type="button" :aria-label="dark ? '切换到浅色' : '切换到深色'" @click="toggleTheme">
						<span class="theme-icon" :data-mode="dark ? 'dark' : 'light'" />
					</button>
				</nav>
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
