<script setup lang="ts">
defineProps<{
	error: { statusCode?: number; statusMessage?: string }
}>()
</script>

<template>
	<NuxtLayout>
		<article class="sheet">
			<p class="tags">{{ error.statusCode || 500 }}</p>
			<h1>这页不存在</h1>
			<p class="lede">地址可能写错了，或者这篇还是草稿。</p>
			<p><NuxtLink class="back" to="/">回首页</NuxtLink></p>
		</article>
	</NuxtLayout>
</template>
