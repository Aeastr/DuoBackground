const root = document.documentElement;
const view = window.visualViewport;
const get = id => document.getElementById(id);
const format = n => String(Number(n.toFixed(2)));
const dimensions = (w, h) => format(w) + ' × ' + format(h) + ' px';
const pair = (x, y) => format(x) + ', ' + format(y) + ' px';
let report;

function display(id, readings) {
  const list = get(id);
  for (const [i, [key, value]] of Object.entries(readings).entries()) {
    let row = list.children[i];
    if (!row) {
      row = document.createElement('div');
      const title = document.createElement('dt');
      title.textContent = key;
      row.append(title, document.createElement('dd'));
      list.append(row);
    }
    if (row.lastChild.textContent !== value) row.lastChild.textContent = value;
  }
}

function refresh() {
  const layout = root.clientWidth;
  // Compare both edges in document coordinates. On Safari the rect can
  // already include the pinch pan, so adding offsetLeft counts it twice.
  const paint = document.querySelector('figure').getBoundingClientRect();
  const paintLeft = paint.left + scrollX;
  const x = (view?.pageLeft ?? scrollX) - paintLeft;
  const width = view?.width ?? layout;
  const visibleArea = get('visible');
  visibleArea.style.left = x + 'px';
  visibleArea.style.width = width + 'px';
  const label = format(width) + (width > 170 ? ' px visible' : ' px');
  if (get('width').textContent !== label) get('width').textContent = label;
  const bounds = document.body.getBoundingClientRect();
  const extra = paint.width - bounds.width;
  const summary = extra > .5
    ? 'The background extends ' + format(extra) + ' px beyond the page on the ' + root.dataset.duo + '.'
    : 'The page and its background use the same width.';
  if (get('summary').textContent !== summary) get('summary').textContent = summary;

  const groups = {
    sizes: {
      'Layout viewport': dimensions(layout, root.clientHeight),
      'Visual viewport': view ? dimensions(view.width, view.height) : 'Unavailable',
      'Window': dimensions(innerWidth, innerHeight)
    },
    background: {
      'Background width': format(paint.width) + ' px',
      'Page width': format(bounds.width) + ' px',
      'Extension': format(extra) + ' px'
    },
    position: {
      'Scroll (x, y)': pair(scrollX, scrollY),
      'Visual offset (x, y)': view ? pair(view.offsetLeft, view.offsetTop) : 'Unavailable',
      'Visual page origin (x, y)': view ? pair(view.pageLeft, view.pageTop) : 'Unavailable'
    },
    display: {
      'Screen': dimensions(screen.width, screen.height),
      'Available screen': dimensions(screen.availWidth, screen.availHeight),
      'Pixel ratio': format(devicePixelRatio) + '×',
      'Orientation': screen.orientation?.type || (matchMedia('(orientation: landscape)').matches ? 'landscape' : 'portrait'),
      'Viewport meta': document.querySelector('meta[name=viewport]').content
    }
  };
  for (const [id, readings] of Object.entries(groups)) display(id, readings);
  if (view) groups.sizes['Visual scale'] = format(view.scale * 100) + '%';
  report = ['Viewport', summary, ...Object.values(groups).flatMap(group =>
    Object.entries(group).map(([key,value]) => key + ': ' + value))].join('\n');
}

let frame;
function schedule() {
  if (frame) return;
  frame = requestAnimationFrame(() => { frame = null; refresh(); });
}
for (const target of [window, view]) {
  target?.addEventListener('resize', schedule);
  target?.addEventListener('scroll', schedule, {passive: true});
}
screen.orientation?.addEventListener('change', schedule);
new ResizeObserver(schedule).observe(document.querySelector('figure'));
window.addEventListener('pageshow', schedule);
refresh();

const dialog = document.querySelector('dialog');
let reset;
get('copy').addEventListener('click', async () => {
  refresh();
  try {
    await navigator.clipboard.writeText(report);
    const label = get('copy').querySelector('[role=status]');
    label.textContent = 'Copied';
    clearTimeout(reset);
    reset = setTimeout(() => { label.textContent = 'Copy report'; }, 1800);
  } catch {
    const text = dialog.querySelector('textarea');
    text.value = report;
    dialog.showModal();
    text.select();
  }
});
get('close').addEventListener('click', () => dialog.close());
