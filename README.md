# Discovery Daily 365 — site

Static site: no build step, no framework.

| File | Role |
|---|---|
| `index.html` | the whole page — hero, features, shop, FAQ, contact, footer |
| `css/style.css` | house style (cream/navy/teal/gold) |
| `js/stage.js` | shared camera + layout math, **and `dotTarget()`** — Dot's orbit→follow path, kept pure so it can be tested headlessly |
| `js/globe.js` | hero Earth (own canvas, absolute inside the hero) |
| `js/dot.js` | Dot the navigator (own fixed full-page canvas, `pointer-events:none`) |
| `js/site.js` | nav state, reveal-on-scroll, buy button |
| `terms.html` `privacy.html` `refunds.html` | legal pages — plain documents, no canvas/JS |
| `product/` | **the paid files — gitignored and vercelignored, never deployed** |

**Why Dot has a separate canvas:** the hero canvas scrolls away with the hero. Dot's canvas is
`position:fixed` over the whole document, so Dot orbits the globe at the top and then detaches and
follows you down through every section. Both canvases share `stage.js` so they agree on where the
Earth appears on screen.

## Run locally
Any static server works (ES modules need http, not file://):

```bash
npx -y serve . -l 5500
```

## Deploy (Vercel)
1. `npx vercel` in this folder, or connect `github.com/ajsamudio/discoverydaily` in the Vercel
   dashboard. Static — no build command, no output directory.
2. `vercel.json` sets security headers and `cleanUrls` (so `/terms` serves `terms.html`).
3. Point the domain at it when ready.

> **`product/` must never ship.** It's excluded by both `.gitignore` and `.vercelignore`. Anything
> deployed is fetchable by URL whether or not a page links to it — a $4.99 file sitting at a
> guessable path is a free file. Delivery goes through Stripe, not this repo.

## Before the first sale — legal pages
`terms.html`, `privacy.html` and `refunds.html` are drafted but contain
<span>`[BRACKETED PLACEHOLDERS]`</span> — legal entity name, mailing address, effective date,
governing state. Search for `[` across the three files and fill every one before going live. They
render highlighted in gold on the page so they're hard to miss.

## Wire up checkout (when the bundle passes QA)
1. Stripe Dashboard → Payment Links → New: $4.99 one-time, collect email, guest checkout (default).
2. Paste the link URL into `index.html` → `#buy-btn` → `data-stripe="..."`.
3. Delivery: start with Stripe's built-in "send receipt + link" (host the ZIP behind a signed URL),
   or add a tiny Vercel function + Resend later for a branded delivery email.

## Notes
- Earth textures load from the three.js CDN (jsDelivr, r160 Blue Marble set). To self-host, download
  the four `planets/` textures and change `TEX` in `js/globe.js`.
- Dot the navigator: gold pet orbiting the globe. Click the globe — Dot does a fast lap.
- House style matches the brand HTML docs: cream #f6f3eb, navy #163a5f, teal #167e79, gold #d79728.
