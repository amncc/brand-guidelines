// تعامل‌های سمت مرورگر — بدون فریم‌ورک؛ هر بخش فقط وقتی عنصرش در صفحه هست کار می‌کند.
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const body = document.body;
const LANG = body.dataset.lang ?? 'fa';
const RTL = root.dir === 'rtl';

// ───────── ظاهر شدن با اسکرول ─────────
// مثل Joisti: همه‌ی بخش‌های صفحه (برچسب، متن، عنوان سکشن، بلوک‌ها) پشت سر هم وارد می‌شوند؛
// پنهان بودن اولیه در CSS است (نه با JS) تا بخش‌های بالای صفحه هم واقعاً انیمیت شوند.
const REVEAL = '.sec-label, .lead-text, .sec-head, .sec-text, .sec-media > *';
let firstBatch = true;
const io = new IntersectionObserver((es) => {
  const vis = es.filter((e) => e.isIntersecting).sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top || x.boundingClientRect.left - y.boundingClientRect.left);
  vis.forEach((e, k) => {
    const el = e.target as HTMLElement;
    const d = (firstBatch ? .32 : 0) + Math.min(k, 8) * .085;
    el.style.setProperty('--d', `${d}s`);
    el.classList.add('in'); io.unobserve(el);
    const kids = el.classList.contains('stagger') ? Math.min(el.children.length, 12) : 0;
    setTimeout(() => { el.classList.add('done'); el.style.removeProperty('--d'); }, (d + 1.3 + kids * .08) * 1000);
  });
  if (vis.length) firstBatch = false;
}, { rootMargin: '0px 0px -5% 0px' });
$$('.sec-media > *').forEach((el) => {
  const g = getComputedStyle(el).display.includes('grid') ? el : $(':scope > .pc-grid, :scope > .dd-grid, :scope > ul', el);
  const kids = g ? Array.from(g.children).filter((k) => !(k instanceof HTMLScriptElement)) : [];
  if (g && getComputedStyle(g).display.includes('grid') && kids.length >= 2 && kids.length <= 40) {
    el.classList.add('stagger'); if (g !== el) g.classList.add('stagger-g');
    kids.forEach((k, i) => (k as HTMLElement).style.setProperty('--i', String(Math.min(i, 12))));
  }
});
if (reduced) $$(REVEAL).forEach((el) => el.classList.add('in', 'done'));
else $$(REVEAL).forEach((el) => io.observe(el));

// ───────── کپی ─────────
async function copyText(s: string) {
  try { await navigator.clipboard.writeText(s); return true; }
  catch { const ta = document.createElement('textarea'); ta.value = s; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; }
}
function flash(btn: HTMLElement) {
  btn.classList.add('done');
  const tgt = $('.tile-copy', btn) ?? (btn.matches('.chip, .btn') && !btn.querySelector('svg') ? btn : null);
  const prev = tgt?.textContent;
  if (tgt && btn.dataset.done) tgt.textContent = btn.dataset.done;
  setTimeout(() => { btn.classList.remove('done'); if (tgt && prev != null) tgt.textContent = prev; }, 1400);
}
document.addEventListener('click', async (ev) => {
  const btn = (ev.target as Element).closest<HTMLElement>('[data-copy],[data-copy-svg]');
  if (!btn) return;
  let value = btn.dataset.copy ?? '';
  if (btn.dataset.copySvg) value = await fetch(btn.dataset.copySvg).then((r) => r.text()).catch(() => btn.dataset.copySvg!);
  if (await copyText(value)) { flash(btn); if (btn.closest('.ess')) essCopied(btn); }
});

// ───────── Essentials (Joisti): اطلاعات هر مورد روی خط عنوان همان بخش ─────────
const essEl = $('#essentials');
const essHold = new WeakMap<Element, number>();
function essSet(sec: Element | null, html: string) {
  const inf = sec && $('.ess-info', sec); if (!inf) return;
  if (inf.innerHTML === html && inf.classList.contains('on') === !!html) return;
  if (!html) { inf.classList.remove('on'); return; }
  inf.classList.remove('on'); void inf.offsetWidth; inf.innerHTML = html; inf.classList.add('on');
}
function essHtml(el: HTMLElement) {
  const v = el.dataset.info ?? ''; const [n, hex] = v.split('|');
  return hex ? `<b>${escHtml(n)}</b> <bdi dir="ltr">${escHtml(hex)}</bdi>` : escHtml(v);
}
function essCopied(btn: HTMLElement) {
  const sec = btn.closest('.ess-sec'); if (!sec) return;
  essSet(sec, `<span class="ok">${SVG_CHECK}</span>${escHtml(essEl?.dataset.done ?? '')}`);
  essHold.set(sec, Date.now() + 1400);
  setTimeout(() => { if ((essHold.get(sec) ?? 0) <= Date.now()) { const h = sec.querySelector<HTMLElement>('[data-info]:hover'); essSet(sec, h ? essHtml(h) : ''); } }, 1450);
}
const SVG_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
if (essEl) {
  const enter = (e: Event) => { const el = (e.target as Element).closest<HTMLElement>('[data-info]'); if (!el) return; const sec = el.closest('.ess-sec'); if ((essHold.get(sec!) ?? 0) > Date.now()) return; essSet(sec, essHtml(el)); };
  const leave = (e: Event) => { const el = (e.target as Element).closest<HTMLElement>('[data-info]'); if (!el) return; const to = (e as PointerEvent).relatedTarget as Element | null; if (to && el.contains(to)) return; const sec = el.closest('.ess-sec'); if ((essHold.get(sec!) ?? 0) > Date.now()) return; const next = to?.closest?.('[data-info]'); if (!next || next.closest('.ess-sec') !== sec) essSet(sec, ''); };
  essEl.addEventListener('pointerover', enter); essEl.addEventListener('focusin', enter);
  essEl.addEventListener('pointerout', leave); essEl.addEventListener('focusout', leave);
}

// ───────── نشانگر لغزان سگمنت‌ها: انتخاب با حرکت نرم جابه‌جا می‌شود (Joisti) ─────────
function segIndicator(seg: HTMLElement) {
  if (seg.querySelector(':scope > .seg-ind')) return;
  const ind = document.createElement('i'); ind.className = 'seg-ind'; ind.setAttribute('aria-hidden', 'true'); seg.prepend(ind); seg.classList.add('has-ind');
  const place = () => {
    const act = seg.querySelector<HTMLElement>(':scope > [aria-pressed="true"], :scope > [aria-selected="true"]');
    if (!act || !act.offsetWidth) { ind.style.opacity = '0'; return; }
    ind.style.opacity = '1'; ind.style.width = `${act.offsetWidth}px`; ind.style.height = `${act.offsetHeight}px`;
    ind.style.transform = `translate(${act.offsetLeft}px, ${act.offsetTop}px)`;
  };
  place(); requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.add('ind-ready')));
  new MutationObserver(place).observe(seg, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected'] });
  new ResizeObserver(place).observe(seg);
}
$$('.seg, .rs-views, .mk-aspect').forEach(segIndicator);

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
    if (box.hasAttribute('data-fade')) panels.forEach((p) => { const off = p.dataset.tabPanel !== tab.dataset.tab; p.classList.toggle('off', off); p.inert = off; });
    else panels.forEach((p) => (p.hidden = p.dataset.tabPanel !== tab.dataset.tab));
    if (tab.dataset.fg) box.style.setProperty('--lc-fg', tab.dataset.fg);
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
let cueOn: HTMLElement | null = null; let cx = 0, cy = 0, tx = 0, ty = 0, cueRaf = 0;
// برچسب شیشه‌ای با تأخیر نرم دنبال نشانگر می‌آید (lerp)، نه چسبیده و خشک
const cueTick = () => {
  cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
  cue.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
  cueRaf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 || cueOn ? requestAnimationFrame(cueTick) : 0;
};
document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = (e.target as Element).closest<HTMLElement>('[data-cursor]');
  tx = e.clientX + 16; ty = e.clientY + 18;
  if (el !== cueOn) {
    if (el && !cueOn) { cx = tx; cy = ty + 6; }
    cueOn = el; cue.classList.toggle('on', !!el);
    if (el) cue.innerHTML = `<span>${el.dataset.cursor}</span>`;
  }
  if (!cueRaf && (el || cue.classList.contains('on'))) cueRaf = requestAnimationFrame(cueTick);
}, { passive: true });
document.addEventListener('pointerleave', () => { cueOn = null; cue.classList.remove('on'); });

// ───────── منحنی برند: نقطه دقیقاً روی منحنی (حل بزیه با نیوتن)، با خط زمان عمودی ─────────
function bezierAt(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx; const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t; const sy = (t: number) => ((ay * t + by) * t + cy) * t; const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => { let t = x; for (let i = 0; i < 8; i++) { const e = sx(t) - x; const d = dx(t); if (Math.abs(e) < 1e-5 || !d) break; t -= e / d; } t = Math.min(1, Math.max(0, t)); return sy(t); };
}
$$<HTMLElement>('.easing[data-bezier]').forEach((el) => {
  const [x1, y1, x2, y2] = el.dataset.bezier!.split(',').map(Number); const f = bezierAt(x1, y1, x2, y2);
  const dot = $('.ease-dot', el); const guide = $('.ease-guide', el); if (!dot || reduced) return;
  // چرخه: مکث در شروع، حرکت روی منحنی، مکث در پایان، محو و برگشت
  const T = 3600, A = 500, M = 1500, H = 900; let vis = false, t0 = 0;
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) { t0 = performance.now(); requestAnimationFrame(loop); } }, { threshold: .2 }).observe(el);
  function loop(now: number) {
    if (!vis) { dot!.classList.remove('on'); guide?.classList.remove('on'); return; }
    const t = (now - t0) % T; const p = t < A ? 0 : t < A + M ? (t - A) / M : 1;
    const y = f(p);
    dot!.style.left = `${p * 100}%`; dot!.style.top = `${(1 - y) * 100}%`;
    if (guide) guide.style.left = `${p * 100}%`;
    const on = t > 120 && t < A + M + H; dot!.classList.toggle('on', on); guide?.classList.toggle('on', on && p > 0 && p < 1);
    requestAnimationFrame(loop);
  }
});

// ───────── دموهای حرکت: نشانگر با اسکریپت، مرکز واقعی هر هدف را اندازه می‌گیرد ─────────
type Step = [string, ...any[]];
const SCRIPTS: Record<string, Step[]> = {
  button: [['move', 'btn', .62, .5, 1000], ['add', 'hov'], ['wait', 600], ['press'], ['add', 'prs'], ['wait', 170], ['rm', 'prs'], ['wait', 1100], ['out', 900], ['rm', 'hov'], ['wait', 900]],
  toggle: [['move', 'tg', .5, .5, 1000], ['wait', 250], ['press'], ['add', 'on'], ['wait', 1500], ['press'], ['rm', 'on'], ['wait', 700], ['out', 900], ['wait', 700]],
  carousel: [['move', 'next', .5, .5, 1000], ['hv', 'next'], ['wait', 200], ['press', 'next'], ['ci', 1], ['wait', 1200], ['press', 'next'], ['ci', 2], ['wait', 1100], ['unhv', 'next'], ['move', 'd0', .5, .5, 800], ['wait', 200], ['press'], ['ci', 0], ['wait', 900], ['out', 900], ['wait', 600]],
  menu: [['move', 'mb', .5, .5, 1000], ['wait', 150], ['press', 'mb'], ['add', 'open'], ['wait', 700], ['move', 'm2', .45, .5, 650], ['hv', 'm2'], ['wait', 500], ['press'], ['wait', 250], ['rm', 'open'], ['unhv', 'm2'], ['wait', 500], ['out', 900], ['wait', 700]],
  tooltip: [['move', 'ib', .5, .5, 1000], ['hv', 'ib'], ['wait', 450], ['add', 'tip'], ['wait', 1700], ['out', 800], ['unhv', 'ib'], ['rm', 'tip'], ['wait', 900]],
  modal: [['move', 'open', .5, .5, 1000], ['hv', 'open'], ['wait', 200], ['press', 'open'], ['add', 'open'], ['unhv', 'open'], ['wait', 1100], ['move', 'x', .5, .5, 850], ['hv', 'x'], ['wait', 250], ['press', 'x'], ['rm', 'open'], ['unhv', 'x'], ['wait', 600], ['out', 900], ['wait', 700]],
};
$$('[data-md]').forEach((m) => {
  let vis = false; const wake: (() => void)[] = [];
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; m.classList.toggle('run', vis && !reduced); if (vis) wake.splice(0).forEach((fn) => fn()); }, { threshold: .15 }).observe(m);
  if (reduced) return;
  const whenVisible = () => (vis ? Promise.resolve() : new Promise<void>((r) => wake.push(r)));
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  $$<HTMLElement>('[data-md-script]', m).forEach(async (fig) => {
    const steps = SCRIPTS[fig.dataset.mdScript!]; if (!steps) return;
    const stage = $('.md-stage', fig)!; const cur = $('.md-cur', stage)!;
    const T = (k: string) => $(`[data-t="${k}"]`, stage)!;
    const setPos = (x: number, y: number, ms: number) => { cur.style.setProperty('--mv', `${ms}ms`); cur.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
    const outPt = () => { const w = stage.clientWidth, h = stage.clientHeight; return [RTL ? w * .14 : w * .86, h * 1.08] as const; };
    // fx از «شروع خط» حساب می‌شود؛ در RTL قرینه
    const target = (k: string, fx: number, fy: number) => { const r = T(k).getBoundingClientRect(), s = stage.getBoundingClientRect(); const sc = s.width / stage.offsetWidth || 1; return [(r.left - s.left + r.width * (RTL ? 1 - fx : fx)) / sc - stage.clientLeft, (r.top - s.top + r.height * fy) / sc - stage.clientTop] as const; };
    { const [x, y] = outPt(); setPos(x, y, 0); }
    await sleep(Math.random() * 600);
    for (;;) {
      await whenVisible();
      { const [x, y] = outPt(); setPos(x, y, 0); }
      stage.className = 'md-stage'; stage.style.removeProperty('--ci'); $$('.md-dots i', stage).forEach((d, i) => d.classList.toggle('on', i === 0));
      await sleep(400);
      for (const [op, a1, a2, a3, a4] of steps) {
        if (op === 'move') { cur.classList.add('show'); const [x, y] = target(a1, a2, a3); setPos(x, y, a4); await sleep(a4); }
        else if (op === 'out') { const [x, y] = outPt(); setPos(x, y, a1); cur.classList.remove('show'); await sleep(a1); }
        else if (op === 'wait') await sleep(a1);
        else if (op === 'add') stage.classList.add(a1);
        else if (op === 'rm') stage.classList.remove(a1);
        else if (op === 'hv') T(a1).classList.add('hv');
        else if (op === 'unhv') T(a1).classList.remove('hv');
        else if (op === 'ci') { stage.style.setProperty('--ci', String(a1)); $$('.md-dots i', stage).forEach((d, i) => d.classList.toggle('on', i === a1)); }
        else if (op === 'press') {
          cur.classList.add('down'); cur.classList.remove('ring'); void cur.offsetWidth; cur.classList.add('ring');
          if (a1) T(a1).classList.add('pr');
          await sleep(150); cur.classList.remove('down'); if (a1) T(a1).classList.remove('pr');
        }
      }
    }
  });
});

// ───────── منابع (Joisti): فهرست/شبکه، پوشه‌ها (?f=)، تیک انتخاب و دانلود موارد انتخابی، نمایشگر فایل ─────────
$$('[data-rs]').forEach((r) => {
  const panels = $$<HTMLElement>('[data-rs-panel]', r);
  const crumbs = $('[data-rs-crumbs]', r)!; const titleEl = $('[data-rs-title-el]', r)!; const rootTitle = titleEl.textContent ?? '';
  const dlBtn = $<HTMLAnchorElement>('[data-rs-dl]', r)!; const dlLabel = $('[data-rs-dl-label]', r)!; const ckAll = $<HTMLButtonElement>('[data-rs-ckall]', r)!;
  const T = (k: string, n = 0, i = 0) => (r.dataset[k] ?? '').replace('{n}', LANG === 'fa' ? n.toLocaleString('fa-IR') : String(n)).replace('{i}', LANG === 'fa' ? i.toLocaleString('fa-IR') : String(i));
  let cur = panels[0];
  const rows = () => $$<HTMLElement>(':scope > .rs-row', cur);
  const selected = () => rows().filter((x) => x.classList.contains('sel'));
  const sync = () => {
    const n = selected().length, all = rows().length;
    r.classList.toggle('has-sel', n > 0);
    ckAll.setAttribute('aria-checked', n === 0 ? 'false' : n === all ? 'true' : 'mixed');
    dlLabel.textContent = n === 0 ? T('tAll') : n === 1 ? T('tOne') : T('tN', n);
    dlBtn.href = n ? '#' : cur.dataset.rsAll!;
    if (n) dlBtn.removeAttribute('download'); else dlBtn.setAttribute('download', '');
  };
  const setSel = (row: HTMLElement, on: boolean) => { row.classList.toggle('sel', on); $('.rs-ck', row)!.setAttribute('aria-checked', String(on)); };
  r.addEventListener('click', (e) => {
    const ck = (e.target as Element).closest<HTMLElement>('.rs-ck');
    if (!ck) return;
    if (ck === ckAll) { const on = selected().length === 0; rows().forEach((x) => setSel(x, on)); }
    else { const row = ck.closest<HTMLElement>('.rs-row')!; setSel(row, !row.classList.contains('sel')); }
    sync();
  });
  $('[data-rs-desel]', r)!.addEventListener('click', () => { rows().forEach((x) => setSel(x, false)); sync(); });
  // نمای فهرست/شبکه
  const setView = (v: string) => { r.dataset.view = v; $$('[data-rs-view]', r).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rsView === v))); try { localStorage.setItem('rs-view', v); } catch {} };
  $$<HTMLButtonElement>('[data-rs-view]', r).forEach((b) => b.addEventListener('click', () => { if (r.dataset.view === b.dataset.rsView) return; setView(b.dataset.rsView!); cur.classList.remove('swap'); void cur.offsetWidth; cur.classList.add('swap'); }));
  try { const v = localStorage.getItem('rs-view'); if (v) setView(v); } catch {}
  // پوشه‌ها
  const open = (f: string, push = true) => {
    rows().forEach((x) => setSel(x, false));
    const p = panels.find((x) => x.dataset.rsPanel === f) ?? panels[0];
    panels.forEach((x) => (x.hidden = x !== p)); cur = p;
    const name = p.dataset.rsTitle;
    crumbs.hidden = !name; titleEl.textContent = name ?? rootTitle;
    if (name) r.dataset.folder = p.dataset.rsPanel; else delete r.dataset.folder;
    if (push) { const u = new URL(location.href); if (name) u.searchParams.set('f', p.dataset.rsPanel!); else u.searchParams.delete('f'); history.replaceState(null, '', u); }
    p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap');
    sync();
  };
  r.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-rs-open]'); if (b) { open(b.dataset.rsOpen!); if (r.getBoundingClientRect().top < 0) r.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); } });
  $('[data-rs-root]', r)?.addEventListener('click', () => open(''));
  const f0 = new URL(location.href).searchParams.get('f'); if (f0) open(f0, false); else sync();
  // دانلود موارد انتخابی: یکی مستقیم، چندتا در یک زیپ (fflate فقط همین‌جا بار می‌شود)
  const save = (blob: Blob, name: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  dlBtn.addEventListener('click', async (e) => {
    const sel = selected(); if (!sel.length) return;
    e.preventDefault();
    if (sel.length === 1) {
      const x = sel[0];
      if (x.dataset.dlType === 'link') { window.open(x.dataset.dl, '_blank', 'noopener'); return; }
      const a = document.createElement('a'); a.href = x.dataset.dl!; a.download = ''; document.body.append(a); a.click(); a.remove(); return;
    }
    dlBtn.classList.add('busy'); const prevLabel = dlLabel.textContent; dlLabel.textContent = T('tWait');
    try {
      const { zipSync, unzipSync, strToU8 } = await import('fflate');
      const out: Record<string, Uint8Array> = {}; const links: string[] = [];
      for (const x of sel) {
        if (x.dataset.dlType === 'link') { links.push(`${x.dataset.dlName}\t${x.dataset.dl}`); continue; }
        const buf = new Uint8Array(await fetch(x.dataset.dl!).then((res) => res.arrayBuffer()));
        if (x.dataset.dlType === 'zip') Object.assign(out, unzipSync(buf)); else out[x.dataset.dlName!] = buf;
      }
      if (links.length) out[`${T('tFonts')}.txt`] = strToU8(links.join('\n') + '\n');
      save(new Blob([zipSync(out, { level: 6 }) as BlobPart], { type: 'application/zip' }), `${r.dataset.brand}-${cur.dataset.rsPanel || 'resources'}-${sel.length}.zip`);
    } finally { dlBtn.classList.remove('busy'); dlLabel.textContent = prevLabel; }
  });
  // نمایشگر فایل
  const viewer = $('[data-rs-viewer]', r)!; const stage = $('[data-rsv-stage]', viewer)!;
  let list: HTMLElement[] = []; let at = 0; let back: HTMLElement | null = null;
  const show = async (i: number) => {
    at = (i + list.length) % list.length; const x = list[at];
    const name = x.dataset.fname ?? ''; const dot = name.lastIndexOf('.');
    $('[data-rsv-name]', viewer)!.textContent = dot > 0 ? name.slice(0, dot) : name;
    $('[data-rsv-ext]', viewer)!.textContent = dot > 0 ? name.slice(dot + 1).toUpperCase() : '';
    $('[data-rsv-info]', viewer)!.textContent = [x.dataset.fsize, list.length > 1 ? T('tOf', list.length, at + 1) : ''].filter(Boolean).join(' · ');
    $<HTMLAnchorElement>('[data-rsv-dl]', viewer)!.href = x.dataset.src!;
    $$<HTMLButtonElement>('[data-rsv-step]', viewer).forEach((b) => (b.hidden = list.length < 2));
    const card = document.createElement('div'); card.className = 'rsv-card' + (x.dataset.light != null ? ' light' : '');
    if (x.dataset.text != null) { const pre = document.createElement('pre'); pre.dir = 'auto'; pre.textContent = await fetch(x.dataset.src!).then((res) => res.text()).catch(() => ''); card.append(pre); }
    else { const im = new Image(); im.src = x.dataset.src!; im.alt = name; if (/\.(jpe?g|png|webp)$/i.test(name)) card.classList.add('photo'); card.append(im); }
    stage.replaceChildren(card);
  };
  const close = () => { if (viewer.hidden) return; viewer.classList.add('out'); setTimeout(() => { viewer.hidden = true; viewer.classList.remove('out'); stage.replaceChildren(); back?.focus(); }, 280); root.classList.remove('sheet-open'); };
  r.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-rs-look]'); if (!b) return;
    const row = b.closest<HTMLElement>('.rs-row')!; list = rows().filter((x) => x.dataset.src); back = b;
    viewer.hidden = false; show(list.indexOf(row)); $<HTMLElement>('[data-rsv-close]', viewer)!.focus();
  });
  $('[data-rsv-close]', viewer)!.addEventListener('click', close);
  viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target === stage) close(); });
  $$<HTMLButtonElement>('[data-rsv-step]', viewer).forEach((b) => b.addEventListener('click', () => show(at + +b.dataset.rsvStep!)));
  document.addEventListener('keydown', (e) => {
    if (viewer.hidden) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') show(at + ((e.key === 'ArrowRight') !== RTL ? 1 : -1));
  }, true);
});

// ───────── اسلایدر گرید چیدمان (Joisti): لغزش افقی نرم، شماره‌ها، فلش‌ها، کشیدن ─────────
$$('[data-lgs]').forEach((g) => {
  const track = $('.lgs-track', g)!; const slides = $$('.lgs-slide', g);
  const prev = $<HTMLButtonElement>('.lgs-prev', g)!; const next = $<HTMLButtonElement>('.lgs-next', g)!;
  const dots = $$<HTMLButtonElement>('[data-lgs-go]', g); let at = 0;
  const go = (i: number) => {
    at = Math.max(0, Math.min(slides.length - 1, i));
    track.style.transform = `translateX(${(RTL ? 1 : -1) * at * 100}%)`;
    slides.forEach((s, k) => { s.inert = k !== at; s.classList.toggle('on', k === at); });
    dots.forEach((d, k) => d.toggleAttribute('aria-current', k === at));
    prev.hidden = at === 0; next.hidden = at === slides.length - 1;
  };
  slides[0]?.classList.add('on');
  $$<HTMLButtonElement>('[data-lgs-step]', g).forEach((b) => b.addEventListener('click', () => go(at + +b.dataset.lgsStep!)));
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  g.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(at + ((e.key === 'ArrowRight') !== RTL ? 1 : -1)); } });
  let x0 = 0, y0 = 0, down = false;
  const view = $('.lgs-view', g)!;
  view.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button')) return; down = true; x0 = e.clientX; y0 = e.clientY; });
  view.addEventListener('pointerup', (e) => { if (!down) return; down = false; const dx = e.clientX - x0; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - y0)) go(at + ((dx < 0) !== RTL ? 1 : -1)); });
  view.addEventListener('pointercancel', () => { down = false; });
});

// ───────── سایدبار، کشوی Essentials، اسکریم ─────────
const side = $('#sidebar'); const ess = $('#essentials'); const scrim = $('[data-scrim]');
const essBtn = $('[data-ess-open]'); const sideOpen = $('[data-side-open]');
const mobile = () => matchMedia('(max-width: 960px)').matches;
function closeDrawers() {
  side?.classList.remove('open'); sideOpen?.setAttribute('aria-expanded', 'false'); root.classList.remove('sheet-open');
  if (ess) { ess.classList.remove('open'); ess.inert = true; } essBtn?.setAttribute('aria-expanded', 'false');
  scrim?.classList.remove('on');
}
function essSetOpen(open: boolean, focus = false) {
  if (!ess || !essBtn) return;
  if (open) { if (side?.classList.contains('open')) closeDrawers(); ess.classList.add('open'); ess.inert = false; essBtn.setAttribute('aria-expanded', 'true'); if (focus) ess.focus({ preventScroll: true }); }
  else { ess.classList.remove('open'); ess.inert = true; essBtn.setAttribute('aria-expanded', 'false'); }
}
essBtn?.addEventListener('click', (e) => {
  // کلیکی که بلافاصله بعد از باز شدن با هاور می‌آید نباید پنل را ببندد
  if (Date.now() - essHoverAt < 450 && ess!.classList.contains('open')) return;
  essSetOpen(!ess!.classList.contains('open'), (e as PointerEvent).detail === 0);
});
// Joisti: با نزدیک شدن نشانگر به زبانه باز و با دور شدن از پنل بسته می‌شود (فقط روی دستگاه‌های دارای ماوس)
let essHoverAt = 0; let essT = 0;
if (ess && essBtn && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const arm = (fn: () => void, ms: number) => { clearTimeout(essT); essT = window.setTimeout(fn, ms); };
  essBtn.addEventListener('pointerenter', () => arm(() => { if (!ess.classList.contains('open')) { essHoverAt = Date.now(); essSetOpen(true); } }, 70));
  essBtn.addEventListener('pointerleave', () => { if (!ess.classList.contains('open')) clearTimeout(essT); });
  ess.addEventListener('pointerenter', () => clearTimeout(essT));
  ess.addEventListener('pointerleave', (e) => {
    if ((e.relatedTarget as Element | null)?.closest?.('[data-ess-open]')) return;
    if (ess.contains(document.activeElement) && document.activeElement !== ess && (document.activeElement as HTMLElement).matches(':focus-visible')) return;
    arm(() => essSetOpen(false), 320);
  });
}
// پنل ضروری‌ها مثل Joisti اسکریم ندارد؛ با کلیک بیرون یا Esc بسته می‌شود
document.addEventListener('pointerdown', (e) => {
  if (!ess?.classList.contains('open')) return;
  const tg = e.target as Element;
  if (!tg.closest('#essentials, [data-ess-open]')) { ess.classList.remove('open'); ess.inert = true; essBtn?.setAttribute('aria-expanded', 'false'); }
});
sideOpen?.addEventListener('click', () => {
  if (!mobile() && root.classList.contains('side-hidden')) { setSideHidden(false); return; }
  const open = !side!.classList.contains('open'); closeDrawers();
  if (open) { side!.classList.add('open'); scrim?.classList.add('on'); sideOpen.setAttribute('aria-expanded', 'true'); }
  root.classList.toggle('sheet-open', open && mobile());
});
// بعد از پایان حرکت سایدبار، یک resize می‌فرستیم تا دیترها و اسلایدرها با عرض تازه دوباره رسم شوند
// (در طول حرکت چیزی دوباره رسم نمی‌شود تا لگ نداشته باشد)
const mainEl = $('main');
mainEl?.addEventListener('transitionend', (e) => { if (e.target === mainEl && e.propertyName.startsWith('margin')) dispatchEvent(new Event('resize')); });
function setSideHidden(h: boolean) {
  root.classList.toggle('side-hidden', h);
  try { localStorage.setItem('side-hidden', h ? '1' : '0'); } catch { /* حالت خصوصی */ }
}
$$('[data-side-toggle]').forEach((b) => b.addEventListener('click', () => { if (mobile()) closeDrawers(); else setSideHidden(!root.classList.contains('side-hidden')); }));
scrim?.addEventListener('click', closeDrawers);
side?.addEventListener('click', (e) => { if (mobile() && (e.target as Element).closest('a[href^="#"]')) closeDrawers(); });
// آکاردئون بخش‌های هر فصل (سایدبار موبایل، مثل Joisti)
$$<HTMLButtonElement>('[data-ch-more]').forEach((b) => b.addEventListener('click', () => {
  const li = b.closest('li')!; const w = $<HTMLElement>('.sub-wrap', li);
  const open = !li.classList.contains('open');
  li.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); if (w) w.inert = !open;
}));

// ───────── جست‌وجو (Joisti): پنل شیشه‌ای، گروه‌ها، ارتفاع نرم ─────────
type Entry = { c: string; ct: string; s?: string; st?: string; x: string; u: string };
const search = $('[data-search]'); const sBox = $('[data-search-box]'); const sInput = $<HTMLInputElement>('[data-search-input]'); const sRes = $('[data-search-results]'); const sScroll = $('[data-search-scroll]');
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
  if (i < 0) return escHtml(text.slice(0, 90));
  const a = Math.max(0, i - 24);
  return (a ? '…' : '') + escHtml(text.slice(a, i + 80));
}
type Sug = { g: Record<string, string>; colors: { n: string; hex: string; u: string; r: string }[]; fonts: { n: string; css: string; s: string; u: string; c: string }[]; downloads: { n: string; u: string; c: string; x?: number }[] };
let sug: Sug | null = null;
try { sug = JSON.parse($('[data-search-suggest]')?.textContent ?? 'null'); } catch { sug = null; }
const I = {
  dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v13M6.5 12.5 12 18l5.5-5.5"/></svg>',
  go: `<svg viewBox="0 0 24 24" aria-hidden="true"${RTL ? ' style="transform:scaleX(-1)"' : ''}><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
};
const grp = (title: string, items: string[]) => (items.length ? `<li class="sg" role="presentation">${escHtml(title)}</li>${items.join('')}` : '');
const srow = (o: { u: string; ic: string; t: string; sub?: string; end?: string; attrs?: string }) =>
  `<li><a class="s-row" href="${o.u}"${o.attrs ?? ''}><span class="s-ic">${o.ic}</span><span class="s-t">${escHtml(o.t)}</span>${o.sub ? `<span class="s-sub">${o.sub}</span>` : ''}${o.end ? `<em>${escHtml(o.end)}</em>` : ''}</a></li>`;
const colRow = (c: Sug['colors'][number]) => srow({ u: c.u, ic: `<i class="s-dot" style="--sw:${c.hex}"></i>`, t: c.n, sub: `<bdi dir="ltr">${c.hex}</bdi>` });
const fontRow = (f: Sug['fonts'][number]) => srow({ u: f.u, ic: `<span class="s-aa">${f.s === 'اب' ? 'آب' : 'Aa'}</span>`, t: f.n, end: f.c });
const dlRow = (d: Sug['downloads'][number]) => srow({ u: d.u, ic: I.dl, t: d.n, end: d.c, attrs: d.x ? ' target="_blank" rel="noopener"' : '' });
function suggestions() {
  if (!sug) return '';
  return grp(sug.g.colors, sug.colors.filter((c) => c.r !== 'neutral').slice(0, 4).map(colRow)) + grp(sug.g.fonts, sug.fonts.map(fontRow)) + grp(sug.g.downloads, sug.downloads.map(dlRow));
}
// ارتفاع پنل با تغییر نتیجه‌ها نرم عوض می‌شود (Joisti)
function setResults(html: string) {
  if (!sBox || !sRes) return;
  const from = sBox.offsetHeight;
  sRes.innerHTML = html; sel = 0; mark();
  if (reduced || search!.hidden) return;
  const to = sBox.offsetHeight;
  if (Math.abs(to - from) > 2) sBox.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 380, easing: 'cubic-bezier(.2,0,0,1)' });
}
async function runSearch() {
  const q = norm(sInput!.value.trim());
  if (!q) { setResults(suggestions()); return; }
  const idx = await loadIndex();
  const words = q.split(/\s+/);
  const hits = idx.map((e) => {
    const ct = norm(e.ct), st = norm(e.st ?? ''), x = norm(e.x); const all = `${ct} ${st} ${x}`;
    if (!words.every((w) => all.includes(w))) return null;
    const head = words.every((w) => `${ct} ${st}`.includes(w));
    return { e, head, score: words.reduce((s, w) => s + (st.includes(w) ? 6 : 0) + (ct.includes(w) ? 4 : 0) + Math.min(3, x.split(w).length - 1), 0) };
  }).filter(Boolean).sort((a, b) => b!.score - a!.score) as { e: Entry; head: boolean }[];
  const chapters = idx.filter((e) => !e.s && words.every((w) => norm(e.ct).includes(w)));
  const secRow = ({ e }: { e: Entry }) => srow({ u: e.u, ic: I.go, t: e.st ?? e.ct, sub: e.st && words.some((w) => norm(e.st!).includes(w)) ? '' : snippet(e.st && e.x.startsWith(e.st) ? e.x.slice(e.st.length).trim() : e.x, words[0]), end: e.ct });
  const rest = hits.filter((h) => h.e.s).slice(0, 12);
  const dls = (sug?.downloads ?? []).filter((d) => words.every((w) => norm(d.n).includes(w)));
  const cols = (sug?.colors ?? []).filter((c) => words.every((w) => norm(`${c.n} ${c.hex}`).includes(w)));
  const fonts = (sug?.fonts ?? []).filter((f) => words.every((w) => norm(f.n).includes(w)));
  setResults(grp(sug?.g.colors ?? '', cols.map(colRow)) + grp(sug?.g.fonts ?? '', fonts.map(fontRow)) + grp(sug?.g.downloads ?? '', dls.map(dlRow))
    + grp(sug?.g.sections ?? '', chapters.slice(0, 4).map((e) => srow({ u: e.u, ic: I.go, t: e.ct }))) + grp(sug?.g.guide ?? '', rest.map(secRow)));
}
function mark() { $$<HTMLAnchorElement>('a', sRes!).forEach((l, i) => l.setAttribute('aria-selected', String(i === sel))); }
function openSearch() {
  if (!search) return; lastFocus = document.activeElement as HTMLElement;
  closeDrawers(); search.hidden = false; search.classList.remove('out'); sInput!.value = ''; runSearch(); sInput!.focus(); loadIndex();
}
function closeSearch() {
  if (!search || search.hidden || search.classList.contains('out')) return;
  if (reduced) { search.hidden = true; lastFocus?.focus(); return; }
  search.classList.add('out'); setTimeout(() => { search.hidden = true; search.classList.remove('out'); lastFocus?.focus(); }, 220);
}
$$('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
$('[data-search-close]')?.addEventListener('click', (e) => { e.preventDefault(); closeSearch(); });
search?.addEventListener('click', (e) => { if (e.target === search) closeSearch(); });
sInput?.addEventListener('input', runSearch);
sRes?.addEventListener('pointermove', (e) => { const a = (e.target as Element).closest('a'); if (!a) return; const links = $$<HTMLAnchorElement>('a', sRes); const i = links.indexOf(a as HTMLAnchorElement); if (i !== sel && i >= 0) { sel = i; mark(); } });
sInput?.addEventListener('keydown', (e) => {
  const links = $$<HTMLAnchorElement>('a', sRes!);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault(); if (!links.length) return;
    sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    mark(); links[sel].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter' && links[sel]) { e.preventDefault(); links[sel].click(); }
});
sRes?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) closeSearch(); });
void sScroll;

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

// ───────── سازنده‌ی پترن دیتر (Joisti): منوی سفارشی، قاب گرد با تغییر نسبت نرم، تمام‌صفحه ─────────
$$('[data-maker]').forEach((m) => {
  const cv = $<HTMLCanvasElement>('.mk-canvas', m)!; const ctx = cv.getContext('2d')!;
  const stage = $('.mk-stage', m)!; const frame = $('.mk-frame', m)!;
  const swirl = $<HTMLInputElement>('[data-mk-swirl]', m)!; const dens = $<HTMLInputElement>('[data-mk-density]', m)!;
  const file = $<HTMLInputElement>('[data-mk-file]', m)!;
  let srcMode = 'flow';
  let colors = ($('[data-mk-pair][aria-pressed="true"]', m)?.dataset.mkPair ?? '#000000,#ffffff').split(',').map(hexRgb);
  let aspect = $('[data-mk-aspect][aria-pressed="true"]', m)?.dataset.mkAspect ?? '4/5';
  let seed = 3; let photo: HTMLImageElement | null = null;
  const ratio = () => { const [a, b] = aspect.split('/').map(Number); return a / b; };
  const dims = (across: number) => { const [a, b] = aspect.split('/').map(Number); return [across, Math.max(4, Math.round(across * b / a))]; };
  function lumFor(w: number, h: number) {
    if (srcMode !== 'file' || !photo) return null;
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
  // اندازه‌ی قاب: بزرگ‌ترین مستطیل با این نسبت داخل صحنه؛ با ترنزیشن CSS نرم عوض می‌شود
  const fit = () => {
    const cs = getComputedStyle(stage); const W = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); const H = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const r = ratio(); let w = W, h = W / r; if (h > H) { h = H; w = H * r; }
    frame.style.width = `${Math.floor(w)}px`; frame.style.height = `${Math.floor(h)}px`;
  };
  const draw = () => render(cv, +dens.value);
  new ResizeObserver(fit).observe(stage);
  const nm = $('[data-mk-name]', m);
  $('[data-mk-expand]', m)?.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen?.(); });
  document.addEventListener('fullscreenchange', () => requestAnimationFrame(fit));
  swirl.addEventListener('input', draw); dens.addEventListener('input', draw);
  $$<HTMLButtonElement>('[data-mk-pair]', m).forEach((b) => b.addEventListener('click', () => {
    $$('[data-mk-pair]', m).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); colors = b.dataset.mkPair!.split(',').map(hexRgb);
    if (nm) { nm.classList.remove('sw'); void nm.offsetWidth; nm.textContent = b.dataset.name ?? ''; nm.classList.add('sw'); }
    draw();
  }));
  $$<HTMLButtonElement>('[data-mk-aspect]', m).forEach((b) => b.addEventListener('click', () => { $$('[data-mk-aspect]', m).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); aspect = b.dataset.mkAspect!; draw(); fit(); }));
  $('[data-mk-shuffle]', m)?.addEventListener('click', () => { seed = Math.floor(Math.random() * 9999); frame.classList.remove('flash'); void frame.offsetWidth; frame.classList.add('flash'); draw(); });
  // منوی سفارشی «تصویر»
  const dd = $('[data-mk-dd]', m)!; const ddBtn = $<HTMLButtonElement>('[data-mk-dd-btn]', dd)!; const pop = $('[data-mk-pop]', dd)!; const ddVal = $('[data-mk-dd-val]', dd)!;
  const opts = $$<HTMLElement>('[role="option"]', pop);
  const setOpen = (o: boolean) => { dd.classList.toggle('open', o); ddBtn.setAttribute('aria-expanded', String(o)); if (o) (opts.find((x) => x.getAttribute('aria-selected') === 'true') ?? opts[0]).focus(); };
  const choose = (opt: HTMLElement) => {
    const v = opt.dataset.v!; setOpen(false); ddBtn.focus();
    if (v === 'file') { file.click(); return; }
    srcMode = v; opts.forEach((x) => x.setAttribute('aria-selected', String(x === opt))); ddVal.textContent = opt.textContent; draw();
  };
  ddBtn.addEventListener('click', () => setOpen(!dd.classList.contains('open')));
  pop.addEventListener('click', (e) => { const o = (e.target as Element).closest<HTMLElement>('[role="option"]'); if (o) choose(o); });
  pop.addEventListener('keydown', (e) => {
    const i = opts.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length].focus(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i >= 0) choose(opts[i]); }
    else if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); ddBtn.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  });
  document.addEventListener('pointerdown', (e) => { if (dd.classList.contains('open') && !dd.contains(e.target as Node)) setOpen(false); });
  file.addEventListener('change', () => {
    const f = file.files?.[0]; if (!f) return;
    const im = new Image(); im.onload = () => { photo = im; srcMode = 'file'; const o = opts.find((x) => x.dataset.v === 'file')!; opts.forEach((x) => x.setAttribute('aria-selected', String(x === o))); ddVal.textContent = f.name; draw(); }; im.src = URL.createObjectURL(f);
  });
  $('[data-mk-download]', m)?.addEventListener('click', () => {
    const small = document.createElement('canvas'); render(small, +dens.value);
    const scale = Math.max(1, Math.floor(2400 / small.width));
    const out = document.createElement('canvas'); out.width = small.width * scale; out.height = small.height * scale;
    const o = out.getContext('2d')!; o.imageSmoothingEnabled = false; o.drawImage(small, 0, 0, out.width, out.height);
    const a = document.createElement('a'); a.download = `${body.dataset.brand}-pattern-${seed}.png`; a.href = out.toDataURL('image/png'); a.click();
  });
  ctx.imageSmoothingEnabled = false; draw(); fit(); requestAnimationFrame(() => frame.classList.add('ready'));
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

// ───────── صدا: سه واژه‌ی قابل کلیک (Joisti) ─────────
$$('[data-voice]').forEach((v) => {
  const tabs = $$<HTMLButtonElement>('.vc-w', v); const panels = $$('.vc-panel', v);
  const pick = (k: number, focus = false) => {
    tabs.forEach((t, j) => { const on = j === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; panels[j]?.classList.toggle('on', on); });
    if (focus) tabs[k].focus();
  };
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => pick(k));
    t.addEventListener('keydown', (e) => {
      const fwd = RTL ? 'ArrowLeft' : 'ArrowRight'; const back = RTL ? 'ArrowRight' : 'ArrowLeft';
      const n = e.key === fwd ? k + 1 : e.key === back ? k - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
      if (n == null) return; e.preventDefault(); pick((n + tabs.length) % tabs.length, true);
    });
  });
});
