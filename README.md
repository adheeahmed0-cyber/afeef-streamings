# AFEEF STREAMINGS — setup & management guide

A premium dark/purple-neon streaming site that costs **$0**: no card, no paid hosting, no subscriptions.
It is a *static website* (plain HTML, CSS, JavaScript). Your whole library lives in one file, `content.json`.

## What's in this folder

| File | What it does |
|---|---|
| `index.html` | The page shell (navigation, logo, search bar) |
| `style.css` | All the design. Change the colours at the top (`--p` is the neon purple) |
| `app.js` | The site logic and the custom video player |
| `content.json` | **Your library.** Every title, thumbnail, description and category |
| `admin.html` | A form that writes `content.json` entries for you (nothing to type by hand) |
| `logo.svg` | The circular logo (also the browser-tab icon) |

## 1 · Publish it for free (GitHub Pages — no card needed)

1. Create a free account at **github.com**.
2. Click **+ → New repository**. Name it `afeef-streamings`, choose **Public**, tick *Add a README*, click **Create**.
3. In the repository click **Add file → Upload files**, drag in **all files from this folder** (except this README if you like), then **Commit changes**.
4. Go to **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**, pick **main** and **/ (root)**, then **Save**.
5. Wait about a minute. Your site is live at `https://YOUR-USERNAME.github.io/afeef-streamings/`.

Other free options (also no card): **Cloudflare Pages** and **Netlify** both let you drag-and-drop this folder or zip.
A custom domain such as `afeefstreamings.com` costs money — the free `github.io` address is fine.

> Opening `index.html` by double-clicking works for the layout, but browsers block reading `content.json` from a local file, and YouTube players refuse to load from `file://`. Use the published site to test. (For local testing: run `python3 -m http.server` inside the folder and open `http://localhost:8000`.)

## 2 · Add new videos

### Easiest: the Library Manager
1. Open `https://YOUR-SITE/admin.html`. It loads your current `content.json` automatically (or choose the file yourself).
2. Fill in the form → **Add to library** (repeat for as many titles as you like).
3. Click **Download content.json**.
4. In GitHub open `content.json` → pencil icon → select all, paste the new content (use **Copy JSON** in the manager) → **Commit changes**. Or use **Add file → Upload files** and upload the new `content.json` to replace the old one.

The site refreshes about a minute later. Only you can change the site, because changes only happen when *you* commit them to GitHub.

### By hand
Open `content.json` and add a block inside `"items"`:

```json
{
  "id": "my-short-film",
  "title": "My Short Film",
  "type": "movie",
  "categories": ["Animation", "Short Film"],
  "year": 2026,
  "duration": "12 min",
  "rating": "All ages",
  "description": "What the film is about.",
  "credit": "© Your Name",
  "thumbnail": "https://link-to-a-16x9-image.jpg",
  "source": { "type": "youtube", "url": "VIDEO_ID_HERE" },
  "featured": false,
  "popular": true,
  "added": "2026-12-21"
}
```

* `id` — unique, lowercase, no spaces. `type` — `movie` or `series`.
* `featured: true` puts it in the big banner. `popular: true` puts it in *Popular Videos*.
* `added` (YYYY-MM-DD) controls *Latest Uploads* and *Recently Added* (the last 30 days).
* Any category you use appears automatically in the menu. Titles in the categories **Anime** or **Animation** appear in the *Anime & Animation* row.
* Mind the commas: every entry is separated by a comma, with none after the last one.

### Series with episodes
Give the item `"type": "series"` and an `"episodes"` list instead of `"source"` (see *Blender Open Movies — Season 1* in `content.json`). Each episode has its own title, description, duration, thumbnail and source. In the manager, choose *Add as an episode of an existing series*.

### `source` types

| `type` | `url` | Use it for |
|---|---|---|
| `youtube` | the 11-character ID (the part after `v=`) | Videos on your own YouTube channel, or official uploads whose owner allows embedding |
| `mp4` | direct `https://…/file.mp4` (or `.webm`) link | Files hosted on a service that gives a direct link (e.g. Internet Archive) |
| `embed` | `https://…` embed page | Players such as `https://archive.org/embed/IDENTIFIER` |

Every link must be a **real, working link to something you're allowed to share.** The site shows a clear "video unavailable" message if a link breaks, and never invents links.

## 3 · Where to host videos for free (and legally)

* **YouTube** — upload your own work (set it to *Unlisted* if you don't want it public) and use the `youtube` source. Free, and handles any file size. Playback uses YouTube's official embedded player.
* **Internet Archive (archive.org)** — free account; you can upload public-domain or properly licensed videos. Direct link format: `https://archive.org/download/IDENTIFIER/FILENAME.mp4`.
* **Don't store video files in GitHub.** The web upload limit is 25 MB per file and repositories should stay small. GitHub is for the site files only; keep thumbnails small (under ~300 KB each).
* **Thumbnails:** use any `https://` image link, or upload a small image into the repository and write its file name (e.g. `"thumbnail": "thumbs/my-film.jpg"`).

### What you can legally show
* Your own videos, animations and films.
* Public-domain films, and Creative Commons works whose licence allows reuse (credit the author in the `credit` field — it's displayed under the description).
* Official free episodes that a studio publishes itself and allows to be embedded (YouTube's *Share → Embed* option exists for that).
* **Do not** add pirated movies, series or anime, or links to unofficial copies. It's against the law and can get your site taken down.

The sample titles in this package are the Blender Foundation's open movies (Creative Commons). **Delete them once you add your own content.**

## 4 · Upgrading the site without losing anything

Your library is only `content.json` (and any thumbnails you uploaded). When a new version of the site is released:

1. Download the new `index.html`, `style.css`, `app.js`, `admin.html`.
2. Upload them to the repository, replacing the old ones.
3. **Do not replace `content.json`.** If a new package comes with its own `content.json`, skip it.

Tip: GitHub keeps the history of every file, so any change can be undone from the file's **History** page.

## 5 · Customising

* **Colours:** `style.css`, top section (`--p`, `--p2`, `--glow`).
* **Name / logo text:** `index.html` (`brand-text`) and `logo.svg`.
* **Menu:** add or remove links in `index.html` inside `<nav class="menu">`.
* **Home page rows:** `viewHome()` in `app.js` — each `row('Title', items)` line is one row.

## 6 · Using the player

Play/pause, 10-second skip, volume, mute, speed, fullscreen, a seek bar, poster thumbnails, and resume-where-you-left-off (remembered on each viewer's own device).
Keyboard: `Space`/`K` play, `←` `→` seek, `↑` `↓` volume, `M` mute, `F` fullscreen.

## Good to know (free-tier limits)

* This is a static site: there are **no user accounts, no comments and no uploading from the website itself.** You add titles through `content.json`.
* Video bandwidth is paid for by whoever hosts the video (YouTube, Internet Archive), not by you.
* GitHub Pages is meant for sites of this size. If a lot of people visit, hosting video on YouTube keeps you well within the free limits.

## Troubleshooting

| Problem | Fix |
|---|---|
| "Couldn't load the library" | `content.json` is missing, or has a typo (missing comma/quote). Paste it into **jsonlint.com** to find the error. |
| Page looks old after an update | Hard refresh: `Ctrl + Shift + R` (PC) or clear the browser's site data on Android. |
| A YouTube video says "unavailable" | The owner blocked embedding, or the ID is wrong. Open the video on YouTube and check *Share → Embed*. |
| A direct `.mp4` won't play | The host may block hot-linking. Upload to YouTube or the Internet Archive instead. |
| Thumbnail shows a purple box | The image link is broken. Use another image URL. |
