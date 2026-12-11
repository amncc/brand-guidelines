// تعامل‌های سمت مرورگر — بدون فریم‌ورک، فقط وقتی عنصرش در صفحه هست اجرا می‌شود.
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── ظاهر شدن با اسکرول ──
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.reveal').forEach((el) => io.observe(el));

// ── کپی ──
async function copyText(s: string) {
  try { await navigator.clipboard.writeText(s); return true; }
  catch { const ta = document.createElement('textarea'); ta.value = s; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; }
}
document.addEventListener('click', async (ev) => {
  const btn = (ev.target as Element).closest<HTMLElement>('[data-copy],[data-copy-svg]');
  if (!btn) return;
  let value = btn.dataset.copy ?? '';
  if (btn.dataset.copySvg) value = await fetch(btn.dataset.copySvg).then((r) => r.text()).catch(() => btn.dataset.copySvg!);
  if (await copyText(value)) {
    const label = btn.textContent; btn.classList.add('done');
    if (!btn.classList.contains('ess-color')) btn.textContent = btn.dataset.done ?? '✓';
    setTimeout(() => { btn.classList.remove('done'); if (!btn.classList.contains('ess-color')) btn.textContent = label; }, 1400);
  }
});

// ── سوییچ HEX/RGB/CMYK ──
$$('[data-palette]').forEach((p) => {
  $$<HTMLButtonElement>('[data-fmt-btn]', p).forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.fmtBtn!;
    $$('[data-fmt-btn]', p).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('[data-fmt]', p).forEach((x) => (x.hidden = x.dataset.fmt !== f));
  }));
});

// ── Type tester ──
$$('[data-tester]').forEach((t) => {
  const r = $<HTMLInputElement>('[data-size]', t)!; const o = $('[data-size-out]', t)!;
  const set = () => { t.style.setProperty('--tsize', r.value + 'px'); o.textContent = r.value + 'px'; };
  r.addEventListener('input', set); set();
});

// ── پیش‌نمایش easing ──
$$('[data-easing]').forEach((e) => {
  const play = () => { e.classList.remove('playing'); void e.offsetWidth; e.classList.add('playing'); };
  $('[data-play]', e)?.addEventListener('click', play);
  if (!reduced) new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { play(); ob.disconnect(); } }, { threshold: .6 }).observe(e);
});

// ── کشوها: Essentials و منوی موبایل ──
const ess = $('#essentials'); const side = $('#sidebar'); const scrim = $('[data-scrim]');
const menuBtn = $('[data-menu]'); const essBtn = $('[data-ess-open]');
function closeAll() {
  if (ess) ess.hidden = true; side?.classList.remove('open'); if (scrim) scrim.hidden = true;
  essBtn?.setAttribute('aria-expanded', 'false'); menuBtn?.setAttribute('aria-expanded', 'false');
}
essBtn?.addEventListener('click', () => { closeAll(); ess!.hidden = false; scrim!.hidden = false; essBtn.setAttribute('aria-expanded', 'true'); $<HTMLElement>('[data-ess-close]')?.focus(); });
menuBtn?.addEventListener('click', () => { const open = !side!.classList.contains('open'); closeAll(); if (open) { side!.classList.add('open'); scrim!.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); } });
$('[data-ess-close]')?.addEventListener('click', closeAll);
scrim?.addEventListener('click', closeAll);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });

// ── سوییچ زبان با حفظ لنگر فعلی ──
$<HTMLAnchorElement>('[data-lang-switch]')?.addEventListener('click', (e) => {
  const a = e.currentTarget as HTMLAnchorElement;
  if (location.hash) { e.preventDefault(); location.href = a.href.split('#')[0] + location.hash; }
});

// ── ویوور 3D: فقط وقتی لازم است بارگذاری می‌شود ──
if ($('model-viewer')) import('@google/model-viewer');

// ── کاور دیتر (Bayer 4×4) — سبک: بوم کوچک که با pixelated بزرگ می‌شود ──
const cv = $<HTMLCanvasElement>('canvas[data-dither]');
if (cv) {
  const cols = (cv.dataset.dither ?? '').split(',').filter(Boolean);
  const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [c0, c1] = [hex(cols[0] ?? '#000000'), hex(cols[1] ?? '#ffffff')];
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);
  const ctx = cv.getContext('2d')!; const PX = 4;
  let w = 0, h = 0, img: ImageData, visible = true, t0 = performance.now();
  const size = () => { w = Math.ceil(cv.clientWidth / PX); h = Math.ceil(cv.clientHeight / PX); cv.width = w; cv.height = h; img = ctx.createImageData(w, h); };
  const draw = (time: number) => {
    const tt = (time - t0) / 1000;
    const cx = w * (0.72 + Math.sin(tt * .15) * .08), cy = h * (0.35 + Math.cos(tt * .11) * .1);
    const R = Math.max(w, h) * .75; const d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dist = Math.hypot((x - cx) * .8, y - cy) / R;
      const g = Math.max(0, 1 - dist) ** 1.6 * (0.9 + 0.1 * Math.sin(x * .05 + tt * .4));
      const on = g > B[(y & 3) * 4 + (x & 3)];
      const c = on ? c1 : c0; const i = (y * w + x) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  };
  size(); draw(t0);
  addEventListener('resize', () => { size(); draw(performance.now()); });
  if (!reduced) {
    new IntersectionObserver((es) => (visible = es[0].isIntersecting)).observe(cv);
    let last = 0;
    const loop = (time: number) => { if (visible && !document.hidden && time - last > 66) { draw(time); last = time; } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
