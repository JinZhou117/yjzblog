<script setup lang="ts">
import { site } from '~/site'

useSeoMeta({
	title: '关于',
	description: `${site.author} 的软件笔记：软件集、博客和随记。`,
})
</script>

<template>
	<article class="sheet">
		<div class="prose">
			<p>这是 {{ site.author }} 的个人站点。软件集收软件和站点，博客写完整的文章，随记留给短的话。</p>
			<p>软件集可以按分类筛选。点开一张卡片，内容在当前页弹出。分数和结论可以留空。</p>
			<p>正文都放在仓库的 <code>content</code> 里。软件集、博客和随记各有一个目录，文件名用英文短横线。</p>
			<p>
				公开站在
				<a href="https://jinzhou117.github.io/yjzblogPages/">jinzhou117.github.io/yjzblogPages</a>。
				站点名写在 <code>app/site.ts</code>。
			</p>
		</div>
	</article>
</template>
