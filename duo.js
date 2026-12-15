// Safari cover measurements and zoom handling adapted from dylanmcd.com's Duo example.
// The viewport signatures and mirrored origin build on SkyWT's rounded-drawer.
(() => {
  const ua = navigator.userAgent;
  const version = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
  const view = window.visualViewport;
  if (!view || !/iPhone/.test(ua) || !/Safari\//.test(ua) || version < 27 ||
      /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA/.test(ua) ||
      navigator.standalone || matchMedia("(display-mode: standalone)").matches) return;

  const root = document.documentElement;
  const meta = document.querySelector('meta[name="viewport"]');
  const original = meta?.content;
  const guarded = original?.replace(/,?\s*(viewport-fit|minimum-scale)=[^,]+/g, "") +
    ",viewport-fit=cover,minimum-scale=1";
  const layouts = [
    {page:382, small:580, large:618, surface:466},
    {page:382, small:590, large:678, surface:466, top:true},
    {page:594, small:368, large:406, surface:678},
    {page:594, small:378, large:466, surface:678, top:true}
  ];

  function cover(m) {
    const landscape = m.orientation.startsWith("landscape");
    const edge = m.orientation === "landscape-primary" ? "left" : "right";
    // Page Zoom scales all three CSS dimensions together. A pinch doesn't.
    for (const zoom of [1, .5, .75, .85, 1.15, 1.25, 1.5, 1.75, 2, 2.5, 3]) {
      if (view.scale !== 1 && Math.abs(view.scale - zoom) > .001) continue;
      if (m.dpr !== 3 && Math.abs(m.dpr - 3 * zoom) > .001) continue;
      const near = (value, expected) => Math.abs(value * zoom - expected) <= 2;
      const row = layouts.find(l => near(m.page, l.page) && near(m.small, l.small) && near(m.large, l.large));
      if (!row || (row.surface === 678 && !landscape)) continue;
      const bottom = view.height + view.offsetTop;
      if (row.top && (bottom < m.small - 2 / zoom || bottom > Math.min(m.large, row.large / zoom) + 2 / zoom)) continue;
      return {edge:row.surface === 466 ? "right" : edge, width:row.surface / zoom};
    }
    // Only use reported screen dimensions for an exact, unzoomed fallback.
    const width = landscape ? m.long : m.short;
    if (view.scale === 1 && m.dpr === 3 && m.short === 466 && m.long === 678 && width - m.page === 84) {
      return {edge, width};
    }
  }

  // Measure CSS viewport units independently of the wider document paint.
  const layer = document.createElement("div");
  layer.className = "duo-surface";
  layer.setAttribute("aria-hidden", "true");
  const probe = document.createElement("div");
  const large = document.createElement("div");
  probe.append(large);
  layer.append(probe);
  document.body.prepend(layer);

  function measure() {
    const box = probe.getBoundingClientRect();
    return {
      page:box.width, small:box.height, large:large.getBoundingClientRect().height,
      dpr:devicePixelRatio, orientation:screen.orientation?.type ?? "portrait-primary",
      short:Math.min(screen.width, screen.height), long:Math.max(screen.width, screen.height)
    };
  }

  let active, guards, frame, fitTimer;
  let startedAtRest = false;
  function pinch() {
    const ratio = view.scale / active.scale;
    return Math.abs(ratio - 1) < .001 ? 1 : ratio;
  }

  function align() {
    if (Math.abs(scrollX) > .5 && pinch() <= 1) {
      window.scrollTo({left:0, top:scrollY, behavior:"instant"});
    }
  }

  function guardScroll() {
    guards = new AbortController();
    const {signal} = guards;
    window.addEventListener("scroll", align, {passive:true, signal});
    view.addEventListener("scroll", align, {passive:true, signal});
    window.addEventListener("gesturestart", () => {
      startedAtRest = pinch() === 1;
    }, {passive:true, signal});
    window.addEventListener("gesturechange", event => {
      if (startedAtRest && event.cancelable && event.scale < 1) event.preventDefault();
    }, {passive:false, signal});
  }

  function setLayout(m, surface) {
    clearTimeout(fitTimer);
    startedAtRest = false;
    root.removeAttribute("data-duo-magnified");
    if (surface) {
      active = {...m, scale:view.scale};
      root.dataset.duo = surface.edge;
      root.style.setProperty("--duo-page", m.page + "px");
      root.style.setProperty("--duo-width", surface.width + "px");
      if (!guards) guardScroll();
    } else {
      active = undefined;
      guards?.abort();
      guards = undefined;
      delete root.dataset.duo;
      root.style.removeProperty("--duo-page");
      root.style.removeProperty("--duo-width");
    }
    if (meta) {
      const content = active?.scale === 1 ? guarded : original;
      if (meta.content !== content) meta.content = content;
    }
  }

  // A sustained shrink-to-fit must not re-enable the extra width on rebound.
  let fitted;
  function refresh() {
    frame = 0;
    const m = measure();
    const previous = active ?? fitted;
    // A pinch can temporarily change the reported width without a new layout.
    const resized = !previous || m.small !== previous.small || m.large !== previous.large ||
      m.orientation !== previous.orientation || m.dpr !== previous.dpr ||
      m.short !== previous.short || m.long !== previous.long ||
      (m.page !== previous.page && (!active || pinch() === 1));
    if (resized) {
      fitted = undefined;
      const surface = cover(m);
      if (surface || active) setLayout(m, surface);
    }
    if (!active) return;
    const scale = pinch();
    root.toggleAttribute("data-duo-magnified", scale > 1);
    clearTimeout(fitTimer);
    if (scale < .99) {
      fitTimer = setTimeout(() => {
        if (pinch() >= .99) return;
        align();
        fitted = active;
        setLayout(null, null);
      }, 180);
    }
    align();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(probe);
  observer.observe(large);
  screen.orientation?.addEventListener("change", schedule);
  for (const event of ["orientationchange", "resize", "pageshow"]) window.addEventListener(event, schedule);
  view.addEventListener("resize", schedule);
  refresh();
})();

// Optional for pages with phone mockups. The preview override never enables UVB.
function observeDuoPreview(update) {
  const root = document.documentElement;
  const preview = new URLSearchParams(location.search).get("preview") === "duo";
  let previous;
  function sync() {
    const duo = preview || root.hasAttribute("data-duo") ||
      (/iPhone/.test(navigator.userAgent) && Math.min(screen.width, screen.height) === 466 &&
        Math.max(screen.width, screen.height) === 678);
    if (duo === previous) return;
    previous = duo;
    update(duo);
  }
  new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:["data-duo"]});
  window.addEventListener("resize", sync);
  sync();
}

/*
MIT License

Copyright (c) 2026 SkyWT

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
