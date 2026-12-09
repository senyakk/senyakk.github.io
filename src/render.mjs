// Turns a Notion page into static HTML using react-notion-x, and downloads the
// page's files (images, audio) so the site does not depend on Notion's
// expiring file links.

import fs from "node:fs/promises"
import path from "node:path"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { NotionRenderer } from "react-notion-x"
import katex from "katex"
import { defaultMapImageUrl, getBlockTitle, getBlockValue } from "notion-utils"

const Collection = () => null

// react-notion-x's own Equation only draws in the browser, so a static page
// would get empty boxes. Render the maths to HTML here instead.
function makeEquation(recordMap) {
  return function Equation({ block, math, inline = false }) {
    math = math || getBlockTitle(block, recordMap)
    if (!math) return null
    const html = katex.renderToString(math, {
      displayMode: !inline,
      throwOnError: false,
      strict: false,
    })
    return React.createElement("span", {
      className: `notion-equation ${inline ? "notion-equation-inline" : "notion-equation-block"}`,
      dangerouslySetInnerHTML: { __html: html },
    })
  }
}

const isNotionHosted = (url) =>
  /^(attachment:|\/)/.test(url) ||
  /(notion-static\.com|amazonaws\.com|notion\.so|notion\.com|notionusercontent\.com)/.test(url)

// `localFiles` maps block IDs to downloaded copies (from localizeFiles).
export function renderNotion(recordMap, { mapPageUrl, localFiles = new Map() }) {
  return renderToStaticMarkup(
    React.createElement(NotionRenderer, {
      recordMap,
      fullPage: false,
      darkMode: false,
      components: { Equation: makeEquation(recordMap), Collection },
      mapPageUrl,
      mapImageUrl: (url, block) => {
        if (!url) return url
        if (block && localFiles.has(block.id)) return localFiles.get(block.id)
        if (url.startsWith("data:") || !isNotionHosted(url)) return url
        return defaultMapImageUrl(url, block)
      },
    })
  )
}

// Downloads every signed file in the page (images, audio, …) and points the
// record map at the local copy. Returns a Map of block ID → local URL.
export async function localizeFiles(recordMap, { outDir, urlPrefix }) {
  const signed = recordMap.signed_urls ?? {}
  const local = new Map()
  for (const [key, url] of Object.entries(signed)) {
    // Entries are keyed by block ID and again by original URL; download once
    // per block, then repoint every entry that shared the signed link.
    if (!/^[0-9a-f-]{36}$/.test(key)) continue
    const block = getBlockValue(recordMap.block[key]?.value)
    const name = `${key.replace(/-/g, "")}-${fileName(url, block)}`
    try {
      await download(url, path.join(outDir, name))
      const localUrl = `${urlPrefix}/${encodeURIComponent(name)}`
      for (const [k, v] of Object.entries(signed)) if (v === url) signed[k] = localUrl
      local.set(key, localUrl)
    } catch (err) {
      console.warn(`  ! could not download ${block?.type ?? "file"} ${key}: ${err.message}`)
    }
  }
  return local
}

export async function downloadTo(url, outDir, baseName) {
  const res = await fetchWithRetry(url)
  const ext = extensionFor(res.headers.get("content-type"), url)
  const name = `${baseName}${ext}`
  await fs.mkdir(outDir, { recursive: true })
  await fs.writeFile(path.join(outDir, name), Buffer.from(await res.arrayBuffer()))
  return name
}

async function download(url, file) {
  const res = await fetchWithRetry(url)
  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, Buffer.from(await res.arrayBuffer()))
}

async function fetchWithRetry(url, tries = 3) {
  let lastError
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { redirect: "follow" })
      if (res.ok) return res
      lastError = new Error(`HTTP ${res.status}`)
    } catch (err) {
      lastError = err
    }
    await new Promise((r) => setTimeout(r, 800 * (i + 1)))
  }
  throw lastError
}

function fileName(url, block) {
  let base = "file"
  try {
    base = decodeURIComponent(new URL(url).pathname.split("/").pop() || base)
  } catch {}
  base = base.replace(/[^\w.\-]+/g, "_").slice(-80)
  if (!path.extname(base)) base += block?.type === "audio" ? ".mp3" : ".bin"
  return base
}

function extensionFor(contentType = "", url) {
  const type = contentType.split(";")[0].trim()
  const known = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/avif": ".avif",
    "image/svg+xml": ".svg",
  }
  if (known[type]) return known[type]
  try {
    const ext = path.extname(new URL(url).pathname)
    if (ext && ext.length <= 5) return ext
  } catch {}
  return ".jpg"
}
