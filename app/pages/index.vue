<script setup lang="ts">
import { site } from '~/site'

const { data: reviews } = await useAsyncData('home-reviews', () =>
	queryCollection('reviews').order('pubDate', 'DESC').all(),
)
const { data: articles } = await useAsyncData('home-articles', () =>
	queryCollection('articles').order('pubDate', 'DESC').all(),
)
const { data: notes } = await useAsyncData('home-notes', () =>
	queryCollection('notes').order('pubDate', 'DESC').all(),
)

const latestReviews = computed(() => (reviews.value ?? []).filter(isPublic).slice(0, 3))
const latestArticles = computed(() => (articles.value ?? []).filter(isPublic).slice(0, 3))
const latestNotes = computed(() => (notes.value ?? []).filter(isPublic).slice(0, 3))

useSeoMeta({
	title: site.title,
	titleTemplate: '%s',
	description: site.description,
})
</script>

<template>
	<section class="section" aria-labelledby="latest-reviews">
		<div class="section-head">
			<h2 id="latest-reviews">测评</h2>
			<NuxtLink to="/reviews">全部</NuxtLink>
		</div>
		<p v-if="latestReviews.length === 0" class="empty">还没有测评。在 content/reviews 加一篇 Markdown。</p>
		<div v-else class="post-list">
			<PostCard
				v-for="review in latestReviews"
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
	</section>

	<section class="section" aria-labelledby="latest-articles">
		<div class="section-head">
			<h2 id="latest-articles">博客</h2>
			<NuxtLink to="/articles">全部</NuxtLink>
		</div>
		<p v-if="latestArticles.length === 0" class="empty">还没有博客。在 content/articles 加一篇 Markdown。</p>
		<div v-else class="post-list">
			<PostCard
				v-for="article in latestArticles"
				:key="article.path"
				:to="article.path"
				:title="article.title"
				:description="article.description"
				:date="article.pubDate"
				:tags="article.tags"
			/>
		</div>
	</section>

	<section class="section" aria-labelledby="latest-notes">
		<div class="section-head">
			<h2 id="latest-notes">随记</h2>
			<NuxtLink to="/notes">全部</NuxtLink>
		</div>
		<p v-if="latestNotes.length === 0" class="empty">还没有随记。在 content/notes 加一篇 Markdown。</p>
		<div v-else class="post-list">
			<PostCard
				v-for="note in latestNotes"
				:key="note.path"
				:to="note.path"
				:title="note.title"
				:description="note.description"
				:date="note.pubDate"
				:tags="note.tags"
			/>
		</div>
	</section>
</template>
