// Tiny local server for looking at dist/ before publishing.
// Run with: npm run preview   →   http://localhost:4321

import http from "node:http"
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist")
const port = Number(process.env.PORT) || 4321
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".xml": "application/xml",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
}

http
  .createServer(async (req, res) => {
    let rel = decodeURIComponent(new URL(req.url, "http://x").pathname)
    if (rel.endsWith("/")) rel += "index.html"
    let file = path.join(dist, path.normalize(rel))
    if (!file.startsWith(dist)) return res.writeHead(403).end()
    try {
      const stat = await fs.stat(file)
      if (stat.isDirectory()) {
        res.writeHead(301, { Location: req.url + "/" })
        return res.end()
      }
    } catch {
      res.writeHead(404, { "Content-Type": types[".html"] })
      return res.end(await fs.readFile(path.join(dist, "404.html")).catch(() => "Not found"))
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream" })
    res.end(await fs.readFile(file))
  })
  .listen(port, () => console.log(`Preview: http://localhost:${port}`))
