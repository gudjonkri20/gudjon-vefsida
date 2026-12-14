# The homepage (v6, "Midnight sun")

This folder is the live site since 2026-12-14. One page, plain HTML, CSS and JS, no framework.

## Run it

    npm run dev        # = node v6/lab/dev.mjs --port 4530 --api mock, then open http://127.0.0.1:4530/

No `npm install` needed for the page itself. `--api mock` answers `/api/chat` locally; without it the request is
forwarded to the live Netlify function.

## Deploy

Push to `main`. Netlify runs `npm run build` (`scripts/build-site.mjs`), which copies only the page and what it
loads into `dist/`: `index.html`, `404.html`, `site.css`, `site.js`, `frames.js`, `og.jpg`, `vendor/`, `assets/`.
`v6/lab/` and this README are never published. Addresses of the old multi-page site (`/cv`, `/projects/...`,
`/is/...`) redirect to the page (`netlify.toml`).

The old React site is still in `src/`, no longer built (`npm run build:react`). The chat function
(`netlify/functions/`) still reads its data from `src/data`.

When gudjonkristjansson.com is connected, change the `og:url` and `og:image` addresses in `index.html`.

## What is where

- `index.html`, `site.css`, `site.js`: the page. `frames.js`: decodes the day time-lapse frame by frame (WebCodecs)
  so it follows the scroll smoothly; falls back to a seeked `<video>` where WebCodecs is missing (`?cyc=seek`).
- `assets/`: everything the page loads. `day.mp4` / `day-m.mp4` + `day.json` = the time-lapse and its scroll warp.
- `og.jpg`: the share card (a 1200x630 screenshot of the first screen).
- `lab/`: tools. `walk.mjs` (screenshot walk), `fluid.mjs` (time-lapse smoothness on the real GPU), `loaf.mjs`
  (long-frame attribution), `warp.py` / `motion.py` / `join_day.py` (time-lapse encoding), `patch_*.py` (past edits).
  Some still have paths from the first laptop (Playwright, Chrome, ffmpeg, the source clips); change them on a new machine.

## How it was made

Built with Claude Code over 10 to 14 December 2026. Skills used:

- **scroll-craft**: the visitor journey, the one big moment (the glass opening onto the midnight fjord), the page
  grammar, and the desktop, phone and reduced-motion checks.
- **frontend-design**: the first visual direction (the HUD-style hero), which set the taste: Stark-HUD, but smooth.
- **higgsfield-generate**: the AI imagery, through Higgsfield. Nano Banana 3 for the fjord stills and their light
  (day, sunset, night, sunrise); Kling for the fjord clip and the five clips joined into the full-day time-lapse.
- **claude-api**: the site assistant's knowledge (`netlify/functions/_chatContext.ts`) and its check and eval scripts.
- **orca-chat-visuals**: the three candidate key frames shown side by side to pick a direction.

Also: WebGL (one full-screen shader for the light, the glass and the time-lapse blend), WebCodecs, Lenis for smooth
scrolling, contour lines from ÍslandsDEM v1.0 (Náttúrufræðistofnun Íslands, CC BY 4.0), and headless Chrome on the
real GPU to measure smoothness.

## Open

- Small first-pass hitches: first scroll (~80 ms), the Esja etch (fix ready: `.win .etch { will-change: opacity }`),
  the offers.
- A higher-resolution original of the gallery photo (768 px wide now, soft on retina).
- Icelandic version. A chat section ("Ask my AI").
- Check on a real phone, Safari and Firefox. Maybe tone down the bright aurora.

## Rules for the content

- Work at Icelandia is described at a high level only: no client names, internal addresses or business figures.
- The site's chat runs on Guðjón's personal Anthropic key.
- Only real photos of Guðjón, with location data removed. The fjord and its day are AI-generated, and the footer says so.
