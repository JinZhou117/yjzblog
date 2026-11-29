<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))

const { data: page } = await useAsyncData(() => `review-${slug.value}`, () =>
	queryCollection('reviews').path(`/reviews/${slug.value}`).first(),
)

if (!page.value || !isPublic(page.value)) {
	throw createError({ statusCode: 404, statusMessage: '找不到这篇测评', fatal: true })
}

useSeoMeta({
	title: page.value.title,
	description: page.value.description,
})

const iconMode = ref<'origin' | 'fallback' | 'hidden'>('origin')

const iconSrc = computed(() => {
	const site = page.value?.site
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

watch(() => page.value?.site, () => {
	iconMode.value = 'origin'
})
</script>

<template>
	<article v-if="page" class="sheet">
		<NuxtLink class="back" to="/reviews">全部测评</NuxtLink>
		<div class="review-hero" :class="{ 'is-plain': page.score == null }">
			<p v-if="page.score != null" class="score" :data-verdict="page.verdict">{{ formatScore(page.score) }}</p>
			<h1>
				<img v-if="iconSrc" class="site-icon title-icon" :src="iconSrc" alt="" width="28" height="28" referrerpolicy="no-referrer" @error="onIconError">
				{{ page.title }}
			</h1>
		</div>
		<table class="review-table">
			<tbody>
				<tr>
					<th scope="row">软件</th>
					<td>
						<span class="site-link">
							<img v-if="iconSrc" class="site-icon" :src="iconSrc" alt="" width="18" height="18" referrerpolicy="no-referrer" @error="onIconError">
							{{ page.software }}
						</span>
					</td>
				</tr>
				<tr v-if="page.site">
					<th scope="row">官网</th>
					<td>
						<a class="site-link" :href="page.site">
							<img v-if="iconSrc" class="site-icon" :src="iconSrc" alt="" width="18" height="18" referrerpolicy="no-referrer" @error="onIconError">
							<span>{{ page.site.replace(/^https?:\/\//, '') }}</span>
						</a>
					</td>
				</tr>
				<tr>
					<th scope="row">摘要</th>
					<td>{{ page.description }}</td>
				</tr>
				<tr v-if="page.verdict">
					<th scope="row">结论</th>
					<td>{{ page.verdict }}</td>
				</tr>
				<tr v-if="categoryName(page.category)">
					<th scope="row">分类</th>
					<td>{{ categoryName(page.category) }}</td>
				</tr>
				<tr>
					<th scope="row">价格</th>
					<td>{{ page.price }}</td>
				</tr>
				<tr v-if="page.platforms?.length">
					<th scope="row">平台</th>
					<td>{{ page.platforms.join('、') }}</td>
				</tr>
				<tr>
					<th scope="row">日期</th>
					<td><time :datetime="page.pubDate">{{ formatDate(page.pubDate) }}</time></td>
				</tr>
				<tr v-if="page.tags?.length">
					<th scope="row">标签</th>
					<td>{{ page.tags.join('、') }}</td>
				</tr>
				<tr>
					<th scope="row">正文</th>
					<td>
						<div class="prose">
							<ContentRenderer :value="page" />
						</div>
					</td>
				</tr>
			</tbody>
		</table>
	</article>
</template>
