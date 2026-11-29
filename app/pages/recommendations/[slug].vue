<script setup lang="ts">
const route = useRoute()
const slug = computed(() => String(route.params.slug))

const { data: page } = await useAsyncData(() => `rec-${slug.value}`, () =>
	queryCollection('recommendations').path(`/recommendations/${slug.value}`).first(),
)

if (!page.value || !isPublic(page.value)) {
	throw createError({ statusCode: 404, statusMessage: '找不到这条推荐', fatal: true })
}

useSeoMeta({
	title: page.value.title,
	description: page.value.description,
})
</script>

<template>
	<article v-if="page" class="sheet">
		<NuxtLink class="back" to="/recommendations">全部推荐</NuxtLink>
		<h1>{{ page.title }}</h1>
		<p class="lede">{{ page.description }}</p>
		<dl class="facts">
			<div>
				<dt>分类</dt>
				<dd>{{ page.category }}</dd>
			</div>
			<div>
				<dt>价格</dt>
				<dd>{{ page.price }}</dd>
			</div>
			<div v-if="page.platforms?.length">
				<dt>平台</dt>
				<dd>{{ page.platforms.join('、') }}</dd>
			</div>
			<div>
				<dt>更新</dt>
				<dd><time :datetime="page.updatedDate">{{ formatDate(page.updatedDate) }}</time></dd>
			</div>
			<div>
				<dt>官网</dt>
				<dd><a :href="page.url">{{ page.url.replace(/^https?:\/\//, '') }}</a></dd>
			</div>
		</dl>
		<div class="prose">
			<ContentRenderer :value="page" />
		</div>
	</article>
</template>
