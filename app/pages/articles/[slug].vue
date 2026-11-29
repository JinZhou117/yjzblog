<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))

const { data: page } = await useAsyncData(() => `article-${slug.value}`, () =>
	queryCollection('articles').path(`/articles/${slug.value}`).first(),
)

if (!page.value || !isPublic(page.value)) {
	throw createError({ statusCode: 404, statusMessage: '找不到这篇文章', fatal: true })
}

useSeoMeta({
	title: page.value.title,
	description: page.value.description,
})
</script>

<template>
	<article v-if="page" class="sheet">
		<NuxtLink class="back" to="/articles">全部博客</NuxtLink>
		<h1>{{ page.title }}</h1>
		<p class="lede">{{ page.description }}</p>
		<p class="tags"><time :datetime="page.pubDate">{{ formatDate(page.pubDate) }}</time><template v-if="page.tags?.length"> · {{ page.tags.join(' · ') }}</template></p>
		<div class="prose">
			<ContentRenderer :value="page" />
		</div>
	</article>
</template>
