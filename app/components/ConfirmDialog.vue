<script setup lang="ts">
const { pending, answer } = useConfirm()

function onKey(event: KeyboardEvent) {
	if (event.key === 'Escape' && pending.value) {
		event.preventDefault()
		answer(false)
	}
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
	<div v-if="pending" class="confirm-dialog" @click.self="answer(false)">
		<article role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message">
			<h2 id="confirm-title">确认删除</h2>
			<p id="confirm-message">{{ pending.message }}</p>
			<div class="confirm-actions">
				<button type="button" @click="answer(false)">取消</button>
				<button type="button" class="danger" @click="answer(true)">删除</button>
			</div>
		</article>
	</div>
</template>
