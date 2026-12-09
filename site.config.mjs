// Everything you are likely to want to change lives in this file.

export default {
  // Public Notion database that holds the posts (Share → Publish must be on).
  notionPageId: process.env.NOTION_PAGE_ID || "8667b2af4fc04226a7eb48e45841ab0c",

  title: "Dia-blog",
  description: "Welcome!",
  lang: "en",
  since: 2023,

  // Full address of the published site, without a trailing slash.
  // Used for the RSS feed and share previews. The GitHub workflow fills it in.
  siteUrl: process.env.SITE_URL || "",

  // Path the site lives under. For https://<user>.github.io/<repo>/ this is "/<repo>".
  // Leave empty for a custom domain or a <user>.github.io repository.
  // The GitHub workflow fills it in automatically.
  basePath: (process.env.BASE_PATH || "").replace(/\/$/, ""),

  profile: {
    name: "Pr. Čk.",
    role: "narrowly known in wide circles",
    bio: "notes",
    image: "profile_pic.jpg", // file in static/
    links: [{ label: "Instagram", href: "https://www.instagram.com/senyakk0/" }],
  },

  // Comments via Giscus (stored as GitHub Discussions).
  // Fill these in from https://giscus.app after enabling Discussions on the repo.
  // While `repo` is empty, no comment box is shown.
  giscus: {
    repo: "", // e.g. "senyakk/blog-pages"
    repoId: "",
    category: "Announcements",
    categoryId: "",
  },
}
