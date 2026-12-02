# 软件笔记

Drew Jolian 的个人站点。当前版本 **0.0.2**。

软件集收软件和站点，博客写完整的文章，随记留给短的话。界面用 Vue 3，站点框架是 Nuxt 4，文章用 Markdown。公开站在 https://jinzhou117.github.io/yjzblogPages/ 。

## 环境

需要 Node.js 22.5 或更新的版本。构建时 Nuxt Content 会用 Node 自带的 SQLite 读取 Markdown，这个库只在本机生成，文件是 `.data/content/contents.sqlite`，不提交，也不随网站发布。

## 本地

```bash
npm install
npm run dev
```

浏览器打开 http://localhost:3000/ 。

开发服务开着时，顶栏会出现「编辑」，也可以直接打开 http://localhost:3000/editor 。编辑页里可以切换软件集、博客和随记，保存后分别写回 `content/reviews`、`content/articles` 和 `content/notes`。这个编辑页只在本机开发时存在，生成静态站时不会带上。

## 内容放哪里

| 栏目 | 目录 | 网址 |
| --- | --- | --- |
| 软件集 | `content/reviews` | `/reviews/文件名` |
| 博客 | `content/articles` | `/articles/文件名` |
| 随记 | `content/notes` | `/notes/文件名` |
| 推荐 | `content/recommendations` | `/recommendations/文件名` |

顶栏只有软件集、博客和随记。推荐页还在，不放进顶栏。软件集点卡片会在当前页弹出内容，也可以直接打开 `/reviews/文件名`。

文件名用英文短横线，例如 `how-i-take-notes.md`。软件集的分数和结论可以留空。

软件集分类的名字和顺序在 `app/data/review-categories.json`。站点名、简介和公开地址在 `app/site.ts`。

`draft: true` 的稿子只在 `npm run dev` 里出现。执行 `npm run generate` 时会跳过。

## 生成静态站

```bash
npm run generate
```

输出目录是 `.output/public`。

Cloudflare Pages：

- 构建命令：`npm run generate`
- 输出目录：`.output/public`

GitHub Pages 用单独的公开仓库 [yjzblogPages](https://github.com/JinZhou117/yjzblogPages)，站点地址是 https://jinzhou117.github.io/yjzblogPages/ 。生成时加上仓库名前缀：

```powershell
$env:NUXT_APP_BASE_URL = '/yjzblogPages/'
npm run generate
Remove-Item Env:NUXT_APP_BASE_URL
```

把 `.output/public` 里不以 `.` 或 `_` 开头的文件拷到 `yjzblogPages` 仓库根目录，并放一个空文件 `.nojekyll`。页面脚本里的内容地址 `/nuxt-content/` 要改成 `/yjzblogPages/nuxt-content/`，路径判断从 `a[1]`、`slice(16)` 改成 `a[2]`、`slice(28)`。仓库 Settings → Pages 选 `main` 分支的根目录。

这份带前缀的生成结果只给 GitHub Pages。Cloudflare Pages 用网站根路径，再执行一次不设置 `NUXT_APP_BASE_URL` 的 `npm run generate`。
