<script setup lang="ts">
const { data } = await useAsyncData('recommendations', () =>
	queryCollection('recommendations').order('updatedDate', 'DESC').all(),
)

const items = computed(() => (data.value ?? []).filter(isPublic))
const options = computed(() =>
	sortCategories([...new Set(items.value.map((item) => item.category))]).map((name) => ({ id: name, name })),
)
const active = ref('all')
const visible = computed(() =>
	items.value.filter((item) => active.value === 'all' || item.category === active.value),
)

useSeoMeta({
	title: '推荐',
	description: '还在用的软件清单。工具换了就改原来那一条。',
})
</script>

<template>
	<FilterBar v-model="active" label="按分类筛选" :options="options" />
	<p v-if="items.length === 0" class="empty">清单还是空的。在 content/recommendations 新建一个 .md 文件。</p>
	<p v-else-if="visible.length === 0" class="empty">这个分类下还没有条目。</p>
	<div v-else class="post-list">
		<PostCard
			v-for="item in visible"
			:key="item.path"
			:to="item.path"
			:title="item.title"
			:description="item.description"
			:date="item.updatedDate"
			:badge="`${item.category} · ${item.price}`"
		/>
	</div>
</template>
