<script setup lang="ts">
const { data } = await useAsyncData('articles', () =>
	queryCollection('articles').order('pubDate', 'DESC').all(),
)
const articles = computed(() => (data.value ?? []).filter(isPublic))

useSeoMeta({
	title: '博客',
	description: '完整的文章。方法、一次选择背后的理由，写给以后的自己。',
})
</script>

<template>
	<p v-if="articles.length === 0" class="empty">还没有博客。在 content/articles 新建一个 .md 文件。</p>
	<div v-else class="post-list">
		<PostCard
			v-for="article in articles"
			:key="article.path"
			:to="article.path"
			:title="article.title"
			:description="article.description"
			:date="article.pubDate"
			:tags="article.tags"
		/>
	</div>
</template>
