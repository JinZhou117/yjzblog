type PendingConfirm = {
	message: string
	resolve: (ok: boolean) => void
}

const pending = ref<PendingConfirm | null>(null)

export function useConfirm() {
	function ask(message: string) {
		if (pending.value) pending.value.resolve(false)
		return new Promise<boolean>((resolve) => {
			pending.value = { message, resolve }
		})
	}

	function answer(ok: boolean) {
		const current = pending.value
		pending.value = null
		current?.resolve(ok)
	}

	return { pending, ask, answer }
}
