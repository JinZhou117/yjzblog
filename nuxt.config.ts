// Cloudflare Pages: build `npm run generate`, output `.output/public`.
export default defineNuxtConfig({
	modules: ['@nuxt/content'],
	css: ['~/assets/main.css'],
	devtools: { enabled: false },
	telemetry: false,
	compatibilityDate: '2026-11-28',
	content: {
		experimental: {
			sqliteConnector: 'native',
		},
	},
	app: {
		buildAssetsDir: '/nuxt/',
		head: {
			htmlAttrs: { lang: 'zh-CN' },
			title: '软件笔记',
			titleTemplate: '%s · 软件笔记',
			meta: [
				{ name: 'description', content: '软件集、博客，和一些随便写写。' },
				{ name: 'theme-color', content: '#80b155' },
			],
			script: [
				{
					innerHTML:
						"try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}",
				},
			],
		},
	},
	experimental: {
		payloadExtraction: false,
	},
	nitro: {
		prerender: {
			crawlLinks: true,
			ignore: ['/editor'],
		},
	},
	hooks: {
		async 'prerender:routes'(ctx) {
			const { readdir, readFile } = await import('node:fs/promises')
			const { join } = await import('node:path')
			for (const dir of ['reviews', 'articles', 'notes', 'recommendations']) {
				const folder = join(process.cwd(), 'content', dir)
				let names: string[] = []
				try {
					names = await readdir(folder)
				} catch {
					continue
				}
				for (const name of names) {
					if (!name.endsWith('.md')) continue
					const text = await readFile(join(folder, name), 'utf8')
					const end = text.startsWith('---') ? text.indexOf('\n---', 3) : -1
					const front = end > 0 ? text.slice(0, end) : ''
					if (/^draft:\s*true\s*$/m.test(front)) continue
					ctx.routes.add(`/${dir}/${name.slice(0, -3)}`)
				}
			}
		},
		async close() {
			const { cp, readdir, readFile, writeFile, stat } = await import('node:fs/promises')
			const { join } = await import('node:path')
			const root = join(process.cwd(), '.output', 'public')
			const from = join(root, '__nuxt_content')
			try {
				await stat(from)
			} catch {
				return
			}
			await cp(from, join(root, 'nuxt-content'), { recursive: true })
			const assets = join(root, 'nuxt')
			for (const name of await readdir(assets)) {
				if (!name.endsWith('.js')) continue
				const file = join(assets, name)
				const text = await readFile(file, 'utf8')
				if (!text.includes('__nuxt_content')) continue
				await writeFile(file, text.replaceAll('__nuxt_content', 'nuxt-content'))
			}
		},
	},
})
