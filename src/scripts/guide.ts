// تعامل‌های سمت مرورگر — بدون فریم‌ورک؛ هر بخش فقط وقتی عنصرش در صفحه هست کار می‌کند.
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const body = document.body;
const LANG = body.dataset.lang ?? 'fa';
const RTL = root.dir === 'rtl';

// ───────── ظاهر شدن با اسکرول ─────────
// مثل Joisti: متن سکشن‌ها جدا وارد می‌شود و کارت‌های هر شبکه پشت سر هم
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
$$('.sec-label, .lead-text, .sec-head, .sec-text').forEach((el) => el.classList.add('reveal'));
$$('.sec-media > *').forEach((el) => {
  const kids = Array.from(el.children).filter((k) => !(k instanceof HTMLScriptElement));
  const grid = getComputedStyle(el).display.includes('grid') && kids.length >= 3 && kids.length <= 40;
  if (grid) { el.classList.add('stagger'); kids.forEach((k, i) => (k as HTMLElement).style.setProperty('--i', String(Math.min(i, 12)))); }
  else el.classList.add('reveal');
});
$$('.reveal, .stagger').forEach((el) => io.observe(el));

// ───────── کپی ─────────
async function copyText(s: string) {
  try { await navigator.clipboard.writeText(s); return true; }
  catch { const ta = document.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; }
}
function flash(btn: HTMLElement) {
  btn.classList.add('done');
  const tgt = $('.tile-copy, .ess-tip', btn) ?? (btn.matches('.chip, .btn') && !btn.querySelector('svg') ? btn : null);
  const prev = tgt?.textContent;
  if (tgt && btn.dataset.done) tgt.textContent = btn.dataset.done;
  setTimeout(() => { btn.classList.remove('done'); if (tgt && prev != null) tgt.textContent = prev; }, 1400);
}
document.addEventListener('click', async (ev) => {
  const btn = (ev.target as Element).closest<HTMLElement>('[data-copy],[data-copy-svg]');
  if (!btn) return;
  let value = btn.dataset.copy ?? '';
  if (btn.dataset.copySvg) value = await fetch(btn.dataset.copySvg).then((r) => r.text()).catch(() => btn.dataset.copySvg!);
  if (await copyText(value)) flash(btn);
});

// ───────── سوییچ HEX/RGB/CMYK ─────────
$$('[data-palette]').forEach((p) => {
  $$<HTMLButtonElement>('[data-fmt-btn]', p).forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.fmtBtn as 'hex' | 'rgb' | 'cmyk';
    $$('[data-fmt-btn]', p).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.tile', p).forEach((tile) => {
      const v = tile.dataset[f] ?? '';
      tile.dataset.copy = v;
      const out = $('[data-val]', tile); if (out) out.textContent = f === 'hex' ? v : `${f.toUpperCase()} ${v}`;
    });
  }));
});

// ───────── تب‌های عمومی ─────────
$$('[data-tabs]').forEach((box) => {
  const tabs = $$<HTMLButtonElement>('[data-tab]', box).filter((t) => t.closest('[data-tabs]') === box);
  const panels = $$('[data-tab-panel]', box).filter((p) => p.closest('[data-tabs]') === box);
  tabs.forEach((tab) => tab.addEventListener('click', () => {
    tabs.forEach((x) => x.setAttribute('aria-selected', String(x === tab)));
    panels.forEach((p) => (p.hidden = p.dataset.tabPanel !== tab.dataset.tab));
    paintDithers(box);
  }));
});

// ───────── اسلایدر-فیلد (Joisti): پر شدن نوار و عدد کنارش ─────────
function sfSync(inp: HTMLInputElement) {
  const p = (+inp.value - +inp.min) / ((+inp.max - +inp.min) || 1);
  inp.parentElement!.style.setProperty('--pf', p.toFixed(4));
  const out = inp.parentElement!.querySelector('output'); if (out) out.textContent = LANG === 'fa' ? Number(inp.value).toLocaleString('fa-IR', { useGrouping: false }) : inp.value;
}
$$<HTMLInputElement>('.sfield input[type=range]').forEach((i) => { i.addEventListener('input', () => sfSync(i)); sfSync(i); });

// ───────── «امتحان کن» ─────────
$$('[data-tester]').forEach((t) => {
  const size = $<HTMLInputElement>('[data-sf="size"]', t)!; const wgt = $<HTMLInputElement>('[data-sf="weight"]', t)!;
  const wn = $('[data-wname]', t); const names: Record<string, string> = JSON.parse(t.dataset.wnames ?? '{}');
  const text = $('[data-tester-text]', t)!;
  let edited = false; text.addEventListener('input', () => (edited = true));
  const set = () => {
    t.style.setProperty('--tsize', size.value + 'px'); t.style.setProperty('--tw', wgt.value);
    if (wn) wn.textContent = names[String(Math.round(+wgt.value / 100) * 100)] ?? '';
    sfSync(size); sfSync(wgt);
  };
  size.addEventListener('input', set); wgt.addEventListener('input', set); set();
  $$<HTMLButtonElement>('[data-tfont]', t).forEach((b) => b.addEventListener('click', () => {
    $$('[data-tfont]', t).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const ar = b.dataset.tscript === 'arabic';
    text.style.fontFamily = b.dataset.tfont!;
    text.lang = ar ? 'fa' : 'en'; text.dir = ar ? 'rtl' : 'ltr';
    const prevScript = t.dataset.script ?? (ar ? 'latin' : 'arabic');
    if (!edited || prevScript !== b.dataset.tscript) { text.textContent = b.dataset.tsample ?? ''; edited = false; }
    t.dataset.script = b.dataset.tscript;
    const [lo, hi] = (b.dataset.tw ?? '400,400').split(',');
    wgt.min = lo; wgt.max = hi; wgt.value = String(Math.min(Math.max(+wgt.value, +lo), +hi)); set();
  }));
});

// ───────── برچسب کنار نشانگر موس (Joisti: «Get it on Google Fonts») ─────────
const cue = document.createElement('div'); cue.className = 'cursor-cue'; cue.setAttribute('aria-hidden', 'true'); document.body.append(cue);
let cueOn: HTMLElement | null = null;
document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = (e.target as Element).closest<HTMLElement>('[data-cursor]');
  if (el !== cueOn) { cueOn = el; cue.classList.toggle('on', !!el); if (el) cue.innerHTML = `<span>${el.dataset.cursor}</span><span class="ia ia-ne"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg></span>`; }
  if (el) cue.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 16}px)`;
}, { passive: true });
document.addEventListener('pointerleave', () => { cueOn = null; cue.classList.remove('on'); });

// ───────── دموهای حرکت: لوپ CSS فقط وقتی دیده می‌شوند اجرا می‌شود ─────────
$$('[data-md]').forEach((m) => {
  if (reduced) return;
  new IntersectionObserver((es) => m.classList.toggle('run', es[0].isIntersecting), { threshold: .15 }).observe(m);
});

// ───────── منابع: فهرست/شبکه و باز کردن پوشه (?f=) ─────────
$$('[data-rs]').forEach((r) => {
  const panels = $$<HTMLElement>('[data-rs-panel]', r); const crumb = $('[data-rs-crumb]', r)!;
  const setView = (v: string) => { r.dataset.view = v; $$('[data-rs-view]', r).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rsView === v))); try { localStorage.setItem('rs-view', v); } catch {} };
  $$<HTMLButtonElement>('[data-rs-view]', r).forEach((b) => b.addEventListener('click', () => setView(b.dataset.rsView!)));
  try { const v = localStorage.getItem('rs-view'); if (v) setView(v); } catch {}
  const open = (f: string, push = true) => {
    const p = panels.find((x) => x.dataset.rsPanel === f) ?? panels[0];
    panels.forEach((x) => (x.hidden = x !== p));
    const name = p.dataset.rsTitle; crumb.hidden = !name; $('b', crumb)!.textContent = name ?? '';
    if (name) r.dataset.folder = p.dataset.rsPanel; else delete r.dataset.folder;
    if (push) { const u = new URL(location.href); if (name) u.searchParams.set('f', p.dataset.rsPanel!); else u.searchParams.delete('f'); history.replaceState(null, '', u); }
    p.classList.remove('in'); void p.offsetWidth; p.classList.add('stagger', 'in');
  };
  $$<HTMLElement>('.rs-list', r).forEach((ul) => Array.from(ul.children).forEach((li, i) => (li as HTMLElement).style.setProperty('--i', String(Math.min(i, 12)))));
  r.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-rs-open]'); if (b) { open(b.dataset.rsOpen!); r.scrollIntoView({ block: 'start' }); } });
  $('[data-rs-root]', r)?.addEventListener('click', () => open(''));
  const f = new URL(location.href).searchParams.get('f'); if (f) open(f, false);
});

// ───────── گرید چیدمان ─────────
$$('[data-lg]').forEach((g) => {
  const b = $<HTMLButtonElement>('[data-grid-toggle]', g);
  b?.addEventListener('click', () => { const off = g.classList.toggle('grid-off'); b.setAttribute('aria-pressed', String(!off)); });
});

// ───────── سایدبار، کشوی Essentials، اسکریم ─────────
const side = $('#sidebar'); const ess = $('#essentials'); const scrim = $('[data-scrim]');
const essBtn = $('[data-ess-open]'); const sideOpen = $('[data-side-open]');
const mobile = () => matchMedia('(max-width: 960px)').matches;
function closeDrawers() {
  side?.classList.remove('open'); sideOpen?.setAttribute('aria-expanded', 'false'); root.classList.remove('sheet-open');
  if (ess) { ess.classList.remove('open'); ess.inert = true; } essBtn?.setAttribute('aria-expanded', 'false');
  if (scrim) scrim.hidden = true;
}
essBtn?.addEventListener('click', () => {
  const open = !ess!.classList.contains('open'); closeDrawers();
  if (open) { ess!.classList.add('open'); ess!.inert = false; essBtn.setAttribute('aria-expanded', 'true'); $<HTMLElement>('button, a', ess!)?.focus({ preventScroll: true }); }
});
// پنل ضروری‌ها مثل Joisti اسکریم ندارد؛ با کلیک بیرون یا Esc بسته می‌شود
document.addEventListener('pointerdown', (e) => {
  if (!ess?.classList.contains('open')) return;
  const tg = e.target as Element;
  if (!tg.closest('#essentials, [data-ess-open]')) { ess.classList.remove('open'); ess.inert = true; essBtn?.setAttribute('aria-expanded', 'false'); }
});
sideOpen?.addEventListener('click', () => {
  if (!mobile() && root.classList.contains('side-hidden')) { setSideHidden(false); return; }
  const open = !side!.classList.contains('open'); closeDrawers();
  if (open) { side!.classList.add('open'); if (!mobile()) scrim!.hidden = false; sideOpen.setAttribute('aria-expanded', 'true'); }
  root.classList.toggle('sheet-open', open && mobile());
});
function setSideHidden(h: boolean) {
  root.classList.toggle('side-hidden', h);
  try { localStorage.setItem('side-hidden', h ? '1' : '0'); } catch { /* حالت خصوصی */ }
}
$$('[data-side-toggle]').forEach((b) => b.addEventListener('click', () => { if (mobile()) closeDrawers(); else setSideHidden(!root.classList.contains('side-hidden')); }));
scrim?.addEventListener('click', closeDrawers);
side?.addEventListener('click', (e) => { if (mobile() && (e.target as Element).closest('a[href^="#"]')) closeDrawers(); });

// ───────── جست‌وجو ─────────
type Entry = { c: string; ct: string; s?: string; st?: string; x: string; u: string };
const search = $('[data-search]'); const sInput = $<HTMLInputElement>('[data-search-input]'); const sRes = $('[data-search-results]');
let index: Entry[] | null = null; let sel = 0; let lastFocus: HTMLElement | null = null;
const norm = (s: string) => s.toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ً-ْ‌]/g, '').replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
async function loadIndex() {
  if (index) return index;
  try { index = await fetch(`${body.dataset.base}${body.dataset.brand}/${LANG}/search.json`).then((r) => r.json()); }
  catch { index = []; }
  return index!;
}
function escHtml(s: string) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!)); }
function snippet(text: string, q: string) {
  const n = norm(text); const i = n.indexOf(q);
  if (i < 0) return escHtml(text.slice(0, 110));
  const a = Math.max(0, i - 40);
  return (a ? '…' : '') + escHtml(text.slice(a, i)) + '<mark>' + escHtml(text.slice(i, i + q.length)) + '</mark>' + escHtml(text.slice(i + q.length, i + q.length + 70));
}
type Sug = { g: Record<string, string>; colors: { n: string; hex: string; u: string }[]; fonts: { n: string; css: string; s: string; u: string }[]; downloads: { n: string; e: string; u: string }[] };
let sug: Sug | null = null;
try { sug = JSON.parse($('[data-search-suggest]')?.textContent ?? 'null'); } catch { sug = null; }
const icoDl = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>';
const grp = (title: string, items: string[]) => (items.length ? `<li class="sg" role="presentation">${escHtml(title)}</li>${items.join('')}` : '');
const dlItem = (d: Sug['downloads'][number]) => `<li><a class="s-row" href="${d.u}" download>${icoDl}<span>${escHtml(d.n)}</span><em>${d.e}</em></a></li>`;
function suggestions() {
  if (!sug) return '';
  return grp(sug.g.colors, sug.colors.map((c) => `<li><a class="s-row" href="${c.u}"><span class="s-sw" style="--sw:${c.hex}"><i></i></span><span>${escHtml(c.n)}</span><em dir="ltr">${c.hex}</em></a></li>`))
    + grp(sug.g.fonts, sug.fonts.map((f) => `<li><a class="s-row" href="${f.u}"><span class="s-aa" style="font-family:${escHtml(f.css)}">${f.s}</span><span>${escHtml(f.n)}</span></a></li>`))
    + grp(sug.g.downloads, sug.downloads.map(dlItem));
}
async function runSearch() {
  const q = norm(sInput!.value.trim());
  if (!q) { sRes!.innerHTML = suggestions(); sel = 0; mark(); return; }
  const idx = await loadIndex();
  const words = q.split(/\s+/);
  const hits = idx.map((e) => {
    const ct = norm(e.ct), st = norm(e.st ?? ''), x = norm(e.x); const all = `${ct} ${st} ${x}`;
    if (!words.every((w) => all.includes(w))) return null;
    const head = words.every((w) => `${ct} ${st}`.includes(w));
    return { e, head, score: words.reduce((s, w) => s + (st.includes(w) ? 6 : 0) + (ct.includes(w) ? 4 : 0) + Math.min(3, x.split(w).length - 1), 0) };
  }).filter(Boolean).sort((a, b) => b!.score - a!.score) as { e: Entry; head: boolean }[];
  const row = ({ e }: { e: Entry }) => `<li><a href="${e.u}"><b>${escHtml(e.st ? `${e.ct} / ${e.st}` : e.ct)}</b><small>${snippet(e.x, words[0])}</small></a></li>`;
  const sec = hits.filter((h) => h.head).slice(0, 6); const rest = hits.filter((h) => !h.head).slice(0, 10);
  const dls = (sug?.downloads ?? []).filter((d) => words.every((w) => norm(`${d.n} ${d.e}`).includes(w)));
  const cols = (sug?.colors ?? []).filter((c) => words.every((w) => norm(`${c.n} ${c.hex}`).includes(w)));
  sRes!.innerHTML = grp(sug?.g.colors ?? '', cols.map((c) => `<li><a class="s-row" href="${c.u}"><span class="s-sw" style="--sw:${c.hex}"><i></i></span><span>${escHtml(c.n)}</span><em dir="ltr">${c.hex}</em></a></li>`))
    + grp(sug?.g.downloads ?? '', dls.map(dlItem))
    + grp(sug?.g.sections ?? '', sec.map(row)) + grp(sug?.g.guide ?? '', rest.map(row));
  sel = 0; mark();
}
function mark() { $$<HTMLAnchorElement>('a', sRes!).forEach((l, i) => l.setAttribute('aria-selected', String(i === sel))); }
function openSearch() {
  if (!search) return; lastFocus = document.activeElement as HTMLElement;
  closeDrawers(); search.hidden = false; sInput!.focus(); sInput!.select(); loadIndex(); runSearch();
}
function closeSearch() { if (!search || search.hidden) return; search.hidden = true; lastFocus?.focus(); }
$$('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
search?.addEventListener('click', (e) => { if (e.target === search) closeSearch(); });
sInput?.addEventListener('input', runSearch);
sInput?.addEventListener('keydown', (e) => {
  const links = $$<HTMLAnchorElement>('a', sRes!);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!links.length) return;
    sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    links.forEach((l, i) => l.setAttribute('aria-selected', String(i === sel))); links[sel].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && links[sel]) { e.preventDefault(); closeSearch(); location.href = links[sel].href; }
});
sRes?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) closeSearch(); });

// ───────── لایت‌باکس ─────────
const lb = $('[data-lightbox]'); const lbImg = lb ? $<HTMLImageElement>('img', lb)! : null;
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-lb]');
  if (!b || !lb) return;
  lbImg!.src = b.dataset.lb!; lbImg!.alt = $('img', b)?.getAttribute('alt') ?? '';
  lb.hidden = false; $<HTMLElement>('[data-lb-close]', lb)?.focus();
});
const closeLb = () => { if (lb && !lb.hidden) { lb.hidden = true; lbImg!.removeAttribute('src'); } };
lb?.addEventListener('click', (e) => { if (e.target === lb || (e.target as Element).closest('[data-lb-close]')) closeLb(); });

// ───────── کلیدها ─────────
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeSearch(); closeLb(); closeDrawers(); return; }
  const tag = (e.target as HTMLElement).tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement).isContentEditable;
  if (!typing && (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'))) { e.preventDefault(); openSearch(); }
});

// ───────── Scrollspy ─────────
const spyLinks = $$<HTMLAnchorElement>('.sub a[data-spy]');
if (spyLinks.length) {
  const targets = spyLinks.map((a) => document.getElementById(a.dataset.spy!)).filter(Boolean) as HTMLElement[];
  const update = () => {
    const y = innerHeight * 0.3; let cur = targets[0];
    for (const t of targets) if (t.getBoundingClientRect().top <= y) cur = t;
    spyLinks.forEach((a) => a.classList.toggle('active', a.dataset.spy === cur?.id));
  };
  let raf = 0; addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true }); update();
}

// ───────── سوییچ زبان با حفظ لنگر ─────────
$<HTMLAnchorElement>('[data-lang-switch]')?.addEventListener('click', (e) => {
  const a = e.currentTarget as HTMLAnchorElement;
  if (location.hash) { e.preventDefault(); location.href = a.href.split('#')[0] + location.hash; }
});

// ───────── ویوور 3D ─────────
if ($('model-viewer')) import('@google/model-viewer');

// ═════════ دیتر: یک موتور برای هیرو، کاور، پترن‌ها و ابزار ═════════
// نویز مقداری + دامین‌وارپ (چرخش) + ماتریس Bayer 8×8 بین رنگ‌های پشت‌سرهم.
const BAYER8 = (() => {
  const m = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
  return Float32Array.from(m, (v) => (v + 0.5) / 64);
})();
const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16));
function hash(x: number, y: number, s: number) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y); const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, s: number) { let f = 0, a = 0.5; for (let o = 0; o < 4; o++) { f += a * vnoise(x, y, s + o * 13); x = x * 2.03 + 17.1; y = y * 2.03 + 3.7; a *= 0.5; } return f / 0.9375; }

type DitherOpts = { colors: number[][]; seed: number; scale: number; swirl: number; t: number; contrast: number; light: number; rtl: boolean; shade?: number; gamma: number; lum?: Float32Array | null };
function renderDither(img: ImageData, o: DitherOpts) {
  const { width: w, height: h, data } = img; const n = o.colors.length; const k = o.scale * 3 / Math.max(w, h);
  const sw = o.swirl * 2.6; const t = o.t;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let g: number;
    if (o.lum) g = o.lum[y * w + x];
    else {
      const px = x * k, py = y * k;
      const qx = fbm(px + t * 0.07, py, o.seed), qy = fbm(px + 5.2, py + 1.3 - t * 0.05, o.seed + 7);
      g = fbm(px + sw * qx + t * 0.03, py + sw * qy, o.seed + 31);
      // کنتراست بالا: ناحیه‌های تخت بزرگ + لبه‌های دیتر، نه خاکستری یکنواخت
      g = (g - 0.5) * o.contrast + 0.5;
      // نور نرم از گوشه‌ی بالای انتهای خط، برای عمق
      const lx = o.rtl ? x / w : 1 - x / w;
      g = g * (1 - o.light) + o.light * (1 - Math.hypot(lx * 0.9, y / h * 1.1) / 1.4);
      // گوشه‌ی پایین شروع خط (جای تیتر) تیره‌تر می‌شود تا تیتر خوانا بماند
      if (o.shade) { const sx = o.rtl ? 1 - x / w : x / w; const dk = Math.max(0, 1 - Math.hypot(sx * 0.8, 1 - y / h) / 0.95); g *= 1 - o.shade * dk; }
      g = Math.min(1, Math.max(0, g));
      g = g * g * (3 - 2 * g);
      if (o.gamma !== 1) g = Math.pow(g, o.gamma);
    }
    const v = g * (n - 1); let lo = Math.floor(v); if (lo >= n - 1) lo = n - 2;
    const c = (v - lo) > BAYER8[(y & 7) * 8 + (x & 7)] ? o.colors[lo + 1] : o.colors[Math.max(lo, 0)];
    const i = (y * w + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
}

type DState = { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; img?: ImageData; opts: DitherOpts; px: number; visible: boolean; animate: boolean };
const dithers = new Map<HTMLCanvasElement, DState>();
function sizeDither(s: DState) {
  const w = Math.max(8, Math.ceil(s.cv.clientWidth / s.px)), h = Math.max(8, Math.ceil(s.cv.clientHeight / s.px));
  if (!s.cv.clientWidth) return false;
  if (s.cv.width !== w || s.cv.height !== h || !s.img) { s.cv.width = w; s.cv.height = h; s.img = s.ctx.createImageData(w, h); }
  return true;
}
function drawDither(s: DState) { if (!sizeDither(s)) return; renderDither(s.img!, s.opts); s.ctx.putImageData(s.img!, 0, 0); }
function paintDithers(scope: ParentNode = document) { $$<HTMLCanvasElement>('canvas.dither', scope).forEach((cv) => { const s = dithers.get(cv); if (s) drawDither(s); }); }

$$<HTMLCanvasElement>('canvas.dither[data-dither]').forEach((cv) => {
  const colors = (cv.dataset.dither ?? '').split(',').filter(Boolean).map(hexRgb);
  if (colors.length < 2) colors.push([255, 255, 255]);
  const big = cv.classList.contains('hero-media') || cv.classList.contains('cover-media');
  // هیرو/کاور: مثل Joisti تخت و پرچرخش، پیکسل ۴، فقط کمی تیره‌تر در گوشه‌ی تیتر
  const s: DState = { cv, ctx: cv.getContext('2d')!, px: big ? 4 : 3, visible: false, animate: cv.hasAttribute('data-animate') && !reduced,
    opts: { colors, seed: +(cv.dataset.seed ?? 1), scale: +(cv.dataset.scale ?? (big ? 0.85 : 1.5)), swirl: big ? 0.8 : 0.6, t: 0, contrast: big ? 2.1 : 2.0, light: big ? 0.12 : 0.25, rtl: RTL, shade: +(cv.dataset.shade ?? (big ? 0.5 : 0)), gamma: +(cv.dataset.gamma ?? (big ? 1.1 : 1)) } };
  dithers.set(cv, s);
});
if (dithers.size) {
  const vis = new IntersectionObserver((es) => es.forEach((e) => { const s = dithers.get(e.target as HTMLCanvasElement)!; s.visible = e.isIntersecting; if (e.isIntersecting && !s.img) drawDither(s); }), { rootMargin: '200px' });
  dithers.forEach((s) => vis.observe(s.cv));
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => dithers.forEach((s) => { s.img = undefined; if (s.visible) drawDither(s); }), 150); });
  if ([...dithers.values()].some((s) => s.animate)) {
    let last = 0; const t0 = performance.now();
    const loop = (time: number) => {
      if (!document.hidden && time - last > 90) {
        last = time;
        dithers.forEach((s) => { if (s.animate && s.visible) { s.opts.t = (time - t0) / 1000; drawDither(s); } });
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

// ───────── سازنده‌ی پترن دیتر ─────────
$$('[data-maker]').forEach((m) => {
  const cv = $<HTMLCanvasElement>('.mk-canvas', m)!; const ctx = cv.getContext('2d')!;
  const swirl = $<HTMLInputElement>('[data-mk-swirl]', m)!; const dens = $<HTMLInputElement>('[data-mk-density]', m)!;
  const src = $<HTMLSelectElement>('[data-mk-src]', m)!; const file = $<HTMLInputElement>('[data-mk-file]', m)!;
  let colors = ($('[data-mk-pair][aria-pressed="true"]', m)?.dataset.mkPair ?? '#000000,#ffffff').split(',').map(hexRgb);
  let aspect = $('[data-mk-aspect][aria-pressed="true"]', m)?.dataset.mkAspect ?? '4/5';
  let seed = 3; let photo: HTMLImageElement | null = null;
  const dims = (across: number) => { const [a, b] = aspect.split('/').map(Number); return [across, Math.max(4, Math.round(across * b / a))]; };
  function lumFor(w: number, h: number) {
    if (src.value !== 'file' || !photo) return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!;
    const r = Math.max(w / photo.width, h / photo.height); const pw = photo.width * r, ph = photo.height * r;
    x.drawImage(photo, (w - pw) / 2, (h - ph) / 2, pw, ph);
    const d = x.getImageData(0, 0, w, h).data; const out = new Float32Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = Math.min(1, Math.max(0, ((0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255 - 0.5) * (1 + +swirl.value / 60) + 0.5));
    return out;
  }
  function render(target: HTMLCanvasElement, across: number) {
    const [w, h] = dims(across); target.width = w; target.height = h;
    const c = target.getContext('2d')!; const img = c.createImageData(w, h);
    renderDither(img, { colors, seed, scale: 1.3, swirl: +swirl.value / 100, t: seed * 3.1, contrast: 2.0, light: 0.2, rtl: false, gamma: 1, lum: lumFor(w, h) });
    c.putImageData(img, 0, 0);
  }
  const draw = () => { render(cv, +dens.value); cv.style.aspectRatio = aspect; };
  const nm = $('[data-mk-name]', m);
  $('[data-mk-expand]', m)?.addEventListener('click', () => { const st = $('.mk-stage', m)!; if (document.fullscreenElement) document.exitFullscreen(); else st.requestFullscreen?.(); });
  swirl.addEventListener('input', draw); dens.addEventListener('input', draw);
  $$<HTMLButtonElement>('[data-mk-pair]', m).forEach((b) => b.addEventListener('click', () => { $$('[data-mk-pair]', m).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); colors = b.dataset.mkPair!.split(',').map(hexRgb); if (nm) nm.textContent = b.dataset.name ?? ''; draw(); }));
  $$<HTMLButtonElement>('[data-mk-aspect]', m).forEach((b) => b.addEventListener('click', () => { $$('[data-mk-aspect]', m).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); aspect = b.dataset.mkAspect!; draw(); }));
  $('[data-mk-shuffle]', m)?.addEventListener('click', () => { seed = Math.floor(Math.random() * 9999); draw(); });
  src.addEventListener('change', () => { if (src.value === 'file') file.click(); else draw(); });
  file.addEventListener('change', () => {
    const f = file.files?.[0]; if (!f) { src.value = 'flow'; return; }
    const im = new Image(); im.onload = () => { photo = im; draw(); }; im.src = URL.createObjectURL(f);
  });
  $('[data-mk-download]', m)?.addEventListener('click', () => {
    const small = document.createElement('canvas'); render(small, +dens.value);
    const scale = Math.max(1, Math.floor(2400 / small.width));
    const out = document.createElement('canvas'); out.width = small.width * scale; out.height = small.height * scale;
    const o = out.getContext('2d')!; o.imageSmoothingEnabled = false; o.drawImage(small, 0, 0, out.width, out.height);
    const a = document.createElement('a'); a.download = `${body.dataset.brand}-pattern-${seed}.png`; a.href = out.toDataURL('image/png'); a.click();
  });
  ctx.imageSmoothingEnabled = false; draw();
});

// ───────── سازنده‌ی امضای ایمیل ─────────
$$('[data-signature]').forEach((s) => {
  const prev = $('[data-sig-preview]', s)!;
  const val = (k: string) => ($<HTMLInputElement>(`[data-sig="${k}"]`, s)?.value ?? '').trim();
  const logo = new URL(s.dataset.logo!, location.href).href;
  const e = escHtml;
  const build = () => {
    const font = `'${s.dataset.font}', Arial, sans-serif`; const ink = s.dataset.ink; const acc = s.dataset.color;
    const fa = /[؀-ۿ]/.test(val('name') + val('title'));
    const dir = fa ? 'rtl' : 'ltr'; const al = fa ? 'right' : 'left';
    const site = val('site'); const mail = val('email');
    return `<table cellpadding="0" cellspacing="0" border="0" dir="${dir}" style="font-family:${font};color:${ink};font-size:13px;line-height:1.5;text-align:${al}"><tr>
<td style="padding-${fa ? 'left' : 'right'}:14px;border-${fa ? 'left' : 'right'}:2px solid ${acc};vertical-align:middle"><img src="${logo}" width="120" alt="AminXDesign" style="display:block;width:120px;height:auto"></td>
<td style="padding-${fa ? 'right' : 'left'}:14px;vertical-align:middle"><div style="font-size:15px;font-weight:600">${e(val('name'))}</div><div style="color:${acc}">${e(val('title'))}</div>
<div style="margin-top:6px"><a href="mailto:${e(mail)}" style="color:${ink};text-decoration:none" dir="ltr">${e(mail)}</a></div>${val('phone') ? `<div dir="ltr" style="text-align:${al}">${e(val('phone'))}</div>` : ''}
${site ? `<div><a href="https://${e(site.replace(/^https?:\/\//, ''))}" style="color:${acc};text-decoration:none" dir="ltr">${e(site)}</a></div>` : ''}</td></tr></table>`;
  };
  const upd = () => { prev.innerHTML = build(); };
  $$('[data-sig]', s).forEach((i) => i.addEventListener('input', upd)); upd();
  $('[data-sig-copy]', s)?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget as HTMLElement; const html = build();
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([prev.innerText], { type: 'text/plain' }) })]);
    } catch {
      const r = document.createRange(); r.selectNodeContents(prev); const sel = getSelection()!; sel.removeAllRanges(); sel.addRange(r); document.execCommand('copy'); sel.removeAllRanges();
    }
    flash(btn);
  });
});

export {};
