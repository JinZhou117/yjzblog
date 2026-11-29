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
		head: {
			htmlAttrs: { lang: 'zh-CN' },
			title: '软件笔记',
			titleTemplate: '%s · 软件笔记',
			meta: [
				{ name: 'description', content: '软件测评、博客，和一些随便写写。' },
				{ name: 'theme-color', content: '#6f86e8' },
			],
			script: [
				{
					innerHTML:
						"try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}",
				},
			],
		},
	},
	nitro: {
		prerender: {
			crawlLinks: true,
			ignore: ['/editor'],
		},
	},
})
