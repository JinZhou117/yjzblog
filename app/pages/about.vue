<script setup lang="ts">
import { site } from '~/site'

useSeoMeta({
	title: '关于',
	description: `${site.author} 的软件笔记：软件测评、博客和随记。`,
})
</script>

<template>
	<article class="sheet">
		<div class="prose">
			<p>这是 {{ site.author }} 的个人站点。测评写用过的软件，博客写完整的文章，随记留给短的话。</p>
			<p>
				软件测评要自己用过，并给出 0 到 10 的分数和一句结论：推荐、可以试试、不推荐。还在用的工具清单放在
				<NuxtLink to="/recommendations">推荐</NuxtLink>。
			</p>
			<p>
				正文都放在仓库的 <code>content</code> 里。怎么新加一篇，写在
				<NuxtLink to="/articles/add-a-post">《新增一篇》</NuxtLink>。
			</p>
			<p>站点名和正式域名在 <code>app/site.ts</code>。换掉 <code>url</code> 后再部署，分享出去的链接才会指向你自己的地址。</p>
		</div>
	</article>
</template>
