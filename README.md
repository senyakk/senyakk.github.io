# Dia-blog on GitHub Pages

A static version of the blog. Posts are still written in Notion; this project
reads the public Notion database, turns every post into plain HTML and
publishes it on GitHub Pages. No server, no Vercel.

## Look at it locally

```
npm install
npm run dev        # builds into dist/ and serves it at http://localhost:4321
```

`npm run build` only builds, `npm run preview` only serves.

## Publish on GitHub Pages

1. Create a new **public** GitHub repository (for example `blog-pages`) and push
   this folder to its `main` branch.
2. In the repository, go to **Settings → Pages** and set **Source** to
   **GitHub Actions**.
3. Push again, or open **Actions → Build and publish → Run workflow**.

The site appears at `https://<your-username>.github.io/<repo-name>/`.
It rebuilds by itself every hour, so a new post published in Notion shows up
within an hour. To publish right away, use **Run workflow**.

## Comments (Giscus)

Comments are stored as GitHub Discussions in the repository. Readers sign in
with GitHub to comment.

1. In the repository, **Settings → General → Features**: turn on **Discussions**.
2. Install the Giscus app: https://github.com/apps/giscus (give it access to
   this repository only).
3. Open https://giscus.app, enter the repository name, choose the
   **Announcements** category, and copy `data-repo-id` and `data-category-id`
   from the generated snippet.
4. Fill in the `giscus` section of `site.config.mjs` and push.

Until those fields are filled in, posts show no comment box.

## What to edit

- `site.config.mjs`: title, profile, links, Notion database ID, comments.
- `static/style.css`: colours and typography.
- `static/profile_pic.jpg`, `static/favicon.ico`: images.
- `src/templates.mjs`: page layout.

## Notion rules (same as the Vercel blog)

A post is published when it has a title and a slug, its date is not in the
future, **Type** is `Post`, and **Status** is `Public` (listed on the front page)
or `PublicOnDetail` (reachable by its link only, like `/about/`).

Images and audio from Notion are downloaded during the build, so they keep
working after Notion's temporary file links expire.
