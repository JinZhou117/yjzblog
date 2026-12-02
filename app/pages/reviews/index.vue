<script setup lang="ts">
import reviewOrder from '~/data/review-order.json'

const { data } = await useAsyncData('reviews', () =>
	queryCollection('reviews').order('pubDate', 'DESC').all(),
)

const reviews = computed(() => sortByReviewOrder((data.value ?? []).filter(isPublic), reviewOrder))
const active = ref('all')
const query = ref('')
const selected = ref<(typeof reviews.value)[number] | null>(null)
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
	title: '软件集',
	description: '收在这里的软件。',
})
</script>

<template>
	<div class="list-toolbar">
		<FilterBar v-model="active" label="软件分类" :options="reviewCategories" />
		<input v-model="query" class="list-search" type="search" placeholder="搜索" aria-label="搜索软件">
	</div>
	<p v-if="reviews.length === 0" class="empty">软件集还是空的。在 content/reviews 新建一个 .md 文件。</p>
	<p v-else-if="visible.length === 0" class="empty">{{ query.trim() ? '没有找到相关软件。' : '这个分类下还没有软件。' }}</p>
	<div v-else class="review-grid">
		<PostCard
			v-for="review in visible"
			:key="review.path"
			:title="review.title"
			:description="review.description"
			:date="review.pubDate"
			:tags="review.tags"
			:site="review.site"
			:badge="review.score == null ? undefined : `${formatScore(review.score)} ${review.verdict}`"
			@click="selected = review"
		/>
	</div>
	<ReviewDialog :review="selected" @close="selected = null" />
</template>
