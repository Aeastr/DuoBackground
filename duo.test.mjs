import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const source = readFileSync(new URL("duo.js", import.meta.url), "utf8");
const original = "width=device-width,initial-scale=1";
const safari = "iPhone OS 18_7 Version/27.3 Mobile/15E148 Safari/604.1";

// Exercise the shipped script with independent layout and visual viewport readings.
function browser(options = {}) {
  const m = {page:382, small:580, large:618, ...options};
  const meta = {content:original};
  const style = new Map();
  const root = {
    dataset:{}, style:{setProperty:style.set.bind(style), removeProperty:style.delete.bind(style)},
    toggleAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; }
  };
  const orientation = Object.assign(new EventTarget(), {type:m.orientation ?? "portrait-primary"});
  const screen = {orientation, width:414, height:896, ...m.screen};
  const view = Object.assign(new EventTarget(), {height:m.visible ?? m.small, offsetTop:0, scale:m.scale ?? 1});
  const window = Object.assign(new EventTarget(), {
    visualViewport:view, scrollTo({left,top}) { this.scrollX = left; this.scrollY = top; }
  });
  let frame, timeout;
  const document = {
    documentElement:root, body:{prepend() {}}, querySelector:() => meta,
    createElement:() => ({
      setAttribute() {}, append(child) { this.child = child; },
      getBoundingClientRect() { return {width:m.page, height:this.child ? m.small : m.large}; }
    })
  };
  runInNewContext(source, Object.assign(window, {
    window, document, screen, navigator:{userAgent:m.ua ?? safari}, devicePixelRatio:m.dpr ?? 3,
    matchMedia:() => ({matches:m.standalone}), AbortController, ResizeObserver:class { observe() {} },
    requestAnimationFrame(fn) { frame = fn; return 1; },
    setTimeout(fn) { timeout = fn; return 1; }, clearTimeout() { timeout = undefined; },
    scrollX:0, scrollY:340
  }));
  function resize(scale) {
    view.scale = scale;
    view.dispatchEvent(new Event("resize"));
    frame();
  }
  return {m, root, style, meta, view, window, orientation, resize, settle:() => timeout?.()};
}

test("protected browsing, both toolbars, rotation and unfolding", () => {
  const b = browser();
  assert.equal(b.root.dataset.duo, "right");
  assert.equal(b.style.get("--duo-width"), "466px");
  assert.match(b.meta.content, /minimum-scale=1/);
  Object.assign(b.m, {page:594, small:368, large:406});
  b.orientation.type = "landscape-primary";
  b.resize(1);
  assert.equal(b.root.dataset.duo, "left");
  assert.equal(b.style.get("--duo-width"), "678px");
  b.orientation.type = "landscape-secondary";
  Object.assign(b.m, {small:378, large:466});
  b.view.height = 400;
  b.resize(1);
  assert.equal(b.root.dataset.duo, "right");
  Object.assign(b.m, {page:669, small:819, large:902});
  b.resize(1);
  assert.equal(b.root.dataset.duo, undefined);
  assert.equal(b.style.size, 0);
  assert.equal(b.meta.content, original);
  b.window.scrollX = 8;
  b.window.dispatchEvent(new Event("scroll"));
  assert.equal(b.window.scrollX, 8);
});

test("only known cover layouts or the exact unmasked gap qualify", () => {
  for (const options of [
    {page:385,small:571,large:609.65625}, {small:590}, {large:678},
    {small:590,large:678,visible:510}, {page:594,small:368,large:406},
    {scale:.85}, {dpr:2}, {standalone:true}, {ua:safari+" CriOS"}, {ua:safari.replace("27","26")}
  ]) assert.equal(browser(options).root.dataset.duo, undefined, JSON.stringify(options));
  assert.equal(browser({small:590,large:678}).root.dataset.duo,"right");
  const screen = {width:466,height:678};
  assert.equal(browser({screen,small:560}).root.dataset.duo, "right");
  assert.equal(browser({screen,small:560,page:381}).root.dataset.duo, undefined);
});

test("Page Zoom preserves fractional widths, normal panning resumes during a pinch", () => {
  const scale = .8500000238418579;
  const b = browser({page:449.40625,small:682.34375,large:727.828125,scale});
  assert.equal(b.style.get("--duo-page"), "449.40625px");
  assert.equal(parseFloat(b.style.get("--duo-width")), 466 / .85);
  assert.equal(b.meta.content, original);
  b.window.scrollX = 12;
  b.view.dispatchEvent(new Event("scroll"));
  assert.equal(b.window.scrollX, 0);
  assert.equal(b.window.scrollY, 340);
  b.window.scrollX = 14;
  b.resize(.95);
  assert.equal(b.window.scrollX, 14);
  assert.ok(b.root["data-duo-magnified"]);
  b.resize(scale);
  assert.equal(b.window.scrollX, 0);
  for (const zoom of [.5,.75,.85,1.15,1.25,1.5,1.75,2,2.5,3]) {
    const page = browser({page:382/zoom,small:580/zoom,large:618/zoom,dpr:3*zoom});
    assert.equal(parseFloat(page.style.get("--duo-width")),466/zoom);
  }
});

test("elastic bounce recovers, sustained shrink-to-fit stays off until the layout changes", () => {
  const b = browser();
  b.window.dispatchEvent(new Event("gesturestart"));
  const gesture = Object.assign(new Event("gesturechange",{cancelable:true}), {scale:.9});
  b.window.dispatchEvent(gesture);
  assert.ok(gesture.defaultPrevented);
  b.resize(.82);
  b.resize(1);
  b.settle();
  assert.equal(b.root.dataset.duo, "right");
  b.resize(.82);
  b.settle();
  b.resize(1);
  assert.equal(b.root.dataset.duo, undefined);
  assert.equal(b.meta.content, original);
  Object.assign(b.m, {page:594,small:368,large:406});
  b.orientation.type = "landscape-primary";
  b.resize(1);
  assert.equal(b.root.dataset.duo, "left");
});
