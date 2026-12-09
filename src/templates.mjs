// HTML for every page of the site.

const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

const fmtDate = (iso, opts = { day: "numeric", month: "long", year: "numeric" }) =>
  new Date(iso).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" })

export function createTemplates(config) {
  const base = config.basePath
  const url = (p = "") => `${base}/${p}`
  const asset = (p) => url(`assets/${p}`)
  const postUrl = (post) => url(`${encodeURIComponent(post.slug)}/`)
  const absolute = (p) => (config.siteUrl ? config.siteUrl.replace(/\/$/, "") + p : p)
  const year = new Date().getFullYear()
  const since = config.since && config.since < year ? `${config.since}–${year}` : `${year}`

  function layout({ title, description, body, path = "/", image, extraHead = "", type = "website" }) {
    const fullTitle = title ? `${title} · ${config.title}` : config.title
    return `<!doctype html>
<html lang="${esc(config.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || config.description)}">
<meta property="og:title" content="${esc(title || config.title)}">
<meta property="og:description" content="${esc(description || config.description)}">
<meta property="og:type" content="${type}">
${config.siteUrl ? `<meta property="og:url" content="${esc(absolute(path))}">` : ""}
${image && config.siteUrl ? `<meta property="og:image" content="${esc(absolute(image))}">` : ""}
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${asset("favicon.ico")}">
<link rel="alternate" type="application/rss+xml" title="${esc(config.title)}" href="${url("feed.xml")}">
<script>
  (function () {
    var t = localStorage.getItem("theme");
    if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
    if (t === "dark") document.documentElement.classList.add("dark-mode");
  })();
</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,300..700;1,6..72,300..700&display=swap">
${extraHead}
<link rel="stylesheet" href="${asset("style.css")}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap">
    <a class="wordmark" href="${url()}">${esc(config.title)}</a>
    <nav>
      <a href="${url()}">Posts</a>
      ${config.hasAbout ? `<a href="${url("about/")}">About</a>` : ""}
      <a href="${url("feed.xml")}">RSS</a>
      <button class="theme-toggle" type="button" aria-label="Switch between light and dark theme">
        <svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></svg>
        <svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>
      </button>
    </nav>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <span>© ${since} ${esc(config.profile.name)}</span>
    <span class="footer-links">
      ${config.profile.links.map((l) => `<a href="${esc(l.href)}" rel="me noopener">${esc(l.label)}</a>`).join("")}
      <a href="${url("feed.xml")}">RSS</a>
    </span>
  </div>
</footer>
<script src="${asset("site.js")}" defer></script>
</body>
</html>`
  }

  function postMeta(post) {
    const category = post.category?.[0]
    return `<div class="meta">
      ${category ? `<span class="category">${esc(category)}</span>` : ""}
      ${(post.tags ?? []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
    </div>`
  }

  function indexPage(posts) {
    const tags = [...new Set(posts.flatMap((p) => p.tags ?? []))].sort((a, b) =>
      a.replace(/^\W+/u, "").localeCompare(b.replace(/^\W+/u, ""))
    )
    const byYear = new Map()
    for (const p of posts) {
      const y = new Date(p.date).getUTCFullYear()
      if (!byYear.has(y)) byYear.set(y, [])
      byYear.get(y).push(p)
    }

    const body = `
<section class="intro wrap">
  <img class="avatar" src="${asset(config.profile.image)}" alt="" width="72" height="72">
  <div>
    <h1>${esc(config.profile.name)}</h1>
    <p class="role">${esc(config.profile.role)}</p>
    ${config.profile.bio ? `<p class="bio">${esc(config.profile.bio)}</p>` : ""}
  </div>
</section>

<section class="wrap finder" aria-label="Find a post">
  <input id="search" type="search" placeholder="Search ${posts.length} posts" autocomplete="off" aria-label="Search posts">
  <div class="chips" role="group" aria-label="Filter by tag">
    <button type="button" class="chip" data-tag="" aria-pressed="true">All</button>
    ${tags.map((t) => `<button type="button" class="chip" data-tag="${esc(t)}" aria-pressed="false">${esc(t)}</button>`).join("\n    ")}
  </div>
</section>

<section class="wrap posts">
${[...byYear]
  .map(
    ([y, list]) => `  <div class="year-group">
    <h2 class="year">${y}</h2>
    <ol class="post-list">
${list
  .map(
    (p) => `      <li class="post-item" data-tags="${esc(JSON.stringify(p.tags ?? []))}" data-text="${esc(
      [p.title, p.summary, ...(p.tags ?? []), ...(p.category ?? [])].join(" ").toLowerCase()
    )}">
        <a href="${postUrl(p)}">
          <time datetime="${p.date}">${fmtDate(p.date, { day: "numeric", month: "short" })}</time>
          <div class="post-text">
            <h3>${esc(p.title)}</h3>
            ${p.summary ? `<p class="summary">${esc(p.summary)}</p>` : ""}
            ${postMeta(p)}
          </div>
          ${p.thumbnail ? `<img class="thumb" src="${esc(p.thumbnail)}" alt="" loading="lazy">` : ""}
        </a>
      </li>`
  )
  .join("\n")}
    </ol>
  </div>`
  )
  .join("\n")}
  <p class="empty" hidden>No posts match.</p>
</section>`

    return layout({ body, path: url() })
  }

  function postPage(post, html, { prev, next, readingMinutes, hasMath }) {
    const isPost = post.type?.[0] === "Post" && post.slug !== "about"
    const g = config.giscus
    const comments =
      isPost && g.repo && g.repoId && g.categoryId
        ? `<section class="comments" aria-label="Comments">
  <h2>Comments</h2>
  <div id="giscus" data-repo="${esc(g.repo)}" data-repo-id="${esc(g.repoId)}" data-category="${esc(
            g.category
          )}" data-category-id="${esc(g.categoryId)}" data-term="${esc(post.slug)}"></div>
</section>`
        : ""

    const body = `
<article class="wrap post">
  <header class="post-header">
    ${isPost ? `<a class="back" href="${url()}">← All posts</a>` : ""}
    ${isPost && post.category?.[0] ? `<p class="kicker">${esc(post.category[0])}</p>` : ""}
    <h1>${esc(post.title)}</h1>
    ${post.summary && isPost ? `<p class="dek">${esc(post.summary)}</p>` : ""}
    ${
      isPost
        ? `<p class="byline"><time datetime="${post.date}">${fmtDate(post.date)}</time><span>${readingMinutes} min read</span></p>
    ${post.tags?.length ? `<div class="meta">${post.tags.map((t) => `<a class="tag" href="${url()}?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</div>` : ""}`
        : ""
    }
  </header>
  ${post.thumbnail && isPost ? `<img class="cover" src="${esc(post.thumbnail)}" alt="">` : ""}
  <div class="post-body">
${html}
  </div>
  ${
    isPost && (prev || next)
      ? `<nav class="pager" aria-label="More posts">
    ${next ? `<a class="newer" href="${postUrl(next)}"><span>Newer</span>${esc(next.title)}</a>` : "<span></span>"}
    ${prev ? `<a class="older" href="${postUrl(prev)}"><span>Older</span>${esc(prev.title)}</a>` : ""}
  </nav>`
      : ""
  }
  ${comments}
</article>`

    const extraHead = [
      `<link rel="stylesheet" href="${asset("notion.css")}">`,
      hasMath ? `<link rel="stylesheet" href="${asset("katex/katex.min.css")}">` : "",
    ].join("\n")

    return layout({
      title: post.title,
      description: post.summary,
      body,
      path: postUrl(post),
      image: post.thumbnail,
      extraHead,
      type: isPost ? "article" : "website",
    })
  }

  function notFoundPage() {
    return layout({
      title: "Not found",
      body: `<section class="wrap not-found">
  <p class="kicker">404</p>
  <h1>Nothing here.</h1>
  <p>The page may have moved. <a href="${url()}">Back to all posts</a>.</p>
</section>`,
    })
  }

  function feed(posts) {
    const site = absolute(url())
    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(config.title)}</title>
  <link>${esc(site)}</link>
  <description>${esc(config.description)}</description>
  <language>${esc(config.lang)}</language>
  <atom:link href="${esc(absolute(url("feed.xml")))}" rel="self" type="application/rss+xml"/>
${posts
  .map(
    (p) => `  <item>
    <title>${esc(p.title)}</title>
    <link>${esc(absolute(postUrl(p)))}</link>
    <guid isPermaLink="false">${p.id}</guid>
    <pubDate>${new Date(p.date).toUTCString()}</pubDate>
    ${p.summary ? `<description>${esc(p.summary)}</description>` : ""}
    ${(p.tags ?? []).map((t) => `<category>${esc(t)}</category>`).join("")}
  </item>`
  )
  .join("\n")}
</channel>
</rss>
`
  }

  function sitemap(pages) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${esc(absolute(url()))}</loc></url>
${pages.map((p) => `  <url><loc>${esc(absolute(postUrl(p)))}</loc><lastmod>${p.date}</lastmod></url>`).join("\n")}
</urlset>
`
  }

  return { indexPage, postPage, notFoundPage, feed, sitemap, postUrl, url }
}
