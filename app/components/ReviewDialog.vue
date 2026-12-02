<script setup lang="ts">
const props = defineProps<{
	review: {
		title: string
		description: string
		software?: string
		site?: string
		platforms?: string[]
		price?: string
		score?: number | null
		verdict?: string
		category?: string
		tags?: string[]
		pubDate?: string | Date
	} | null
}>()

const emit = defineEmits<{ close: [] }>()

const iconMode = ref<'origin' | 'fallback' | 'hidden'>('origin')

const iconSrc = computed(() => {
	const site = props.review?.site
	if (!site || iconMode.value === 'hidden') return ''
	try {
		const url = new URL(site)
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

function onKey(event: KeyboardEvent) {
	if (event.key === 'Escape' && props.review) {
		event.preventDefault()
		emit('close')
	}
}

watch(() => props.review, (review) => {
	iconMode.value = 'origin'
	if (!import.meta.client) return
	document.body.style.overflow = review ? 'hidden' : ''
})

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
	window.removeEventListener('keydown', onKey)
	document.body.style.overflow = ''
})
</script>

<template>
	<div v-if="review" class="review-dialog" @click.self="emit('close')">
		<article role="dialog" aria-modal="true" aria-labelledby="review-dialog-title">
			<header>
				<h2 id="review-dialog-title">
					<img v-if="iconSrc" class="site-icon title-icon" :src="iconSrc" alt="" width="28" height="28" referrerpolicy="no-referrer" @error="onIconError">
					{{ review.title }}
				</h2>
				<button type="button" @click="emit('close')">关闭</button>
			</header>
			<div class="review-dialog-body">
				<p v-if="review.score != null" class="review-dialog-score">{{ formatScore(review.score) }} {{ review.verdict }}</p>
				<table class="review-table">
					<tbody>
						<tr>
							<th scope="row">软件</th>
							<td>{{ review.software }}</td>
						</tr>
						<tr v-if="review.site">
							<th scope="row">官网</th>
							<td>
								<a class="site-link" :href="review.site" target="_blank" rel="noreferrer">
									<span>{{ review.site.replace(/^https?:\/\//, '') }}</span>
								</a>
							</td>
						</tr>
						<tr>
							<th scope="row">摘要</th>
							<td>{{ review.description }}</td>
						</tr>
						<tr v-if="review.verdict">
							<th scope="row">结论</th>
							<td>{{ review.verdict }}</td>
						</tr>
						<tr v-if="categoryName(review.category)">
							<th scope="row">分类</th>
							<td>{{ categoryName(review.category) }}</td>
						</tr>
						<tr>
							<th scope="row">价格</th>
							<td>{{ review.price }}</td>
						</tr>
						<tr v-if="review.platforms?.length">
							<th scope="row">平台</th>
							<td>{{ review.platforms.join('、') }}</td>
						</tr>
						<tr>
							<th scope="row">日期</th>
							<td><time :datetime="String(review.pubDate ?? '')">{{ formatDate(review.pubDate) }}</time></td>
						</tr>
						<tr v-if="review.tags?.length">
							<th scope="row">标签</th>
							<td>{{ review.tags.join('、') }}</td>
						</tr>
						<tr>
							<th scope="row">正文</th>
							<td>
								<div class="prose">
									<ContentRenderer :value="review" />
								</div>
							</td>
						</tr>
					</tbody>
				</table>
			</div>
		</article>
	</div>
</template>
