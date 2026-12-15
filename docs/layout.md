# Artwork and layout

Keep normal document scrolling and a zero-margin body. Use full-width sections without inline borders or horizontal margins. Place any max-width column inside the section.

## Let decorations cross the edge

Use `data-duo-background="artwork"` when children should paint past the page edge, even with `overflow: clip`. Add `data-duo-inset` to an absolutely positioned decoration layer to keep its coordinates relative to the visible page.

```html
<section class="hero" data-duo-background="artwork">
  <div class="stickers" data-duo-inset aria-hidden="true">
    <img src="/rainbow.png" alt="">
  </div>
  <h1>My app</h1>
</section>
```

```css
.hero {
  --duo-gutter: 24px;
  padding: 64px var(--duo-gutter);
  position: relative;
  overflow: clip;
}
.stickers { position: absolute; inset: 0; pointer-events: none; }
.stickers img { position: absolute; top: 8px; right: -24px; width: 72px; }
```

Artwork mode reserves the strip with padding. Set `--duo-gutter` to your normal horizontal padding if you use any. Leave links and controls in normal flow.

## Phone previews

Load your own deferred script after `duo.js`. The optional observer calls your function immediately and when the preview model changes. It lasts for the life of the page.

```js
observeDuoPreview(duo => {
  document.querySelector(".frame").src = duo ? "/duo.png" : "/phone.png";
});
```

Use `?preview=duo` to preview an image on desktop. This leaves layout detection alone.

## Verify the layout

Run `npm test` in the package folder with Node.js 22 or later. The tests simulate measurements and gestures. Open the [viewport tester](../index.html) in Safari to check painting. It uses the same CSS and JavaScript as the package. The measurements stay in your browser until you copy them.

| Page Zoom | Page | Background |
| --- | ---: | ---: |
| 100% | 382 px | 466 px |
| 85% | 449 px | 548 px |

Pinch to zoom and pan to each side. Both ends of the ruler should stay visible, and its width should match the visual viewport in CSS pixels. The copied report includes the raw visual scale for debugging. Rotate both ways, then unfold. The page should stay aligned at rest and allow panning when magnified. If Safari persistently shrinks the document to fit the extra width, the extension switches off until the layout changes or the page reloads.

The measurements and zoom behaviour are adapted from dylanmcd.com’s Safari cover example and [SkyWT’s rounded-drawer](https://github.com/Skywt2003/rounded-drawer). The MIT notice is included in [duo.js](../duo.js).
