<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/icon/icon-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/icon/icon.png">
    <img src="assets/icon/icon.png" alt="DuoBackground icon" width="108" height="108">
  </picture>
</p>

<h1 align="center">DuoBackground</h1>

<p align="center">Extend a section’s background behind Safari’s side controls on the iPhone Duo cover display. Keep text, navigation and buttons inside the visible page.</p>

<p align="center">
  <a href="docs/cover.png"><img src="docs/cover.png" width="292" alt="Deco’s checkerboard and rainbow extend behind Safari’s controls."></a>
  <a href="docs/kyo.png"><img src="docs/kyo.png" width="292" alt="Kyo’s graph paper fills the screen while the TestFlight button stays centred on the page."></a>
</p>

Deco and Kyo in Safari on the iPhone Duo simulator. The artwork can cross the page edge while the buttons stay within reach.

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

On Aether’s Home and Work pages, the gradient continues behind Safari’s controls. The navigation and search field stay inside the visible page.

<p>
  <a href="docs/home.png"><img src="docs/home.png" width="292" alt="Aether’s homepage with the logo and navigation centred in the visible page."></a>
  <a href="docs/work.png"><img src="docs/work.png" width="292" alt="Aether’s Work page with the search field and app list clear of the side controls."></a>
</p>

See [Artwork and layout](docs/layout.md) for stickers and phone previews.

## Try the viewport tester

Open [index.html](index.html) directly in a browser. The ruler shows how far the background extends beyond the visible page. Use **Copy report** to capture the current measurements.

Run `npm test` with Node.js 22 or later to check the simulated cover layouts and gestures.
