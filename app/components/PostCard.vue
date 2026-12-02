<script setup lang="ts">
defineOptions({ inheritAttrs: false })

const props = defineProps<{
	to?: string
	title: string
	description?: string
	date?: string
	tags?: string[]
	badge?: string
	site?: string
}>()

const iconMode = ref<'origin' | 'fallback' | 'hidden'>('origin')

const iconSrc = computed(() => {
	if (!props.site || iconMode.value === 'hidden') return ''
	try {
		const url = new URL(props.site)
		if (iconMode.value === 'fallback') {
			return `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(url.hostname)}`
		}
		return `${url.origin}/favicon.ico`
	} catch {
		return ''
	}
})

function onIconError(event: Event) {
	const src = (event.target as HTMLImageElement).currentSrc || (event.target as HTMLImageElement).src
	if (iconMode.value === 'origin' && src.includes('/favicon.ico')) {
		iconMode.value = 'fallback'
		return
	}
	if (iconMode.value !== 'origin' && src.includes('google.com/s2/favicons')) iconMode.value = 'hidden'
}

watch(() => props.site, () => {
	iconMode.value = 'origin'
})
</script>

<template>
	<NuxtLink v-if="to" v-bind="$attrs" class="post-card" :to="to">
		<span class="post-main">
			<strong class="post-title">
				<img v-if="iconSrc" class="site-icon" :src="iconSrc" alt="" width="18" height="18" referrerpolicy="no-referrer" @error="onIconError">
				{{ title }}
			</strong>
			<span v-if="description" class="post-desc">{{ description }}</span>
			<span class="post-meta">
				<time v-if="date" :datetime="date">{{ formatDate(date) }}</time>
				<span v-for="tag in tags" :key="tag" class="tag">{{ tag }}</span>
			</span>
		</span>
		<span v-if="badge" class="post-badge">{{ badge }}</span>
	</NuxtLink>
	<button v-else v-bind="$attrs" type="button" class="post-card">
		<span class="post-main">
			<strong class="post-title">
				<img v-if="iconSrc" class="site-icon" :src="iconSrc" alt="" width="18" height="18" referrerpolicy="no-referrer" @error="onIconError">
				{{ title }}
			</strong>
			<span v-if="description" class="post-desc">{{ description }}</span>
			<span class="post-meta">
				<time v-if="date" :datetime="date">{{ formatDate(date) }}</time>
				<span v-for="tag in tags" :key="tag" class="tag">{{ tag }}</span>
			</span>
		</span>
		<span v-if="badge" class="post-badge">{{ badge }}</span>
	</button>
</template>
