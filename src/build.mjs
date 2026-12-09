// Builds the whole site into dist/.
// Run with: npm run build   (then `npm run preview` to look at it)

import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import config from "../site.config.mjs"
import { getPage, getPosts } from "./notion.mjs"
import { downloadTo, localizeFiles, renderNotion } from "./render.mjs"
import { createTemplates } from "./templates.mjs"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const dist = path.join(root, "dist")
const mediaDir = path.join(dist, "media")
const started = Date.now()

// Hide React's "empty component" notices from the renderer; real errors still show.
const consoleError = console.error
console.error = (msg, ...rest) => {
  if (typeof msg === "string" && msg.includes("using empty component")) return
  consoleError(msg, ...rest)
}
const consoleWarn = console.warn
console.warn = (msg, ...rest) => {
  if (typeof msg === "string" && msg.includes("using empty component")) return
  consoleWarn(msg, ...rest)
}

async function main() {
  await fs.rm(dist, { recursive: true, force: true })
  await fs.mkdir(path.join(dist, "assets"), { recursive: true })
  await copyAssets()

  console.log("Loading posts from Notion…")
  const all = await getPosts(config.notionPageId)
  if (all.length === 0) throw new Error("No public posts found in the Notion database.")

  const listed = all.filter((p) => p.status[0] === "Public" && p.type[0] === "Post")
  config.hasAbout = all.some((p) => p.slug === "about")
  const t = createTemplates(config)
  const mediaUrl = `${config.basePath}/media`

  const byId = new Map(all.map((p) => [p.id.replace(/-/g, ""), p]))
  const mapPageUrl = (id = "") => {
    const post = byId.get(id.replace(/-/g, ""))
    return post ? t.postUrl(post) : `https://www.notion.so/${id.replace(/-/g, "")}`
  }

  // Cover images first, so the index can use the local copies.
  for (const post of all) {
    if (!post.thumbnail) continue
    try {
      const name = await downloadTo(post.thumbnail, mediaDir, `cover-${post.id.replace(/-/g, "")}`)
      post.thumbnail = `${mediaUrl}/${name}`
    } catch (err) {
      console.warn(`  ! cover for "${post.slug}" not downloaded (${err.message}); linking to Notion`)
    }
  }

  await runLimited(all, 3, async (post) => {
    const recordMap = await withRetry(() => getPage(post.id), `load "${post.slug}"`)
    const localFiles = await localizeFiles(recordMap, { outDir: mediaDir, urlPrefix: mediaUrl })
    const files = localFiles.size
    const html = renderNotion(recordMap, { mapPageUrl, localFiles })

    const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length
    const i = listed.indexOf(post)
    const page = t.postPage(post, html, {
      prev: i >= 0 ? listed[i + 1] : undefined,
      next: i > 0 ? listed[i - 1] : undefined,
      readingMinutes: Math.max(1, Math.round(words / 230)),
      hasMath: html.includes("katex"),
    })
    await write(path.join(post.slug, "index.html"), page)
    console.log(`  ✓ ${post.slug}${files ? ` (${files} file${files > 1 ? "s" : ""})` : ""}`)
  })

  await write("index.html", t.indexPage(listed))
  await write("404.html", t.notFoundPage())
  await write("feed.xml", t.feed(listed))
  if (config.siteUrl) await write("sitemap.xml", t.sitemap(listed))
  await write(".nojekyll", "")

  const secs = ((Date.now() - started) / 1000).toFixed(1)
  console.log(`Done: ${listed.length} posts listed, ${all.length} pages written to dist/ in ${secs}s`)
}

async function copyAssets() {
  const assets = path.join(dist, "assets")
  await fs.cp(path.join(root, "static"), assets, { recursive: true })
  await fs.copyFile(
    path.join(root, "node_modules/react-notion-x/src/styles.css"),
    path.join(assets, "notion.css")
  )
  const katex = path.join(root, "node_modules/katex/dist")
  await fs.mkdir(path.join(assets, "katex"), { recursive: true })
  await fs.copyFile(path.join(katex, "katex.min.css"), path.join(assets, "katex/katex.min.css"))
  await fs.cp(path.join(katex, "fonts"), path.join(assets, "katex/fonts"), { recursive: true })
}

async function write(rel, content) {
  const file = path.join(dist, rel)
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, content)
}

async function withRetry(fn, label, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      return await fn()
    } catch (err) {
      if (i >= tries) throw new Error(`Could not ${label}: ${err.message}`)
      await new Promise((r) => setTimeout(r, 1500 * i))
    }
  }
}

async function runLimited(items, limit, fn) {
  const queue = [...items]
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (queue.length) await fn(queue.shift())
    })
  )
}

main().catch((err) => {
  console.error(`\nBuild failed: ${err.message}`)
  process.exit(1)
})
