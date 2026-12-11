// بلوک‌های داده‌محور: داده را با شناسه از brand.yaml می‌گیرند و HTML می‌سازند.
// بلوک‌هایی که محتوای Markdown دارند (do-dont، values، principles، gallery، ...) در markdown.ts ساختار می‌گیرند.
import fs from 'node:fs';
import path from 'node:path';
import type { Brand, Color } from './brand';
import { BRANDS_DIR, color, contrast, font, fontSource, fontStack, hexToRgb, linearRgb, logoFile, rgbToCmykApprox, themeHex, tx } from './brand';
import { esc, formatDate, num, t, type Lang } from './i18n';
import { folderZip, kitFolders } from './kit';
import { buildBrandMd } from './brandmd';
import { assetUrl } from './paths';
import { ia, iaDl, iaNe, SVG } from './icons';

type Attrs = Record<string, string | undefined>;
type Ctx = { b: Brand; l: Lang; a: Attrs };
const list = (s?: string) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : null);
const ph = (l: Lang, on?: boolean) => (on ? `<span class="badge badge-placeholder" title="${esc(t(l, 'placeholderNote'))}">${t(l, 'placeholder')}</span>` : '');
const prop = (l: Lang, on?: boolean) => (on ? `<span class="badge badge-proposal" title="${esc(t(l, 'proposalNote'))}">${t(l, 'proposal')}</span>` : '');
const ltr = (s: string) => `<span dir="ltr" class="mono">${esc(s)}</span>`;
const pct = (l: Lang, v: number) => (l === 'fa' ? `${num(l, v)}٪` : `${v}%`);
const fgOn = (hex: string) => (contrast(hex, '#FFFFFF') > contrast(hex, '#0A0F11') ? '#FFFFFF' : '#0A0F11');
const ICON = {
  dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
const copyBtn = (value: string, l: Lang, label?: string, cls = 'chip') =>
  `<button type="button" class="${cls}" data-copy="${esc(value)}" data-done="${esc(t(l, 'copied'))}">${label ?? esc(t(l, 'copy'))}</button>`;
const CP = `<span class="cp" aria-hidden="true">${SVG.copy}${SVG.check}</span>`;
const cname = (b: Brand, l: Lang, id: string) => tx(color(b, id).name, l);
const glyph = (l: Lang) => (l === 'fa' ? 'آب' : 'Aa');

// ───────────────────────────── رنگ ─────────────────────────────
function colorVals(c: Color) {
  const rgb = hexToRgb(c.hex); const cmyk = c.cmyk ?? rgbToCmykApprox(rgb);
  return { hex: c.hex.toUpperCase(), rgb: rgb.join(' '), cmyk: cmyk.join(' ') + (c.cmyk ? '' : ' ~') };
}
function tile(b: Brand, l: Lang, c: Color, cls = '') {
  const v = colorVals(c);
  return `<button type="button" class="tile ${cls}" style="--sw:${c.hex};--fg:${fgOn(c.hex)};--w:${Math.max(c.usage ?? 0.05, 0.05)}" data-copy="${v.hex}" data-hex="${v.hex}" data-rgb="${v.rgb}" data-cmyk="${v.cmyk}" data-done="${esc(t(l, 'copied'))}">
    <span class="tile-name">${esc(tx(c.name, l))}${prop(l, c.placeholder)}</span>
    <span class="tile-val"><code dir="ltr" data-val>${v.hex}</code><span class="tile-copy">${t(l, 'copy')}</span></span></button>`;
}
function colorPalette({ b, l, a }: Ctx) {
  const ids = list(a.colors);
  const cs = ids ? ids.map((id) => color(b, id)) : [...b.tokens.colors];
  const sorted = [...cs].sort((x, y) => (y.usage ?? 0) - (x.usage ?? 0));
  const hero = sorted[0];
  const brandCols = cs.filter((c) => c !== hero && c.role !== 'neutral');
  const neutral = cs.filter((c) => c !== hero && c.role === 'neutral');
  return `<div class="blk palette" data-palette>
    <div class="blk-bar"><div class="seg" role="group" aria-label="format">${['hex', 'rgb', 'cmyk'].map((k, i) => `<button type="button" data-fmt-btn="${k}" aria-pressed="${i === 0}">${k.toUpperCase()}</button>`).join('')}</div></div>
    <div class="pal-grid">${tile(b, l, hero, 'tile-hero')}
      <div class="pal-col">${brandCols.map((c) => tile(b, l, c)).join('')}</div>
      ${neutral.length ? `<div class="pal-col">${neutral.map((c) => tile(b, l, c)).join('')}</div>` : ''}</div>
    <p class="blk-note">${l === 'fa' ? 'روی هر کاشی بزن تا مقدارش کپی شود. CMYK با «~» تقریبی است؛ قبل از چاپ نمونه‌ی چاپی بگیر.' : 'Click a tile to copy its value. CMYK marked “~” is approximate; proof before printing.'}</p></div>`;
}

function colorUsage({ b, l, a }: Ctx) {
  const cs = b.tokens.colors.filter((c) => c.usage).sort((x, y) => (y.usage ?? 0) - (x.usage ?? 0));
  const total = cs.reduce((s, c) => s + (c.usage ?? 0), 0) || 1;
  const lead = Math.max(1, Math.min(3, parseInt(a.lead ?? '2')));
  const big = cs.slice(0, lead); const rest = cs.slice(lead);
  const restP = rest.reduce((s, c) => s + (c.usage ?? 0), 0);
  const P = (v: number) => Math.round((v / total) * 100);
  const half = Math.ceil(rest.length / 2);
  return `<figure class="blk usage">
    <div class="us-row">${big.map((c) => `<div class="us-cell" style="flex:${c.usage}"><div class="us-sw" style="background:${c.hex}"></div><figcaption><span>${esc(tx(c.name, l))}</span><b>${pct(l, P(c.usage!))}</b></figcaption></div>`).join('')}
      ${rest.length ? `<div class="us-cell" style="flex:${restP}"><div class="us-sw us-mosaic"><div>${rest.slice(0, half).map((c) => `<i style="background:${c.hex}" title="${esc(tx(c.name, l))}"></i>`).join('')}</div><div>${rest.slice(half).map((c) => `<i style="background:${c.hex}" title="${esc(tx(c.name, l))}"></i>`).join('')}</div></div><figcaption><span>${t(l, 'rest')} · ${num(l, rest.length)} ${t(l, 'colorsCount')}</span><b>${pct(l, P(restP))}</b></figcaption></div>` : ''}</div></figure>`;
}

function markOf(b: Brand) {
  const sym = b.tokens.logos.find((x) => x.id === 'symbol') ?? b.tokens.logos[0];
  return assetUrl(b.brand.id, logoFile(sym, sym.variants?.[0]?.color));
}
function combo(b: Brand, l: Lang, bg: Color, f1: Color, f2: Color | undefined, bad = false) {
  const r = contrast(f1.hex, bg.hex);
  const cap = f2 ? (l === 'fa' ? `${tx(f1.name, l)} و ${tx(f2.name, l)} روی ${tx(bg.name, l)}` : `${tx(f1.name, l)} and ${tx(f2.name, l)} on ${tx(bg.name, l)}`)
                 : (l === 'fa' ? `${tx(f1.name, l)} روی ${tx(bg.name, l)}` : `${tx(f1.name, l)} on ${tx(bg.name, l)}`);
  // مثل Joisti: نشانه‌ی برند در یک یا دو رنگ روی دایره‌ی رنگ زمینه؛ نسبت کنتراست در راهنمای شناور
  const m = `--m:url('${markOf(b)}')`;
  return `<figure class="cb${bad ? ' cb-bad' : ''}" title="${esc(cap)} · ${num(l, r.toFixed(1))}:1"><div class="cb-disc${f2 ? ' two' : ''}" style="background:${bg.hex}"><i class="cb-mark" style="background:${f1.hex};${m}"></i>${f2 ? `<i class="cb-mark" style="background:${f2.hex};${m}"></i>` : ''}</div>
    <figcaption>${esc(cap)}</figcaption></figure>`;
}
function colorCombos({ b, l, a }: Ctx) {
  const cs = b.tokens.colors; const max = parseInt(a.max ?? '10');
  const out: string[] = [];
  for (const bg of [...cs].sort((x, y) => (y.usage ?? 0) - (x.usage ?? 0))) {
    const fgs = cs.filter((c) => c !== bg && contrast(c.hex, bg.hex) >= 4.5).sort((x, y) => contrast(y.hex, bg.hex) - contrast(x.hex, bg.hex));
    if (!fgs.length) continue;
    out.push(combo(b, l, bg, fgs[0], undefined));
    if (out.length >= max) break;
  }
  return `<div class="blk combos">${out.join('')}</div>`;
}
function colorMisuse({ b, l, a }: Ctx) {
  const cs = b.tokens.colors; const max = parseInt(a.max ?? '5');
  const pairs: [Color, Color, number][] = [];
  for (const bg of cs) for (const fg of cs) if (bg !== fg) { const r = contrast(fg.hex, bg.hex); if (r < 2.2) pairs.push([bg, fg, r]); }
  pairs.sort((x, y) => x[2] - y[2]);
  const seen = new Set<string>(); const pick = pairs.filter(([x, y]) => { const k = [x.id, y.id].sort().join(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, max);
  return `<div class="blk combos combos-bad">${pick.map(([bg, fg]) => combo(b, l, bg, fg, undefined, true)).join('')}</div>`;
}

function contrastMatrix({ b, l, a }: Ctx) {
  const ids = list(a.colors);
  const cs = ids ? ids.map((id) => color(b, id)) : b.tokens.colors;
  const head = cs.map((c) => `<th scope="col"><i style="background:${c.hex}"></i><span>${esc(tx(c.name, l))}</span></th>`).join('');
  const rows = cs.map((bg) => `<tr><th scope="row"><i style="background:${bg.hex}"></i><span>${esc(tx(bg.name, l))}</span></th>${cs.map((fg) => {
    if (fg.id === bg.id) return '<td class="na"></td>';
    const r = contrast(fg.hex, bg.hex);
    const grade = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA18' : 'fail';
    const label = grade === 'AA18' ? t(l, 'large') : grade === 'fail' ? '—' : grade;
    return `<td class="g-${grade}" style="background:${bg.hex};color:${fg.hex}" title="${esc(`${tx(fg.name, l)} / ${tx(bg.name, l)}: ${r.toFixed(2)}`)}"><b>${glyph(l)}</b><small>${num(l, r.toFixed(1))} ${esc(label)}</small></td>`;
  }).join('')}</tr>`).join('');
  return `<div class="blk contrast"><div class="contrast-scroll"><table><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="blk-note">${l === 'fa' ? 'سطر = رنگ زمینه، ستون = رنگ متن. AA یعنی ۴٫۵ به ۱ یا بیشتر؛ «فقط متن درشت» یعنی ۳ تا ۴٫۵.' : 'Row = background, column = text. AA is 4.5:1 or more; “large text only” is 3 to 4.5.'}</p></div>`;
}

// ───────────────────────────── لوگو ─────────────────────────────
const logoById = (b: Brand, id?: string) => (id ? b.tokens.logos.find((x) => x.id === id) : undefined) ?? b.tokens.logos[0];
function logoCards({ b, l, a }: Ctx) {
  const ls = (list(a.logos) ?? [b.tokens.logos[0].id]).map((id) => logoById(b, id));
  return `<div class="blk logo-cards${a.layout === 'bento' ? ' lc-bento' : ''}" style="--n:${ls.length}">${ls.map((lg) => {
    const vs = lg.variants?.length ? lg.variants : [{ color: '', on: '' }];
    const panels = vs.map((v, i) => {
      const f = assetUrl(b.brand.id, logoFile(lg, v.color || undefined));
      const bg = v.on ? color(b, v.on).hex : 'var(--surface)';
      return `<div class="lc-panel" data-tab-panel="${i}" style="background:${bg}"${i ? ' hidden' : ''}><img src="${f}" alt="${esc(tx(lg.name, l))}${v.color ? ' — ' + esc(cname(b, l, v.color)) : ''}"><a class="chip lc-dl" href="${f}" download>${iaDl()}SVG</a></div>`;
    }).join('');
    const tabs = vs.length > 1 ? `<div class="seg lc-tabs" role="tablist" aria-label="${esc(t(l, 'variants'))}">${vs.map((v, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 0}">${esc(cname(b, l, v.color))}</button>`).join('')}</div>` : '';
    return `<figure class="logo-card" data-tabs>${tabs}${panels}<figcaption>${esc(tx(lg.name, l))} ${prop(l, lg.placeholder)}</figcaption></figure>`;
  }).join('')}</div>`;
}
function logoPairs({ b, l, a }: Ctx) {
  const lg = logoById(b, a.logo);
  const pairs = list(a.pairs) ?? lg.pairs ?? [];
  return `<div class="blk logo-pairs">${pairs.map((p) => { const [c, on] = p.split('@');
    return `<figure class="lp" style="background:${color(b, on).hex}"><img src="${assetUrl(b.brand.id, logoFile(lg, c))}" alt=""><figcaption class="sr">${esc(l === 'fa' ? `${cname(b, l, c)} روی ${cname(b, l, on)}` : `${cname(b, l, c)} on ${cname(b, l, on)}`)}</figcaption></figure>`; }).join('')}</div>`;
}
function clearSpace({ b, l, a }: Ctx) {
  const ls = (list(a.logos) ?? [b.tokens.logos[0].id]).map((id) => logoById(b, id));
  return `<div class="blk clear-space" style="--n:${ls.length}">${ls.map((lg) => {
    const v = lg.variants?.[0];
    const f = assetUrl(b.brand.id, logoFile(lg, v?.color));
    const x = parseFloat(lg.clearSpace ?? '1');
    const sq = '<i class="cs-sq"><span>x</span></i>';
    return `<figure class="cs-card"><div class="cs-stage"><div class="cs-zone" style="--x:${x}">${sq.repeat(4)}<img src="${f}" alt="${esc(tx(lg.name, l))}"></div></div>
      <figcaption>${esc(tx(lg.name, l))} · ${t(l, 'clearSpace')} ${ltr(lg.clearSpace ?? '1x')}${lg.minSize ? ` · ${t(l, 'minSize')} ${num(l, lg.minSize.px)}px${lg.minSize.mm ? ` / ${num(l, lg.minSize.mm)}mm` : ''}` : ''}</figcaption></figure>`;
  }).join('')}</div>`;
}
function logoMisuse({ b, l, a }: Ctx) {
  const lg = logoById(b, a.logo); const v = lg.variants?.[0];
  const f = assetUrl(b.brand.id, logoFile(lg, v?.color)); const bg = v ? color(b, v.on).hex : 'var(--surface)';
  const items: [string, string, string][] = [
    ['stretch', 'کش نده', 'Don’t stretch it'], ['rotate', 'نچرخان', 'Don’t rotate it'], ['recolor', 'رنگ دلخواه نده', 'Don’t recolour it'],
    ['effects', 'سایه و افکت نده', 'Don’t add effects'], ['squash', 'فشرده نکن', 'Don’t squash it'], ['fade', 'کم‌رنگش نکن', 'Don’t fade it'],
    ['busy', 'روی زمینه‌ی شلوغ نگذار', 'Don’t place it on busy ground'], ['mirror', 'آینه‌اش نکن (حتی در RTL)', 'Don’t mirror it (even in RTL)'],
  ];
  return `<div class="blk misuse">${items.map(([k, fa, en]) => `<figure class="mu mu-${k}"><div class="mu-stage" style="background:${bg}">${k === 'busy' ? `<canvas class="dither mu-noise" data-dither="${b.tokens.colors.slice(0, 5).map((c) => c.hex).join(',')}" data-seed="9" data-scale="3" aria-hidden="true"></canvas>` : ''}<img src="${f}" alt=""><i class="mu-x" aria-hidden="true"></i></div><figcaption>${l === 'fa' ? fa : en}</figcaption></figure>`).join('')}</div>`;
}

// ───────────────────────────── تایپوگرافی ─────────────────────────────
const SPEC = {
  arabic: { chars: 'ا ب پ ت ث ج چ ح خ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ه ی', digits: '۰۱۲۳۴۵۶۷۸۹', punct: '، ؛ ؟ « » ( ) ! ٪ ٫', big: 'ع' },
  latin: { chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', digits: '0123456789', punct: '. , ; : ? ! “ ” ( ) & % @', big: 'a' },
};
const ROLE = { display: { fa: 'تیتر', en: 'Display' }, body: { fa: 'متن', en: 'Body' }, mono: { fa: 'برچسب و داده', en: 'Labels & data' } };
function rolesOf(b: Brand, l: Lang, id: string) {
  const fr = b.theme.fontRoles; const r: string[] = [];
  for (const k of ['display', 'body'] as const) for (const lg of ['fa', 'en'] as const) if (fr[k][lg] === id) r.push(`${ROLE[k][l]} · ${lg === 'fa' ? (l === 'fa' ? 'فارسی' : 'Persian') : (l === 'fa' ? 'لاتین' : 'Latin')}`);
  if (fr.mono === id) r.push(ROLE.mono[l]);
  return r.join('، ') || '—';
}
const WNAME: Record<number, { fa: string; en: string }> = {
  100: { fa: 'نازک', en: 'Thin' }, 200: { fa: 'اکسترالایت', en: 'ExtraLight' }, 300: { fa: 'لایت', en: 'Light' }, 400: { fa: 'رگولار', en: 'Regular' },
  500: { fa: 'مدیوم', en: 'Medium' }, 600: { fa: 'سمی‌بولد', en: 'SemiBold' }, 700: { fa: 'بولد', en: 'Bold' }, 800: { fa: 'اکسترابولد', en: 'ExtraBold' }, 900: { fa: 'بلک', en: 'Black' },
};
const wname = (l: Lang, w: number) => (WNAME[Math.round(w / 100) * 100] ?? WNAME[400])[l];
const CLASSIF: Record<string, { fa: string; en: string }> = { sans: { fa: 'سنس', en: 'Sans' }, serif: { fa: 'سریف', en: 'Serif' }, mono: { fa: 'مونو', en: 'Monospace' } };
// کارت فونت مثل Joisti: نام و حروف، و ستون وزن‌ها که با هاور باز می‌شود؛ لینک منبع کنار نشانگر موس
function typeSpecimen({ b, l, a }: Ctx) {
  const ids = list(a.fonts) ?? b.tokens.fonts.map((f) => f.id);
  return `<div class="blk specimens">${ids.map((id) => {
    const f = font(b, id); const s = SPEC[f.script];
    const lang = f.script === 'arabic' ? 'fa' : 'en'; const dir = lang === 'fa' ? 'rtl' : 'ltr';
    const [w0, w1] = [f.weights[0], f.weights[f.weights.length - 1]];
    const ws = [...new Set([Math.max(w0, 300), 400, Math.min(w1, 500)])].filter((w) => w >= w0 && w <= w1);
    const stack = esc(fontStack(b, id)); const src = fontSource(f);
    const cls = /serif|markazi|newsreader|calluna/i.test(f.family + (f.fallback ?? '')) && !/sans/i.test(f.fallback ?? '') ? 'serif' : 'sans';
    const cue = l === 'fa' ? `دریافت از ${src.name}` : `Get it on ${src.name}`;
    return `<article class="specimen">
      <div class="sp-main">
        ${src.url ? `<a class="sp-link" href="${esc(src.url)}" target="_blank" rel="noopener" data-cursor="${esc(cue)}" aria-label="${esc(cue)} — ${esc(f.family)}"></a>` : ''}
        <div class="sp-head"><p class="sp-role">${esc(rolesOf(b, l, id))}</p><h4 class="sp-name" style="font-family:${stack}" dir="ltr">${esc(f.family)}</h4></div>
        <div class="sp-glyphs" lang="${lang}" dir="${dir}" style="font-family:${stack}"><p>${s.chars}</p>${'lower' in s ? `<p>${(s as any).lower}</p>` : ''}<p>${s.digits}</p></div>
        <dl class="sp-meta"><div><dt>${l === 'fa' ? 'طبقه‌بندی' : 'Classification'}</dt><dd>${CLASSIF[cls][l]}</dd></div><div><dt>${t(l, 'license')}</dt><dd>${ltr(f.license.name)}</dd></div>
          ${f.brandFont ? `<div class="sp-brandfont"><dt>${l === 'fa' ? 'فونت اصلی برند' : 'Brand typeface'}</dt><dd dir="ltr">${esc(f.brandFont.family)}</dd></div>` : ''}
          ${src.url ? `<div class="sp-src"><dt>${l === 'fa' ? 'منبع' : 'Source'}</dt><dd dir="ltr">${esc(src.name)} ${iaNe()}</dd></div>` : ''}</dl>
      </div>
      <div class="sp-weights" lang="${lang}" style="font-family:${stack};--n:${ws.length}">${ws.map((w) => `<div class="sp-w${w === 400 ? ' is-reg' : ''}" tabindex="0"><span class="sp-big" style="font-weight:${w}">${s.big}</span><span class="sp-wl">${wname(l, w)} <i dir="ltr">${num(l, w)}</i></span></div>`).join('')}</div></article>`;
  }).join('')}</div>`;
}
// «امتحان کن» مثل Joisti: نوار کنترل با سوییچ فونت و دو اسلایدر-فیلد (اندازه، وزن)، متن قابل‌تایپ
const sfield = (label: string, key: string, min: number, max: number, val: number, step = 1, extra = '') =>
  `<label class="sfield"><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-sf="${key}" aria-label="${esc(label)}"><span class="sf-fill" aria-hidden="true"></span><span class="sf-l">${esc(label)}</span><span class="sf-v">${extra}<output dir="ltr" data-sf-out="${key}">${val}</output></span></label>`;
function typeTester({ b, l, a }: Ctx) {
  const fonts = b.tokens.fonts;
  const first = fonts.find((f) => f.id === (a.font ?? b.theme.fontRoles.display[l])) ?? fonts[0];
  const sample = { arabic: a.fa ?? 'هر رندر، یک داستان؛ هر قاب، یک تصمیم.', latin: a.en ?? 'Every render tells a story; every frame is a decision.' };
  const names = Object.fromEntries([100, 200, 300, 400, 500, 600, 700, 800, 900].map((w) => [w, wname(l, w)]));
  return `<div class="blk tester" data-tester data-wnames="${esc(JSON.stringify(names))}">
    <div class="tester-bar">
      <div class="seg tseg" role="group">${fonts.map((f) => `<button type="button" data-tfont="${esc(fontStack(b, f.id))}" data-tscript="${f.script}" data-tsample="${esc(sample[f.script])}" data-tw="${f.weights[0]},${f.weights[f.weights.length - 1]}" aria-pressed="${f === first}" dir="ltr">${esc(f.family)}</button>`).join('')}</div>
      ${sfield(t(l, 'size'), 'size', 16, 200, +(a.size ?? 96))}
      ${sfield(l === 'fa' ? 'وزن' : 'Weight', 'weight', first.weights[0], first.weights[first.weights.length - 1], 400, 10, `<span class="sf-wn" data-wname>${wname(l, 400)}</span>`)}
    </div>
    <div class="tester-text" contenteditable="true" spellcheck="false" lang="${first.script === 'arabic' ? 'fa' : 'en'}" dir="${first.script === 'arabic' ? 'rtl' : 'ltr'}" style="font-family:${esc(fontStack(b, first.id))}" data-tester-text aria-label="${esc(t(l, 'typeAnything'))}">${esc(sample[first.script])}</div></div>`;
}
const SCALE_NAME: Record<string, { fa: string; en: string }> = { display: { fa: 'نمایشی', en: 'Display' }, h1: { fa: 'تیتر', en: 'Heading' }, h2: { fa: 'زیرتیتر', en: 'Subheading' }, body: { fa: 'متن', en: 'Body' }, caption: { fa: 'کپشن', en: 'Caption' } };
const SCALE_SAMPLE: Record<string, { fa: string; en: string }> = {
  display: { fa: 'حرف اصلی را بزن', en: 'Say the big thing' }, h1: { fa: 'تیتری که صفحه را جلو می‌برد', en: 'A headline that leads the page' },
  h2: { fa: 'زیرتیتر، آنچه بعد می‌آید را آماده می‌کند', en: 'A subheading sets up what follows' },
  body: { fa: 'متن بدنه برای خواندن است. اندازه‌اش راحت و فاصله‌ی خطوطش باز باشد تا تیترها کار فریاد زدن را بکنند.', en: 'Body text is for reading. Keep it comfortable and generously spaced, and let the headings do the shouting.' },
  caption: { fa: 'کپشن، برچسب و ریزنوشته', en: 'Captions, labels and small print' },
};
function typeScale({ b, l }: Ctx) {
  return `<div class="blk type-scale">${b.tokens.typeScale.map((s) => {
    const fid = b.theme.fontRoles[s.role][l]; const f = font(b, fid);
    const size = s.size * (f.sizeAdjust ?? 1);
    return `<div class="ts-row"><div class="ts-meta"><b>${esc((SCALE_NAME[s.id] ?? { fa: s.id, en: s.id })[l])}</b><span dir="ltr">${esc(f.family)} · ${s.weight}</span>
      <span class="ts-nums"><span>${num(l, s.size)}px</span><span title="${t(l, 'leading')}">↕ ${num(l, s.leading[l])}</span><span title="${t(l, 'tracking')}">↔ ${num(l, 0)}</span></span></div>
      <div class="ts-sample" style="font-family:${esc(fontStack(b, fid))};font-size:min(${size}px, ${(size / 7).toFixed(2)}vw + .9rem);font-weight:${s.weight};line-height:${s.leading[l]}">${esc((SCALE_SAMPLE[s.id] ?? SCALE_SAMPLE.body)[l])}</div></div>`;
  }).join('')}</div>`;
}

// ───────────────────────────── حرکت ─────────────────────────────
function easing({ b, l, a }: Ctx) {
  const e = b.tokens.motion.easings.find((x) => x.id === (a.id ?? 'brand')) ?? b.tokens.motion.easings[0];
  const [x1, y1, x2, y2] = e.bezier;
  const css = `cubic-bezier(${e.bezier.join(', ')})`;
  const durs = Object.entries(e.durations);
  const ae = `Out: speed 0, influence ${Math.round(x1 * 100)}% · In: speed 0, influence ${Math.round((1 - x2) * 100)}%`;
  const blender = `Bezier · Auto Clamped off · handles (${x1}, ${y1}) / (${x2}, ${y2})`;
  const grid = Array.from({ length: 7 }, (_, i) => `<path d="M${(i + 1) / 8} 0V1M0 ${(i + 1) / 8}H1"/>`).join('');
  const fa = l === 'fa';
  const DN: Record<string, { fa: string; en: string }> = { fast: { fa: 'سریع', en: 'Fast' }, base: { fa: 'پایه', en: 'Base' }, slow: { fa: 'آرام', en: 'Slow' } };
  return `<div class="blk easing" style="--ease:${css}">
    <div class="ease-stage" dir="ltr" aria-hidden="true"><div class="ease-plot">
      <svg viewBox="0 0 1 1" preserveAspectRatio="none" class="ease-curve"><g class="ease-grid">${grid}</g>
        <path d="M0 1L1 0" class="ease-lin"/><line x1="0" y1="1" x2="${x1}" y2="${1 - y1}" class="ease-handle"/><line x1="1" y1="0" x2="${x2}" y2="${1 - y2}" class="ease-handle"/>
        <path d="M0 1 C${x1} ${1 - y1} ${x2} ${1 - y2} 1 0" class="ease-path"/></svg>
      <i class="ease-h h1" style="left:${x1 * 100}%;top:${(1 - y1) * 100}%"></i><i class="ease-h h2" style="left:${x2 * 100}%;top:${(1 - y2) * 100}%"></i>
      <span class="ease-x"><span class="ease-y"><i class="ease-dot"></i></span></span>
      <span class="ease-ax ax-x">${fa ? "زمان" : "time"}</span><span class="ease-ax ax-y">${fa ? "پیشرفت" : "progress"}</span></div></div>
    <div class="ease-side">
      <p class="ease-kicker">${l === 'fa' ? 'منحنی امضا' : 'Signature curve'}</p>
      <h4>${esc(tx(e.name, l))} ${ph(l, e.placeholder)}</h4>
      <p class="ease-css"><code dir="ltr">${esc(css)}</code></p>
      <p class="ease-durs">${durs.map(([k, ms]) => `<span><b>${esc(DN[k]?.[l] ?? k)}</b> <bdi dir="ltr">${num(l, ms)}ms</bdi></span>`).join('<i>·</i>')}</p>
      <p class="blk-note">${l === 'fa' ? 'شروعی کوتاه و توقفی بلند و نرم، مثل جسمی سنگین که روی میز سر می‌خورد و آرام می‌ایستد. محو شدن‌ها حدود نصف زمان حرکتی است که همراهش می‌آیند.' : 'A short start and a long, soft landing, like a heavy object sliding to rest on a table. Fades take about half as long as the move they go with.'}</p>
      <div class="ease-copy"><span>${l === 'fa' ? 'کپی برای' : 'Copy for'}</span>${copyBtn(css, l, `${CP}CSS`)}${copyBtn(ae, l, `${CP}After Effects`)}${copyBtn(blender, l, `${CP}Blender`)}</div></div></div>`;
}

// دموهای حرکت: لوپ بی‌درز با CSS؛ نشانگر موس هم با کی‌فریم حرکت می‌کند و در RTL قرینه می‌شود.
const CURSOR = '<span class="md-cur" aria-hidden="true"><svg viewBox="0 0 20 22"><path d="M2 1.5v16.2l4.3-4.1 2.9 6.6 2.8-1.2-2.9-6.5h6.1z"/></svg><i></i></span>';
function motionDemos({ b, l }: Ctx) {
  const wm = b.tokens.logos[0]; const v = wm.variants?.[0];
  const f = assetUrl(b.brand.id, logoFile(wm, v?.color));
  const ph1 = (n: string) => assetUrl(b.brand.id, `assets/photos/${n}.jpg`);
  const fa = l === 'fa';
  const D = (k: string, inner: string, title: [string, string], desc: [string, string]) =>
    `<figure class="md demo-${k}"><div class="md-stage" aria-hidden="true">${inner}</div><figcaption><b>${fa ? title[0] : title[1]}</b><span>${fa ? desc[0] : desc[1]}</span></figcaption></figure>`;
  const arrowCell = `<span class="md-ar"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg></span>`;
  const cards = ['clay-sphere', 'midnight-torus', 'dune-arches', 'umber-pebbles'].map((n) => `<i style="background-image:url(${ph1(n)})"></i>`).join('');
  const items = fa ? ['ویرایش', 'تکثیر', 'دانلود', 'حذف'] : ['Edit', 'Duplicate', 'Download', 'Delete'];
  return `<div class="blk motion-demos" data-md>
    ${D('logo', `<div class="md-logo"><img src="${f}" alt=""></div>`, ['لوگو', 'Logo'], ['از پشت یک خط بالا می‌آید، می‌ماند و بالا می‌رود.', 'Rises from behind a line, holds, then exits up.'])}
    ${D('headline', `<div class="md-lines"><span><i>${fa ? 'هر رندر' : 'Every render'}</i></span><span><i>${fa ? 'یک داستان است' : 'tells a story'}</i></span></div>`, ['تیتر', 'Headline'], ['خط‌به‌خط، با ۸۰ میلی‌ثانیه فاصله.', 'Line by line, 80ms apart.'])}
    ${D('button', `<span class="md-btn"><span class="md-bl">${fa ? 'شروع پروژه' : 'Start a project'}</span>${arrowCell}</span>${CURSOR}`, ['دکمه', 'Button'], ['هاور فلش را جلو می‌برد؛ فشار، کمی کوچک و برگشت.', 'Hover nudges the arrow; press shrinks and springs back.'])}
    ${D('toggle', `<span class="md-toggle"><i></i></span>${CURSOR}`, ['سوییچ', 'Toggle'], ['دستگیره در جهت خواندن جابه‌جا می‌شود.', 'The knob travels in reading direction.'])}
    ${D('carousel', `<div class="md-car"><div class="md-track">${cards}</div></div><span class="md-dots"><i></i><i></i><i></i></span><span class="md-next">${ia(SVG.arrow, 'f', fa ? 'flip' : '')}</span>${CURSOR}`, ['اسلاید', 'Carousel'], ['هر کلیک یک کارت جلو؛ در فارسی به سمت چپ.', 'Each click moves one card; in Persian it moves left.'])}
    ${D('menu', `<div class="md-menu"><span class="md-mb">${fa ? 'گزینه‌ها' : 'Options'}<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></div>${CURSOR}`, ['منو', 'Menu'], ['از دکمه باز می‌شود؛ گزینه‌ها پشت‌سرهم.', 'Unfolds from its button; items follow in turn.'])}
    ${D('reveal', `<div class="md-rev"><img src="${ph1('stone-steps')}" alt=""><i></i></div>`, ['نمایش تصویر', 'Image reveal'], ['پرده از ابتدای خط کنار می‌رود و تصویر جا می‌افتد.', 'A wipe from the start of the line; the image settles.'])}
    ${D('tooltip', `<span class="md-tipw"><span class="md-ib">${SVG.dl}</span><span class="md-tip">${fa ? 'دانلود SVG' : 'Download SVG'}</span></span>${CURSOR}`, ['راهنما', 'Tooltip'], ['با مکث نشانگر، کمی بالا می‌آید و ظاهر می‌شود.', 'Rises in when the pointer rests.'])}
    ${D('modal', `<div class="md-page"><i></i><i></i><i></i><span class="md-open">${fa ? 'جزئیات' : 'Details'}</span></div><div class="md-scrim"></div><div class="md-modal"><span class="md-x">×</span><b>${fa ? 'پروژه‌ی جدید' : 'New project'}</b><i></i><i></i><span class="md-cta">${fa ? 'ارسال' : 'Send'}${arrowCell}</span></div>${CURSOR}`, ['پنجره', 'Modal'], ['از مرکز بزرگ می‌شود؛ پس‌زمینه تیره.', 'Scales up from centre over a dimmed page.'])}
  </div>`;
}

// ───────────────────────────── چیدمان ─────────────────────────────
function layoutGrid({ b, l, a }: Ctx) {
  const wm = b.tokens.logos[0]; const sym = b.tokens.logos.find((x) => x.id === 'symbol') ?? wm;
  const imgs = list(a.images) ?? [];
  const fm: [string, string, string, string, string][] = [
    ['poster', '1/1.414', l === 'fa' ? 'پوستر A' : 'A poster', l === 'fa' ? 'حاشیه ۶٪ ضلع کوتاه · ۶ ستون · نشانه بالای شروع، لوگوتایپ تمام‌عرض پایین.' : '6% margin · six columns · symbol top start, wordmark full width at the bottom.', 'logo'],
    ['square', '1/1', l === 'fa' ? 'پست مربع' : 'Square post', l === 'fa' ? 'تصویر نیمه‌ی بالا لبه‌به‌لبه، تیتر روی زمینه‌ی ساده‌ی پایین.' : 'Image fills the top half edge to edge; headline on the plain lower half.', 'photo'],
    ['story', '9/16', l === 'fa' ? 'استوری' : 'Story', l === 'fa' ? 'حاشیه‌ی امن ۱۴٪ بالا و پایین برای رابط اپ.' : '14% safe zone top and bottom for app UI.', 'photo-full'],
    ['slide', '16/9', l === 'fa' ? 'اسلاید ارائه' : 'Slide', l === 'fa' ? 'تصویر نیمه‌ی شروع، متن روی نیمه‌ی دیگر داخل حاشیه‌ی ۶٪.' : 'Image on the start half; text on the other half inside the 6% margin.', 'split'],
  ];
  const sf = assetUrl(b.brand.id, logoFile(sym, 'sand')); const wf = assetUrl(b.brand.id, logoFile(wm, 'sand'));
  const head = l === 'fa' ? 'عمق، نور، داستان' : 'Depth, light, story';
  const cols = '<div class="lg-cols" aria-hidden="true">' + '<i></i>'.repeat(6) + '</div>';
  return `<div class="blk layout-grid" data-tabs data-lg>
    <div class="blk-bar"><div class="seg" role="tablist">${fm.map((x, i) => `<button type="button" role="tab" data-tab="${i}" aria-selected="${i === 0}">${esc(x[2])}</button>`).join('')}</div>
      <button type="button" class="chip" data-grid-toggle aria-pressed="true">${ICON.grid}${t(l, 'gridToggle')}</button></div>
    ${fm.map(([k, ar, , cap, kind], i) => `<figure class="lg-panel" data-tab-panel="${i}"${i ? ' hidden' : ''}><div class="lg-stage"><div class="lg-fmt lg-${kind}" style="aspect-ratio:${ar}">
        ${kind === 'logo' ? `<canvas class="dither lg-bg" data-dither="${b.tokens.colors.filter((c) => ['midnight', 'umber', 'clay'].includes(c.id)).map((c) => c.hex).join(',')}" data-seed="${i + 11}" data-gamma="2" data-shade="0.8" aria-hidden="true"></canvas>` : `<img class="lg-img" src="${esc(imgs[i % Math.max(imgs.length, 1)] ? assetUrl(b.brand.id, imgs[i % imgs.length]) : '')}" alt="" loading="lazy">`}
        <div class="lg-safe">${cols}<img class="lg-sym" src="${sf}" alt=""><p class="lg-head">${esc(head)}</p><img class="lg-wm" src="${wf}" alt=""></div></div></div>
      <figcaption>${esc(cap)}</figcaption></figure>`).join('')}</div>`;
}

// ───────────────────────────── تصویرسازی و پترن ─────────────────────────────
function patterns({ b, l, a }: Ctx) {
  const ps = b.tokens.patterns.filter((p) => !a.only || list(a.only)!.includes(p.id));
  return `<div class="blk patterns">${ps.map((p, i) => {
    const cs = p.colors.map((c) => color(b, c));
    const cap = cs.length > 2 ? (l === 'fa' ? 'طیف کامل' : 'Full ramp') + ` · ${cs.map((c) => tx(c.name, l)).join(l === 'fa' ? '، ' : ', ')}` : (l === 'fa' ? `${tx(cs[1].name, l)} روی ${tx(cs[0].name, l)}` : `${tx(cs[1].name, l)} on ${tx(cs[0].name, l)}`);
    return `<figure class="pt"><canvas class="dither" data-dither="${cs.map((c) => c.hex).join(',')}" data-seed="${i * 7 + 2}" data-scale="${i % 2 ? 2.2 : 1.6}" aria-hidden="true"></canvas><figcaption>${esc(cap)}</figcaption></figure>`;
  }).join('')}</div>`;
}

// ───────────────────────────── آیکن ─────────────────────────────
function iconFiles(b: Brand) {
  const dir = path.join(BRANDS_DIR, b.brand.id, 'assets', 'icons');
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).sort().map((f) => ({ id: f.replace(/\.svg$/, ''), svg: fs.readFileSync(path.join(dir, f), 'utf8').trim() })) : [];
}
function iconSet({ b, l, a }: Ctx) {
  const only = list(a.icons);
  const ic = iconFiles(b).filter((x) => !only || only.includes(x.id));
  return `<div class="blk icon-set"><ul>${ic.map((x) => `<li><button type="button" data-copy="${esc(x.svg)}" data-done="${esc(t(l, 'copied'))}" title="${esc(x.id)}" aria-label="${esc(t(l, 'copy'))} SVG: ${esc(x.id)}" class="${x.id.startsWith('arrow') ? 'mirror' : ''}">${x.svg}<span dir="ltr">${esc(x.id)}</span></button></li>`).join('')}</ul>
    <p class="blk-note">${l === 'fa' ? `${num(l, ic.length)} آیکن. روی هر آیکن بزن تا SVG آن کپی شود؛ رنگ از متن اطرافش می‌آید (currentColor).` : `${ic.length} icons. Click one to copy its SVG; it takes the colour of the text around it (currentColor).`}</p></div>`;
}
function iconGrid({ b, l, a }: Ctx) {
  const ic = iconFiles(b).find((x) => x.id === (a.icon ?? 'cube')) ?? iconFiles(b)[0];
  const lines = Array.from({ length: 25 }, (_, i) => `<path d="M${i} 0V24M0 ${i}H24"/>`).join('');
  const inner = ic ? ic.svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') : '';
  return `<figure class="blk icon-grid"><div class="ig-stage"><svg viewBox="-1 -1 26 26" aria-hidden="true"><g class="ig-lines">${lines}</g>
      <rect x="2" y="2" width="20" height="20" class="ig-key"/><circle cx="12" cy="12" r="10" class="ig-key"/><rect x="3" y="5" width="18" height="14" class="ig-key"/>
      <g class="ig-icon" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg></div>
    <figcaption><span><b>${num(l, 24)} × ${num(l, 24)}</b> ${l === 'fa' ? 'گرید' : 'grid'}</span><span><b>${num(l, '1.5')}</b> ${l === 'fa' ? 'ضخامت خط' : 'stroke'}</span><span><b>${num(l, 2)}</b> ${l === 'fa' ? 'حاشیه‌ی امن' : 'padding'}</span></figcaption></figure>`;
}
function iconSizes({ b, l, a }: Ctx) {
  const ic = iconFiles(b).filter((x) => (list(a.icons) ?? ['camera', 'cube', 'light', 'layers']).includes(x.id));
  return `<div class="blk icon-sizes">${[16, 24, 32, 48].map((s) => `<figure><div class="is-row" style="--s:${s}px">${ic.map((x) => x.svg).join('')}</div><figcaption>${num(l, s)} px</figcaption></figure>`).join('')}</div>`;
}

// ───────────────────────────── ماکاپ‌ها (زنده، از روی توکن‌ها) ─────────────────────────────
function mockup({ b, l, a }: Ctx) {
  const id = b.brand.id; const A = (p: string) => assetUrl(id, p);
  const imgs = (list(a.images) ?? []).map(A);
  const hx = (c: string) => color(b, c).hex;
  const name = tx(b.brand.name, l); const tag = tx(b.brand.tagline, l);
  const handle = (b.brand.social as any)?.instagram ?? id;
  const icon = A(b.brand.favicon ?? b.tokens.logos[0].files.svg);
  const wm = b.tokens.logos[0]; const sym = b.tokens.logos.find((x) => x.id === 'symbol') ?? wm;
  const type = a.type ?? 'social';
  const phone = (inner: string, cls = '') => `<div class="phone ${cls}"><div class="phone-screen">${inner}</div></div>`;
  if (type === 'social') {
    const grid = imgs.slice(0, 9).map((s, i) => i === 4 ? `<span class="sg-tile"><canvas class="dither" data-dither="${hx('midnight')},${hx('clay')}" data-seed="5" aria-hidden="true"></canvas></span>` : `<span class="sg-tile"><img src="${s}" alt="" loading="lazy"></span>`).join('');
    const profile = `<div class="sp"><div class="sp-top"><img class="sp-av" src="${icon}" alt=""><div class="sp-stats"><span><b>${num(l, 128)}</b>${l === 'fa' ? 'پست' : 'posts'}</span><span><b>${l === 'fa' ? '۱۲٫۴ هزار' : '12.4K'}</b>${l === 'fa' ? 'دنبال‌کننده' : 'followers'}</span><span><b>${num(l, 310)}</b>${l === 'fa' ? 'دنبال‌شده' : 'following'}</span></div></div>
      <p class="soc-name">${esc(name)}</p><p class="sp-bio">${esc(tag)}<br><span dir="ltr">aminxdesign.com</span></p>
      <div class="sp-btns"><span>${l === 'fa' ? 'دنبال کردن' : 'Follow'}</span><span>${l === 'fa' ? 'پیام' : 'Message'}</span></div><div class="sp-grid">${grid}</div></div>`;
    const post = `<div class="sp-post"><div class="spp-head"><img src="${icon}" alt=""><b dir="ltr">${esc(handle)}</b><span>···</span></div><div class="spp-img"><img src="${imgs[1] ?? imgs[0] ?? ''}" alt="" loading="lazy"></div>
      <div class="spp-actions"><i></i><i></i><i></i></div><p class="spp-cap"><b dir="ltr">${esc(handle)}</b> ${l === 'fa' ? 'مطالعه‌ی نور و فرم؛ رندر با Redshift.' : 'A study of light and form; rendered in Redshift.'}</p></div>`;
    return `<div class="blk mockups mk-social"><figure>${phone(profile)}<figcaption>${l === 'fa' ? 'پروفایل' : 'Profile'}</figcaption></figure><figure>${phone(post)}<figcaption>${l === 'fa' ? 'پست' : 'Post'}</figcaption></figure>
      <figure>${phone(`<div class="story"><img src="${imgs[2] ?? imgs[0] ?? ''}" alt=""><div class="st-bars"><i></i><i></i><i></i></div><div class="st-head"><img src="${icon}" alt=""><b dir="ltr">${esc(handle)}</b></div><p class="st-title">${l === 'fa' ? 'پروژه‌ی تازه<br>به‌زودی' : 'New work<br>coming soon'}</p><span class="st-cta">aminxdesign.com</span></div>`)}<figcaption>${l === 'fa' ? 'استوری' : 'Story'}</figcaption></figure></div>`;
  }
  if (type === 'card') {
    return `<div class="blk mockups mk-card"><figure><div class="bcard bcard-front" style="background:${hx('midnight')}"><canvas class="dither bc-strip" data-dither="${hx('midnight')},${hx('clay')}" data-seed="4" aria-hidden="true"></canvas><img src="${A(logoFile(wm, 'sand'))}" alt="${esc(name)}"></div><figcaption>${l === 'fa' ? 'رو' : 'Front'}</figcaption></figure>
      <figure><div class="bcard bcard-back" style="background:${hx('paper')};color:${hx('ink')}"><img class="bc-sym" src="${A(logoFile(sym, 'umber'))}" alt=""><div class="bc-text"><b>${l === 'fa' ? 'امین' : 'Amin'}</b><span>${esc(tag)}</span></div><div class="bc-contact" dir="ltr"><span>hello@aminxdesign.com</span><span>aminxdesign.com</span><span>@${esc(handle)}</span></div></div><figcaption>${l === 'fa' ? 'پشت · ۸۵ × ۵۵ میلی‌متر' : 'Back · 85 × 55 mm'}</figcaption></figure></div>`;
  }
  if (type === 'browser') {
    return `<div class="blk mockups mk-browser"><figure class="br"><div class="br-chrome" dir="ltr"><span class="br-dots"><i></i><i></i><i></i></span><span class="br-tab"><img src="${icon}" alt="">${esc(b.brand.name.en)} — 3D</span></div><div class="br-url" dir="ltr">aminxdesign.com</div>
      <div class="br-page"><canvas class="dither" data-dither="${hx('midnight')},${hx('umber')},${hx('clay')}" data-seed="6" data-gamma="1.8" data-shade="0.7" aria-hidden="true"></canvas><div class="br-hero"><img src="${A(logoFile(wm, 'sand'))}" alt=""><p>${esc(tag)}</p></div></div></figure>
      <figure class="dock"><div class="dock-bar">${['app-icon.svg', 'app-icon-sand.svg'].map((f) => `<img src="${A('assets/logo/' + f)}" alt="">`).join('')}<span></span><span></span><span></span></div><figcaption>${l === 'fa' ? 'آیکن اپ، فاوآیکن و داک' : 'App icon, favicon and dock'}</figcaption></figure></div>`;
  }
  if (type === 'signature') {
    const f = (k: string, fa: string, en: string, v: string) => `<label><span>${l === 'fa' ? fa : en}</span><input data-sig="${k}" value="${esc(v)}" dir="auto"></label>`;
    return `<div class="blk mockups mk-sig" data-signature data-logo="${A(logoFile(wm, 'midnight'))}" data-color="${hx('umber')}" data-ink="${hx('ink')}" data-font="${esc(b.tokens.fonts.find((x) => x.script === 'latin')?.family ?? 'sans-serif')}">
      <div class="sig-form">${f('name', 'نام', 'Name', l === 'fa' ? 'امین' : 'Amin')}${f('title', 'سمت', 'Title', tag)}${f('email', 'ایمیل', 'Email', 'hello@aminxdesign.com')}${f('phone', 'تلفن', 'Phone', '+98 912 000 0000')}${f('site', 'وب‌سایت', 'Website', 'aminxdesign.com')}
        <button type="button" class="btn btn-solid" data-sig-copy data-done="${esc(t(l, 'copied'))}">${ICON.copy}${t(l, 'copySig')}</button></div>
      <div class="sig-mail"><div class="sig-mail-head" dir="ltr"><span>To:</span><span>Subject:</span></div><div class="sig-preview" data-sig-preview></div></div></div>`;
  }
  return '';
}

// ───────────────────────────── ابزار: سازنده‌ی پترن ─────────────────────────────
function ditherMaker({ b, l }: Ctx) {
  const ps = b.tokens.patterns; const fa = l === 'fa';
  const pname = (cs: Color[]) => cs.map((c) => tx(c.name, l)).join(fa ? ' و ' : ' / ');
  const first = ps[0] ? pname(ps[0].colors.map((c) => color(b, c))) : '';
  const sw = (cs: Color[]) => cs.length === 2
    ? `linear-gradient(135deg, ${cs[0].hex} 50%, ${cs[1].hex} 50%)`
    : `conic-gradient(from 225deg, ${cs.map((c, k) => `${c.hex} ${(k / cs.length) * 100}% ${((k + 1) / cs.length) * 100}%`).join(', ')})`;
  const shape = (w: number, h: number) => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="${12 - w / 2}" y="${12 - h / 2}" width="${w}" height="${h}" rx="1.5"/></svg>`;
  const aspects: [string, string, string, string][] = [['1/1', shape(14, 14), 'مربع ۱:۱', 'Square 1:1'], ['4/5', shape(13, 16), 'پرتره ۴:۵', 'Portrait 4:5'], ['16/9', shape(18, 10), 'افقی ۱۶:۹', 'Landscape 16:9'], ['9/16', shape(10, 18), 'استوری ۹:۱۶', 'Story 9:16']];
  return `<div class="blk maker" data-maker>
    <div class="mk-stage"><canvas class="mk-canvas" width="400" height="500" aria-label="${fa ? 'پیش‌نمایش پترن' : 'Pattern preview'}"></canvas>
      <button type="button" class="mk-expand ibtn" data-mk-expand aria-label="${fa ? 'تمام‌صفحه' : 'Full screen'}">${SVG.expand}</button></div>
    <div class="mk-ctl">
      <p class="mk-label">${fa ? 'پترن' : 'Pattern'}</p>
      <label class="mk-field"><span>${t(l, 'picture')}</span><select data-mk-src><option value="flow">${fa ? 'گرادیان برند' : 'Brand gradient'}</option><option value="file">${fa ? 'تصویر خودت…' : 'Your picture…'}</option></select>${SVG.chevron}<input type="file" accept="image/*" hidden data-mk-file></label>
      ${sfield(t(l, 'swirl'), 'swirl', 0, 100, 50).replace('data-sf="swirl"', 'data-sf="swirl" data-mk-swirl')}
      <div class="mk-colors"><div class="mk-ch"><span>${fa ? 'رنگ' : 'Color'}</span><b data-mk-name>${esc(first)}</b></div>
        <div class="mk-sws">${ps.map((p, i) => { const cs = p.colors.map((c) => color(b, c)); return `<button type="button" class="mk-pair" data-mk-pair="${cs.map((c) => c.hex).join(',')}" aria-pressed="${i === 0}" aria-label="${esc(pname(cs))}" data-name="${esc(pname(cs))}" style="--sw:${sw(cs)}"></button>`; }).join('')}</div></div>
      ${sfield(fa ? 'تعداد مربع در عرض' : 'Squares across', 'density', 40, 260, 120).replace('data-sf="density"', 'data-sf="density" data-mk-density')}
      <div class="mk-aspect" role="group" aria-label="${t(l, 'aspectRatio')}">${aspects.map(([v, ic, f, e], i) => `<button type="button" data-mk-aspect="${v}" aria-pressed="${i === 1}" aria-label="${fa ? f : e}" title="${fa ? f : e}">${ic}</button>`).join('')}</div>
      <div class="mk-actions"><button type="button" class="mk-btn" data-mk-shuffle>${ia(SVG.shuffle, 'f')}${t(l, 'shuffle')}</button>
      <button type="button" class="mk-btn mk-solid" data-mk-download>${ia(SVG.dl, 'd')}${t(l, 'downloadPng')}</button></div>
    </div></div>`;
}

// ───────────────────────────── سه‌بعدی ─────────────────────────────
function modelViewer({ b, l, a }: Ctx) {
  const m = b.tokens.models.find((x: any) => x.id === (a.model ?? 'cover'));
  if (!m?.src) return `<div class="blk model empty"><div class="model-ph" aria-hidden="true"><div class="cube"><i></i><i></i><i></i><i></i><i></i><i></i></div></div><p>${t(l, 'noModel')} ${ph(l, true)}</p></div>`;
  return `<div class="blk model"><model-viewer src="${assetUrl(b.brand.id, m.src)}" ${m.poster ? `poster="${assetUrl(b.brand.id, m.poster)}"` : ''} camera-controls touch-action="pan-y" loading="lazy" shadow-intensity="1" alt="${esc(tx(m.name, l))}"></model-viewer></div>`;
}
function materialGrid({ b, l }: Ctx) {
  return `<div class="blk materials">${b.tokens.materials.map((m) => {
    const c = color(b, m.baseColor.ref);
    return `<figure class="material"><div class="sphere" style="--base:${c.hex};--gloss:${(1 - m.roughness).toFixed(2)};--metal:${m.metallic}"></div>
      <figcaption><h4>${esc(tx(m.name, l))} ${ph(l, m.placeholder)}</h4><dl>
      <div><dt>Base</dt><dd>${ltr(c.hex)} <small dir="ltr">lin(${linearRgb(c.hex).join(', ')})</small></dd></div>
      <div><dt>${t(l, 'roughness')}</dt><dd>${ltr(String(m.roughness))}</dd></div>
      <div><dt>${t(l, 'metallic')}</dt><dd>${ltr(String(m.metallic))}</dd></div>
      ${m.ior ? `<div><dt>IOR</dt><dd>${ltr(String(m.ior))}</dd></div>` : ''}</dl></figcaption></figure>`;
  }).join('')}</div>`;
}
function lightSetup({ b, l }: Ctx) {
  return b.tokens.lights.map((s: any) => `<div class="blk light-setup"><svg viewBox="-1.2 -1.2 2.4 2.4" class="light-diagram" dir="ltr" aria-hidden="true">
      <circle r=".22" class="subject"/>${s.lights.map((li: any) => { const r = (li.angle - 90) * Math.PI / 180; const x = Math.cos(r) * 0.85, y = Math.sin(r) * 0.85; return `<g class="lamp lamp-${li.role}"><line x1="${x}" y1="${y}" x2="0" y2="0"/><circle cx="${x}" cy="${y}" r="${0.08 + li.intensity * 0.06}"/><text x="${x}" y="${y - 0.18}">${li.role}</text></g>`; }).join('')}
      <path d="M0 1.05 l-.08 .12 h.16z" class="cam"/></svg>
    <div><h4>${esc(tx(s.name, l))} ${ph(l, s.placeholder)}</h4><p>HDRI: ${ltr(s.hdri)}</p>
    <table><thead><tr><th></th><th>${t(l, 'intensity')}</th><th>${t(l, 'kelvin')}</th><th>${t(l, 'angle')}</th></tr></thead><tbody>
    ${s.lights.map((li: any) => `<tr><th>${ltr(li.role)}</th><td>${num(l, li.intensity)}</td><td>${num(l, li.kelvin)}K</td><td>${num(l, li.angle)}°</td></tr>`).join('')}</tbody></table></div></div>`).join('');
}
function cameraPreset({ b, l }: Ctx) {
  return `<div class="blk presets">${b.tokens.cameras.map((c: any) => `<dl class="preset"><h4>${esc(tx(c.name, l))} ${ph(l, c.placeholder)}</h4>
    <div><dt>${t(l, 'focal')}</dt><dd>${num(l, c.focal)}mm</dd></div><div><dt>${t(l, 'angle')}</dt><dd>${num(l, c.angle)}°</dd></div>
    <div><dt>${t(l, 'height')}</dt><dd>${esc(tx(c.height, l))}</dd></div><div><dt>${t(l, 'aperture')}</dt><dd>${ltr('f/' + c.dof.fstop)}</dd></div>
    <div><dt>${t(l, 'aspect')}</dt><dd>${ltr(c.aspect)}</dd></div></dl>`).join('')}</div>`;
}
function renderPreset({ b, l }: Ctx) {
  return `<div class="blk presets">${b.tokens.renders.map((r: any) => `<dl class="preset"><h4>${esc(tx(r.name, l))} ${ph(l, r.placeholder)}</h4>
    <div><dt>${t(l, 'software')}</dt><dd>${r.software.map((s: any) => ltr(`${s.app} / ${s.engine}`) + (s.free ? (l === 'fa' ? ' (رایگان)' : ' (free)') : '')).join('<br>')}</dd></div>
    <div><dt>${t(l, 'samples')}</dt><dd>${esc(tx(r.samples, l))}</dd></div><div><dt>${t(l, 'resolution')}</dt><dd>${ltr(r.resolution)}</dd></div>
    <div><dt>${t(l, 'colorSpace')}</dt><dd>${ltr(r.colorSpace)}</dd></div><div><dt>${t(l, 'output')}</dt><dd>${ltr(r.output)}</dd></div></dl>`).join('')}</div>`;
}

// ───────────────────────────── دانلود ─────────────────────────────
function download({ b, l, a }: Ctx) {
  const local = a.href?.startsWith('assets/');
  const href = local ? assetUrl(b.brand.id, a.href!) : a.href?.startsWith('/') ? assetUrl(b.brand.id, a.href.slice(1)) : a.href ?? '#';
  return `<a class="blk download" href="${esc(href)}"${local || a.file ? ' download' : ''}><span class="dl-t">${esc(a.label ?? t(l, 'download'))}</span><small dir="ltr">${esc(a.meta ?? '')}</small><b class="dl-i">${iaDl()}</b></a>`;
}

// ───────────────────────────── منابع (فایل‌منیجر به سبک Joisti) ─────────────────────────────
const kb = (l: Lang, n: number) => (n < 1024 ? `${num(l, n)} B` : n < 1024 * 1024 ? `${num(l, Math.max(1, Math.round(n / 1024)))} KB` : `${num(l, Math.round(n / 104857.6) / 10)} MB`);
const FOLDER_SVG = '<svg class="rs-fsvg" viewBox="0 0 64 50" aria-hidden="true"><path class="rs-fb" d="M2 8a5 5 0 0 1 5-5h15.5a5 5 0 0 1 3.6 1.5L30 8.6h27a5 5 0 0 1 5 5V43a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z"/><path class="rs-ff" d="M2 17a5 5 0 0 1 5-5h50a5 5 0 0 1 5 5v26a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z"/></svg>';
function resources({ b, l }: Ctx) {
  const fa = l === 'fa'; const id = b.brand.id;
  const date = formatDate(l, String(b.brand.updated));
  const folders = kitFolders(b);
  const iconSvg = (src: string) => fs.readFileSync(path.join(BRANDS_DIR, id, src), 'utf8').replace(/<\?xml[^>]*>/, '').replace('<svg ', '<svg aria-hidden="true" ');
  const L = { name: fa ? 'نام' : 'Name', kind: fa ? 'نوع' : 'Kind', size: fa ? 'اندازه' : 'Size', added: fa ? 'به‌روزرسانی' : 'Updated', folder: fa ? 'پوشه' : 'Folder', files: (n: number) => (fa ? `${num(l, n)} فایل` : `${n} files`), dl: t(l, 'download'), open: fa ? 'باز کردن' : 'Open' };
  const sym = b.tokens.logos.find((x) => x.id === 'symbol') ?? b.tokens.logos[0];
  const symSrc = assetUrl(id, logoFile(sym, sym.variants?.find((v) => v.color === 'sand')?.color ?? sym.variants?.[0]?.color));
  const inner: Record<string, string> = {
    logos: `<img src="${symSrc}" alt="">`,
    colors: `<span class="rs-dots">${b.tokens.colors.slice(0, 5).map((c) => `<i style="background:${c.hex}"></i>`).join('')}</span>`,
    icons: `<span class="rs-ics">${(folders.find((f) => f.id === 'icons')?.files ?? []).filter((f) => /cube|sphere|light/.test(f.name)).slice(0, 3).map((f) => iconSvg(f.src!)).join('')}</span>`,
    illustrations: (() => { const f = folders.find((x) => x.id === 'illustrations')?.files[0]; return f ? `<img class="rs-ill" src="${assetUrl(id, f.src!)}" alt="">` : ''; })(),
    renders: `<span class="rs-ph">${(folders.find((f) => f.id === 'renders')?.files ?? []).slice(0, 3).map((f) => `<img src="${assetUrl(id, f.src!)}" alt="" loading="lazy">`).join('')}</span>`,
  };
  const act = (href: string, label: string, ext = false) => `<a class="rs-act" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ' download'} aria-label="${esc(label)}">${ext ? iaNe() : iaDl()}</a>`;
  const row = (o: { thumb: string; name: string; sub?: string; kind: string; size: string; action: string; open?: string; cls?: string; attrs?: string }) =>
    `<li class="rs-row${o.cls ? ' ' + o.cls : ''}"${o.attrs ?? ''}><span class="rs-thumb">${o.thumb}</span><span class="rs-name">${o.open ? `<button type="button" class="rs-open" data-rs-open="${o.open}">${esc(o.name)}</button>` : `<span class="rs-n">${esc(o.name)}</span>`}${o.sub ? `<small>${o.sub}</small>` : ''}</span><span class="rs-kind">${o.kind}</span><span class="rs-size"><bdi dir="ltr">${o.size}</bdi></span><span class="rs-date">${date}</span>${o.action}</li>`;
  const fileThumb = (ext: string) => `<span class="rs-file"><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M5 2h10l6 6v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M15 2v6h6"/></svg><b>${esc(ext)}</b></span>`;
  // ریشه
  const rootRows = folders.map((f) => {
    const z = folderZip(b, f.id);
    const sub = f.id === 'colors' ? (fa ? `${num(l, b.tokens.colors.length)} رنگ` : `${b.tokens.colors.length} colors`) : L.files(f.files.length);
    return row({ thumb: `<span class="rs-folder">${FOLDER_SVG}<span class="rs-fin">${inner[f.id] ?? ''}</span></span>`, name: f.name[l], sub, kind: `${L.folder} · ${f.kind}`, size: kb(l, z.length), open: f.id, action: act(assetUrl(id, `kit/${f.id}.zip`), `${L.dl} ${f.name[l]} (ZIP)`) });
  });
  const fontRows = b.tokens.fonts.map((f) => {
    const s = fontSource(f);
    return row({ thumb: `<span class="rs-aa" style="font-family:${esc(fontStack(b, f.id))}">${f.script === 'arabic' ? 'آب' : 'Aa'}</span>`, name: f.family, sub: f.brandFont ? (fa ? `جایگزین وب ${esc(f.brandFont.family)}` : `Web stand-in for ${esc(f.brandFont.family)}`) : (fa ? 'فونت اصلی' : 'Primary typeface'), kind: `${fa ? 'فونت' : 'Font'} · ${esc(f.license.name)}`, size: '—', action: act(s.url, `${s.name}: ${f.family}`, true), attrs: ` data-cursor="${esc(fa ? `دریافت از ${s.name}` : `Get it on ${s.name}`)}"` });
  });
  const mdRows = (['fa', 'en'] as const).filter((x) => b.brand.languages.includes(x)).map((x) => {
    const f = x === 'fa' ? 'brand.fa.md' : 'brand.md';
    const size = new TextEncoder().encode(buildBrandMd(b, x, 'https://example.com/')).length;
    return row({ thumb: fileThumb('MD'), name: f, sub: fa ? (x === 'fa' ? 'گاید برای هوش مصنوعی، فارسی' : 'گاید برای هوش مصنوعی، انگلیسی') : (x === 'fa' ? 'Brand file for AI, Persian' : 'Brand file for AI, English'), kind: 'Markdown', size: kb(l, size), action: act(assetUrl(id, f), `${L.dl} ${f}`) });
  });
  // زیرپوشه‌ها
  const panels = folders.map((f) => {
    const rows = f.id === 'colors'
      ? b.tokens.colors.map((c) => row({ thumb: `<span class="rs-sw" style="background:${c.hex}"></span>`, name: tx(c.name, l), sub: `<code dir="ltr">${c.hex.toUpperCase()}</code>`, kind: 'HEX', size: '—', action: `<button type="button" class="rs-act" data-copy="${c.hex.toUpperCase()}" data-done="${esc(t(l, 'copied'))}" aria-label="${esc(t(l, 'copy'))} ${c.hex.toUpperCase()}"><span class="cp" aria-hidden="true">${SVG.copy}${SVG.check}</span></button>` })).join('')
        + f.files.map((x) => row({ thumb: fileThumb(x.name.split('.').pop()!.toUpperCase()), name: x.name, kind: x.name.split('.').pop()!.toUpperCase(), size: kb(l, x.data.length), action: act(assetUrl(id, `kit/colors.zip`), `${L.dl} colors.zip`) })).join('')
      : f.files.map((x) => {
        const ext = x.name.split('.').pop()!.toUpperCase();
        const th = f.id === 'icons' ? `<span class="rs-ic1">${iconSvg(x.src!)}</span>` : `<span class="rs-img${f.id === 'logos' ? ' rs-logo' : ''}${f.id === 'logos' && /ink|midnight|umber/.test(x.name) ? ' rs-light' : ''}"><img src="${assetUrl(id, x.src!)}" alt="" loading="lazy"></span>`;
        return row({ thumb: th, name: x.name, kind: ext, size: kb(l, x.data.length), action: act(assetUrl(id, x.src!), `${L.dl} ${x.name}`) });
      }).join('');
    return `<ul class="rs-list" data-rs-panel="${f.id}" data-rs-title="${esc(f.name[l])}" hidden>${rows}</ul>`;
  }).join('');
  return `<div class="blk rs" data-rs data-view="list">
    <div class="rs-bar"><h2 class="rs-title"><button type="button" class="rs-crumb0" data-rs-root>${fa ? 'منابع' : 'Resources'}</button><span class="rs-crumb" data-rs-crumb hidden><i>/</i><b></b></span></h2>
      <div class="rs-tools"><div class="rs-views" role="group" aria-label="${fa ? 'نمایش' : 'View'}"><button type="button" data-rs-view="list" aria-pressed="true" aria-label="${fa ? 'فهرست' : 'List'}">${SVG.list}</button><button type="button" data-rs-view="grid" aria-pressed="false" aria-label="${fa ? 'شبکه' : 'Grid'}">${SVG.grid}</button></div>
      <a class="rs-all" href="${assetUrl(id, 'brand-kit.zip')}" download>${iaDl()}${fa ? 'دانلود همه' : 'Download all'}</a></div></div>
    <div class="rs-head" aria-hidden="true"><span>${L.name}</span><span>${L.kind}</span><span>${L.size}</span><span>${L.added}</span><span></span></div>
    <ul class="rs-list" data-rs-panel="">${rootRows.join('')}${fontRows.join('')}${mdRows.join('')}</ul>${panels}
  </div>`;
}

export const DATA_BLOCKS: Record<string, (c: Ctx) => string> = {
  'color-palette': colorPalette, 'color-usage': colorUsage, 'color-combos': colorCombos, 'color-misuse': colorMisuse, 'contrast-matrix': contrastMatrix,
  resources,
  'logo-cards': logoCards, 'logo-grid': logoCards, 'logo-pairs': logoPairs, 'clear-space': clearSpace, 'logo-misuse': logoMisuse,
  'type-specimen': typeSpecimen, 'type-tester': typeTester, 'type-scale': typeScale,
  easing, 'motion-demos': motionDemos, 'layout-grid': layoutGrid, patterns,
  'icon-set': iconSet, 'icon-grid': iconGrid, 'icon-sizes': iconSizes, mockup, 'dither-maker': ditherMaker,
  'model-viewer': modelViewer, 'material-grid': materialGrid, 'light-setup': lightSetup,
  'camera-preset': cameraPreset, 'render-preset': renderPreset, download,
};
// بلوک‌هایی که محتوای Markdown خودشان را نگه می‌دارند
export const WRAP_BLOCKS = ['do-dont', 'values', 'timeline', 'spectrum', 'quote', 'placeholder', 'proposal', 'image-grid', 'gallery', 'note', 'principles', 'rules'];
// بلوک‌هایی که در ستون متن (کنار عنوان سکشن) می‌مانند؛ بقیه تمام‌عرض زیر آن می‌آیند
export const TEXT_BLOCKS = ['note', 'placeholder', 'proposal', 'timeline', 'spectrum', 'principles'];
