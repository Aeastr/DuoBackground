# DuoBackground

Extend a section’s background behind Safari’s side controls on the iPhone Duo cover display. Keep text, navigation and buttons inside the visible page.

<img src="docs/cover.png" width="292" alt="Deco in the iPhone Duo simulator. The checkerboard and rainbow continue under Safari’s controls while the title and download button stay centred in the page.">

## Installation

Use [duo.css](duo.css) and [duo.js](duo.js) as static files. Copy them into your site’s public directory and load them in the page head. The script needs `defer` so the body exists when it runs.

```html
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/duo.css">
<script defer src="/duo.js"></script>
```

If your project uses npm, install this folder with `npm install /path/to/DuoBackground`. Both files are available under `node_modules/@aether/duo-background/` for your build to copy. There are no runtime dependencies.

## Extend a background

Add `data-duo-background` to an auto-width section. Style its background and padding as usual.

```html
<section class="hero" data-duo-background>
  <h1>My app</h1>
  <a href="/download">Download</a>
</section>
```

```css
body { margin: 0; }
.hero { padding: 64px 24px; background: linear-gradient(120deg, #ffe2df, #c6edff); }
```

This enhancement targets iPhone Safari 27 or later. Other browsers, standalone mode, inner displays and unknown layouts keep the usual page width.

See [Artwork and layout](docs/layout.md) for stickers and phone previews.

## Try the viewport tester

Open [index.html](index.html) directly in a browser. The ruler shows how far the background extends beyond the visible page. Use **Copy report** to capture the current measurements.

Run `npm test` with Node.js 22 or later to check the simulated cover layouts and gestures.
