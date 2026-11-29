<script setup lang="ts">
const { data } = await useAsyncData('reviews', () =>
	queryCollection('reviews').order('pubDate', 'DESC').all(),
)

const reviews = computed(() => (data.value ?? []).filter(isPublic))
const active = ref('all')
const query = ref('')
const visible = computed(() => {
	const keyword = query.value.trim().toLowerCase()
	return reviews.value.filter((review) => {
		if (active.value !== 'all' && review.category !== active.value) return false
		if (!keyword) return true
		const haystack = [review.title, review.description, review.software, ...(review.tags ?? [])]
			.filter(Boolean)
			.join('\n')
			.toLowerCase()
		return haystack.includes(keyword)
	})
})

useSeoMeta({
	title: '软件测评',
	description: '用过一段时间的软件，带分数和结论。',
})
</script>

<template>
	<div class="list-toolbar">
		<FilterBar v-model="active" label="软件分类" :options="reviewCategories" />
		<input v-model="query" class="list-search" type="search" placeholder="搜索" aria-label="搜索测评">
	</div>
	<p v-if="reviews.length === 0" class="empty">还没有测评。在 content/reviews 新建一个 .md 文件。</p>
	<p v-else-if="visible.length === 0" class="empty">{{ query.trim() ? '没有找到相关测评。' : '这个分类下还没有测评。' }}</p>
	<div v-else class="post-list">
		<PostCard
			v-for="review in visible"
			:key="review.path"
			:to="review.path"
			:title="review.title"
			:description="review.description"
			:date="review.pubDate"
			:tags="review.tags"
			:site="review.site"
			:badge="review.score == null ? undefined : `${formatScore(review.score)} ${review.verdict}`"
		/>
	</div>
</template>
