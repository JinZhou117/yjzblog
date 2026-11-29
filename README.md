# 软件笔记

Drew Jolian 的个人站点。当前版本 **0.0.1**。

测评写用过的软件，博客写完整的文章，随记留给短的话，推荐收还在用的工具。界面用 Vue 3，站点框架是 Nuxt 4，文章用 Markdown。

## 环境

需要 Node.js 22.5 或更新的版本。构建时 Nuxt Content 会用 Node 自带的 SQLite 读取 Markdown，这个库只在本机生成，文件是 `.data/content/contents.sqlite`，不提交，也不随网站发布。

## 本地

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:3000/ 。

开发服务开着时，顶栏会出现「编辑」，也可以直接打开 http://localhost:3000/editor 。编辑页里可以切换测评、博客和随记，保存后分别写回 `content/reviews`、`content/articles` 和 `content/notes`。这个编辑页只在本机开发时存在，生成静态站时不会带上。

## 内容放哪里

| 栏目 | 目录 | 网址 |
| --- | --- | --- |
| 测评 | `content/reviews` | `/reviews/文件名` |
| 博客 | `content/articles` | `/articles/文件名` |
| 随记 | `content/notes` | `/notes/文件名` |
| 推荐 | `content/recommendations` | `/recommendations/文件名` |

文件名用英文短横线，例如 `how-i-take-notes.md`。字段怎么填，写在站内文章《新增一篇》。

测评分类的名字和顺序在 `app/data/review-categories.json`。站点名、简介和正式域名在 `app/site.ts`。

`draft: true` 的稿子只在 `npm run dev` 里出现。执行 `npm run generate` 时会跳过。

## 生成静态站

```bash
npm run generate
```

输出目录是 `.output/public`。

Cloudflare Pages：

- 构建命令：`npm run generate`
- 输出目录：`.output/public`

GitHub Pages 也可以发布这个目录。仓库名如果是 `用户名.github.io`，按根路径发布即可。如果是普通项目仓库，站点地址会带仓库名，需要在 `nuxt.config.ts` 里把 `app.baseURL` 设成 `/仓库名/`。

发布前把 `app/site.ts` 的 `url` 改成真实域名。
