export const site = {
	name: '软件笔记',
	title: 'Drew Jolian 的软件笔记',
	description: '软件测评、博客，和一些随便写写。',
	author: 'Drew Jolian',
	url: 'https://example.pages.dev',
	locale: 'zh-CN',
} as const

export const nav = [
	{ to: '/reviews', label: '测评', index: '01' },
	{ to: '/articles', label: '博客', index: '02' },
	{ to: '/notes', label: '随记', index: '03' },
	{ to: '/recommendations', label: '推荐', index: '04' },
	{ to: '/about', label: '关于', index: '05' },
] as const
