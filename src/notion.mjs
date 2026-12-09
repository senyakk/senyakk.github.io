// Loads posts from the public Notion database.
// Same rules as the Vercel blog: a post needs a title and a slug, a date no later
// than today, Status "Public" (listed) or "PublicOnDetail" (reachable by link only),
// and Type "Post" or "Page".

import { NotionAPI } from "notion-client"
import {
  defaultMapImageUrl,
  getBlockValue,
  getDateValue,
  getTextContent,
  idToUuid,
} from "notion-utils"

const api = new NotionAPI()

export async function getPage(id) {
  return api.getPage(id)
}

export async function getPosts(databaseId) {
  const recordMap = await api.getPage(databaseId)
  const rootId = idToUuid(databaseId)
  const root = getBlockValue(recordMap.block[rootId]?.value)
  if (root?.type !== "collection_view_page" && root?.type !== "collection_view") {
    throw new Error(
      `Notion page ${databaseId} is not a database (type: ${root?.type}). ` +
        "Use the ID of the full-page database that holds the posts."
    )
  }

  const collection = getBlockValue(Object.values(recordMap.collection)[0]?.value)
  const schema = collection?.schema ?? {}

  const ids = new Set()
  for (const views of Object.values(recordMap.collection_query)) {
    for (const view of Object.values(views)) {
      view?.collection_group_results?.blockIds?.forEach((id) => ids.add(id))
      view?.blockIds?.forEach((id) => ids.add(id))
    }
  }

  const posts = []
  for (const id of ids) {
    const block = getBlockValue(recordMap.block[id]?.value)
    if (!block) continue
    const post = readProperties(block, schema)
    post.id = id
    post.createdTime = new Date(block.created_time).toISOString()
    post.date = post.date?.start_date || post.createdTime.slice(0, 10)
    posts.push(post)
  }

  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(0, 0, 0, 0)

  return posts
    .filter((p) => p.title && p.slug && new Date(p.date) <= tomorrow)
    .filter((p) => ["Public", "PublicOnDetail"].includes(p.status?.[0]))
    .filter((p) => ["Post", "Page"].includes(p.type?.[0]))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
}

function readProperties(block, schema) {
  const out = {}
  for (const [key, value] of Object.entries(block.properties ?? {})) {
    const field = schema[key]
    if (!field) continue
    switch (field.type) {
      case "date": {
        const date = getDateValue(value)
        if (date) out[field.name] = { start_date: date.start_date }
        break
      }
      case "select":
      case "multi_select": {
        const text = getTextContent(value)
        if (text) out[field.name] = text.split(",").map((s) => s.trim()).filter(Boolean)
        break
      }
      case "file": {
        const url = value?.[0]?.[1]?.[0]?.[1]
        if (url) out[field.name] = defaultMapImageUrl(url, block)
        break
      }
      case "person":
        break
      default:
        out[field.name] = getTextContent(value)
    }
  }
  return out
}
