<script setup lang="ts">
const model = defineModel<string>({ required: true })

defineProps<{
	label: string
	options: { id: string; name: string }[]
}>()
</script>

<template>
	<div class="filters" role="group" :aria-label="label">
		<button type="button" :aria-pressed="model === 'all'" @click="model = 'all'">全部</button>
		<button
			v-for="option in options"
			:key="option.id"
			type="button"
			:aria-pressed="model === option.id"
			@click="model = option.id"
		>
			{{ option.name }}
		</button>
	</div>
</template>
