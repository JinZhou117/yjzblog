<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))

const { data: page } = await useAsyncData(() => `note-${slug.value}`, () =>
	queryCollection('notes').path(`/notes/${slug.value}`).first(),
)

if (!page.value || !isPublic(page.value)) {
	throw createError({ statusCode: 404, statusMessage: '找不到这条随记', fatal: true })
}

useSeoMeta({
	title: page.value.title,
	description: page.value.description,
})
</script>

<template>
	<article v-if="page" class="sheet">
		<NuxtLink class="back" to="/notes">全部随记</NuxtLink>
		<h1>{{ page.title }}</h1>
		<p class="lede">{{ page.description }}</p>
		<p class="tags"><time :datetime="page.pubDate">{{ formatDate(page.pubDate) }}</time><template v-if="page.tags?.length"> · {{ page.tags.join(' · ') }}</template></p>
		<div class="prose">
			<ContentRenderer :value="page" />
		</div>
	</article>
</template>
