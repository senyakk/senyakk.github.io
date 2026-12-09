// Theme switch, post search and tag filters, and the comment box.

;(function () {
  var root = document.documentElement

  // ---------- Theme ----------

  function giscusTheme(t) {
    return t === "dark" ? "transparent_dark" : "light"
  }

  function setTheme(t) {
    root.dataset.theme = t
    root.classList.toggle("dark-mode", t === "dark")
    localStorage.setItem("theme", t)
    var frame = document.querySelector("iframe.giscus-frame")
    if (frame) {
      frame.contentWindow.postMessage(
        { giscus: { setConfig: { theme: giscusTheme(t) } } },
        "https://giscus.app"
      )
    }
  }

  var toggle = document.querySelector(".theme-toggle")
  if (toggle) {
    toggle.addEventListener("click", function () {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark")
    })
  }

  // ---------- Search & tag filter (index page) ----------

  var search = document.getElementById("search")
  var chips = document.querySelectorAll(".chip")
  var items = document.querySelectorAll(".post-item")

  if (search && items.length) {
    var activeTag = new URLSearchParams(location.search).get("tag") || ""

    function apply() {
      var q = search.value.trim().toLowerCase()
      var shown = 0
      items.forEach(function (li) {
        var tags = JSON.parse(li.dataset.tags || "[]")
        var ok =
          (!activeTag || tags.indexOf(activeTag) !== -1) &&
          (!q || li.dataset.text.indexOf(q) !== -1)
        li.hidden = !ok
        if (ok) shown++
      })
      document.querySelectorAll(".year-group").forEach(function (g) {
        g.hidden = !g.querySelector(".post-item:not([hidden])")
      })
      document.querySelector(".empty").hidden = shown > 0
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(c.dataset.tag === activeTag))
      })
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        activeTag = chip.dataset.tag === activeTag ? "" : chip.dataset.tag
        var url = new URL(location.href)
        if (activeTag) url.searchParams.set("tag", activeTag)
        else url.searchParams.delete("tag")
        history.replaceState(null, "", url)
        apply()
      })
    })
    search.addEventListener("input", apply)
    apply()
  }

  // ---------- Comments (Giscus) ----------

  var box = document.getElementById("giscus")
  if (box) {
    var s = document.createElement("script")
    s.src = "https://giscus.app/client.js"
    s.async = true
    s.crossOrigin = "anonymous"
    var attrs = {
      "data-repo": box.dataset.repo,
      "data-repo-id": box.dataset.repoId,
      "data-category": box.dataset.category,
      "data-category-id": box.dataset.categoryId,
      "data-mapping": "specific",
      "data-term": box.dataset.term,
      "data-strict": "1",
      "data-reactions-enabled": "1",
      "data-emit-metadata": "0",
      "data-input-position": "top",
      "data-theme": giscusTheme(root.dataset.theme),
      "data-lang": "en",
      "data-loading": "lazy",
    }
    for (var k in attrs) s.setAttribute(k, attrs[k])
    box.appendChild(s)
  }
})()
