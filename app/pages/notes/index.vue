<script setup lang="ts">
const { data } = await useAsyncData('notes', () =>
	queryCollection('notes').order('pubDate', 'DESC').all(),
)
const notes = computed(() => (data.value ?? []).filter(isPublic))

useSeoMeta({
	title: '随记',
	description: '短的、不必成篇的话。',
})
</script>

<template>
	<p v-if="notes.length === 0" class="empty">还没有随记。在 content/notes 新建一个 .md 文件。</p>
	<div v-else class="post-list">
		<PostCard
			v-for="note in notes"
			:key="note.path"
			:to="note.path"
			:title="note.title"
			:description="note.description"
			:date="note.pubDate"
			:tags="note.tags"
		/>
	</div>
</template>
