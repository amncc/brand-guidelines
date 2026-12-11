// بلوک‌های داده‌محور: داده را با شناسه از brand.yaml می‌گیرند و HTML می‌سازند.
// بلوک‌هایی که محتوای Markdown دارند (do-dont، values، timeline، ...) در markdown.ts ساختار می‌گیرند.
import type { Brand } from './brand';
import { color, contrast, font, fontStack, hexToRgb, linearRgb, rgbToCmykApprox, themeHex, tx } from './brand';
import { esc, num, t, type Lang } from './i18n';
import { assetUrl } from './paths';

type Attrs = Record<string, string | undefined>;
type Ctx = { b: Brand; l: Lang; a: Attrs };
const list = (s?: string) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : null);
const ph = (l: Lang, on?: boolean) => (on ? `<span class="ph-badge" title="${esc(t(l, 'placeholderNote'))}">${t(l, 'placeholder')}</span>` : '');
const ltr = (s: string) => `<span dir="ltr" class="mono">${esc(s)}</span>`;
const copyBtn = (value: string, l: Lang, label?: string) =>
  `<button type="button" class="copy" data-copy="${esc(value)}" data-done="${esc(t(l, 'copied'))}">${esc(label ?? t(l, 'copy'))}</button>`;

function colorPalette({ b, l, a }: Ctx) {
  const ids = list(a.colors);
  const cs = ids ? ids.map((id) => color(b, id)) : b.tokens.colors;
  const cards = cs.map((c) => {
    const rgb = hexToRgb(c.hex);
    const cmyk = c.cmyk ?? rgbToCmykApprox(rgb);
    const fg = contrast(c.hex, '#FFFFFF') > contrast(c.hex, '#000000') ? '#FFFFFF' : '#000000';
    const vals = { hex: c.hex.toUpperCase(), rgb: `rgb(${rgb.join(', ')})`, cmyk: `cmyk(${cmyk.join(', ')})${c.cmyk ? '' : ' ~'}` };
    return `<li class="swatch" style="--sw:${c.hex};--sw-fg:${fg}">
      <div class="swatch-chip"><span class="swatch-name">${esc(tx(c.name, l))}</span>${ph(l, c.placeholder)}</div>
      <dl class="swatch-vals">
        ${(['hex', 'rgb', 'cmyk'] as const).map((k) => `<div data-fmt="${k}"${k === 'hex' ? '' : ' hidden'}><dt>${k.toUpperCase()}</dt><dd>${ltr(vals[k])}${k === 'cmyk' && !c.cmyk ? ` <small>${t(l, 'approx')}</small>` : ''}</dd>${copyBtn(vals[k], l)}</div>`).join('')}
      </dl></li>`;
  }).join('');
  return `<div class="blk palette" data-palette>
    <div class="fmt-switch" role="group">${['hex', 'rgb', 'cmyk'].map((k, i) => `<button type="button" data-fmt-btn="${k}" aria-pressed="${i === 0}">${k.toUpperCase()}</button>`).join('')}</div>
    <ul class="swatches">${cards}</ul></div>`;
}

function colorUsage({ b, l }: Ctx) {
  const cs = b.tokens.colors.filter((c) => c.usage);
  const total = cs.reduce((s, c) => s + (c.usage ?? 0), 0) || 1;
  return `<figure class="blk usage"><div class="usage-bar">${cs.map((c) => `<span style="flex:${c.usage};background:${c.hex}" title="${esc(tx(c.name, l))}"></span>`).join('')}</div>
    <figcaption><ul>${cs.map((c) => `<li><i style="background:${c.hex}"></i>${esc(tx(c.name, l))} <b>${num(l, Math.round(((c.usage ?? 0) / total) * 100))}٪</b></li>`.replace('٪', l === 'fa' ? '٪' : '%')).join('')}</ul></figcaption></figure>`;
}

function contrastMatrix({ b, l, a }: Ctx) {
  const ids = list(a.colors);
  const cs = ids ? ids.map((id) => color(b, id)) : b.tokens.colors;
  const head = cs.map((c) => `<th scope="col"><i style="background:${c.hex}"></i>${esc(tx(c.name, l))}</th>`).join('');
  const rows = cs.map((bg) => `<tr><th scope="row"><i style="background:${bg.hex}"></i>${esc(tx(bg.name, l))}</th>${cs.map((fg) => {
    if (fg.id === bg.id) return '<td class="na">—</td>';
    const r = contrast(fg.hex, bg.hex);
    const grade = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA18' : 'fail';
    const label = grade === 'AA18' ? t(l, 'large') : grade === 'fail' ? t(l, 'fail') : grade;
    return `<td class="g-${grade}" style="background:${bg.hex};color:${fg.hex}"><span class="cm-aa">${l === 'fa' ? 'آ' : 'Aa'}</span><small>${num(l, r.toFixed(1))} · ${esc(label)}</small></td>`;
  }).join('')}</tr>`).join('');
  return `<div class="blk contrast"><table><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function logoGrid({ b, l, a }: Ctx) {
  const ids = list(a.logos);
  const ls = ids ? ids.map((id) => b.tokens.logos.find((x) => x.id === id)!).filter(Boolean) : b.tokens.logos;
  const bgs = (list(a.backgrounds) ?? []).map((id) => color(b, id).hex);
  if (!bgs.length) bgs.push(themeHex(b, b.theme.background));
  return `<div class="blk logo-grid">${ls.map((lg) => {
    const svg = lg.files.svg ? assetUrl(b.brand.id, lg.files.svg) : '';
    return `<figure class="logo-card">
      <div class="logo-stage-row" style="--cols:${bgs.length}">${bgs.map((hex) => `<div class="logo-stage" style="background:${hex}"><img src="${svg}" alt="${esc(tx(lg.name, l))}" loading="lazy"></div>`).join('')}</div>
      <figcaption><span>${esc(tx(lg.name, l))} ${ph(l, lg.placeholder)}</span>
        ${lg.minSize ? `<small>${t(l, 'minSize')}: ${num(l, lg.minSize.px)}px${lg.minSize.mm ? ` / ${num(l, lg.minSize.mm)}mm` : ''}</small>` : ''}
        ${svg ? `<a class="dl" href="${svg}" download>${t(l, 'download')} SVG</a>` : ''}</figcaption></figure>`;
  }).join('')}</div>`;
}

function clearSpace({ b, l, a }: Ctx) {
  const lg = b.tokens.logos.find((x) => x.id === a.logo) ?? b.tokens.logos[0];
  const svg = assetUrl(b.brand.id, lg.files.svg);
  const x = parseFloat(lg.clearSpace ?? '1');
  return `<figure class="blk clear-space" style="--x:${x}">
    <div class="cs-box"><div class="cs-zone"><img src="${svg}" alt="${esc(tx(lg.name, l))}"></div></div>
    <figcaption>${t(l, 'clearSpace')}: ${ltr(lg.clearSpace ?? '1x')} — ${esc(a.x ?? (l === 'fa' ? 'x = ارتفاع نشانه' : 'x = symbol height'))} ${ph(l, lg.placeholder)}</figcaption></figure>`;
}

const SPEC = {
  arabic: { big: 'آب', chars: 'ا ب پ ت ث ج چ ح خ د ذ ر ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن و ه ی', digits: '۰۱۲۳۴۵۶۷۸۹', punct: '، ؛ ؟ « » ( ) ! ٪ ٫' },
  latin: { big: 'Aa', chars: 'A B C D E F G H I J K L M N O P Q R S T U V W X Y Z a b c d e f g h i j k l m n o p q r s t u v w x y z', digits: '0123456789', punct: '. , ; : ? ! “ ” ( ) & % @' },
};
function typeSpecimen({ b, l, a }: Ctx) {
  const ids = list(a.fonts) ?? b.tokens.fonts.map((f) => f.id);
  return `<div class="blk specimens">${ids.map((id) => {
    const f = font(b, id); const s = SPEC[f.script];
    const lang = f.script === 'arabic' ? 'fa' : 'en';
    return `<article class="specimen" lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}" style="font-family:${esc(fontStack(b, id))}">
      <div class="spec-big">${s.big}</div>
      <div class="spec-meta" dir="${l === 'fa' ? 'rtl' : 'ltr'}" lang="${l}"><h4>${esc(f.family)}</h4>
        <p>${t(l, 'weights')}: ${num(l, f.weights.join('–'))} · ${t(l, 'license')}: ${ltr(f.license.name)}</p>
        ${f.note ? `<p class="note">${esc(tx(f.note, l))}</p>` : ''}
        ${f.brandFont ? `<p class="brand-font">${l === 'fa' ? 'جایگزین وب برای' : 'Web substitute for'} <b dir="ltr">${esc(f.brandFont.family)}</b></p>` : ''}</div>
      <p class="spec-chars">${s.chars}</p><p class="spec-digits">${s.digits}</p><p class="spec-punct">${s.punct}</p></article>`;
  }).join('')}</div>`;
}

function typeTester({ b, l, a }: Ctx) {
  const role = (a.role ?? 'display') as 'display' | 'body';
  const fa = b.theme.fontRoles[role].fa, en = b.theme.fontRoles[role].en;
  const sample = { fa: a.fa ?? 'برند زنده، گاید زنده؛ ۱۴۰۵', en: a.en ?? 'A living brand, a living guide — 2026' };
  return `<div class="blk tester" data-tester>
    <div class="tester-ctl"><label>${t(l, 'size')} <input type="range" min="14" max="120" value="${role === 'display' ? 56 : 22}" data-size></label><output dir="ltr" data-size-out>${role === 'display' ? 56 : 22}px</output></div>
    <div class="tester-pair">
      <div contenteditable="true" spellcheck="false" lang="fa" dir="rtl" style="font-family:${esc(fontStack(b, fa))}" data-tester-text>${esc(sample.fa)}</div>
      <div contenteditable="true" spellcheck="false" lang="en" dir="ltr" style="font-family:${esc(fontStack(b, en))}" data-tester-text>${esc(sample.en)}</div>
      <div contenteditable="true" spellcheck="false" lang="fa" dir="rtl" class="mixed" style="font-family:${esc(fontStack(b, en))}, ${esc(fontStack(b, fa))}" data-tester-text>${l === 'fa' ? 'متن مخلوط با' : 'Mixed text with'} <bdi lang="en">AminXDesign</bdi> ${l === 'fa' ? 'و ارقام ۲۰۲۶' : 'and digits ۲۰۲۶'}</div>
    </div>
    <p class="tester-names"><span>${esc(font(b, fa).family)}</span> ↔ <span>${esc(font(b, en).family)}</span></p></div>`;
}

function typeScale({ b, l }: Ctx) {
  return `<div class="blk type-scale">${b.tokens.typeScale.map((s) => {
    const fid = b.theme.fontRoles[s.role][l];
    const f = font(b, fid);
    const size = s.size * (f.sizeAdjust ?? 1);
    return `<div class="ts-row"><div class="ts-meta">${ltr(s.id)}<small>${num(l, s.size)}px · ${num(l, s.weight)} · ${l === 'fa' ? 'ارتفاع خط' : 'leading'} ${num(l, s.leading[l])}</small></div>
      <div class="ts-sample" style="font-family:${esc(fontStack(b, fid))};font-size:min(${size}px, ${(size / 6).toFixed(2)}vw + 1rem);font-weight:${s.weight};line-height:${s.leading[l]}">${l === 'fa' ? 'هویت، حرکت، عمق' : 'Identity, motion, depth'}</div></div>`;
  }).join('')}</div>`;
}

function easing({ b, l, a }: Ctx) {
  const e = b.tokens.motion.easings.find((x) => x.id === (a.id ?? 'brand')) ?? b.tokens.motion.easings[0];
  const [x1, y1, x2, y2] = e.bezier;
  const css = `cubic-bezier(${e.bezier.join(', ')})`;
  const durs = Object.entries(e.durations);
  // منحنی همیشه چپ‌به‌راست (محور زمان)؛ آینه نمی‌شود
  return `<div class="blk easing" style="--ease:${css}" data-easing>
    <svg viewBox="-0.05 -0.25 1.1 1.5" class="ease-curve" dir="ltr" aria-hidden="true"><path d="M0 1 L1 0" class="ease-guide"/><path d="M0 1 C${x1} ${1 - y1} ${x2} ${1 - y2} 1 0" class="ease-path"/><line x1="0" y1="1" x2="${x1}" y2="${1 - y1}" class="ease-handle"/><line x1="1" y1="0" x2="${x2}" y2="${1 - y2}" class="ease-handle"/><circle cx="${x1}" cy="${1 - y1}" r=".025"/><circle cx="${x2}" cy="${1 - y2}" r=".025"/></svg>
    <div class="ease-side"><h4>${esc(tx(e.name, l))} ${ph(l, e.placeholder)}</h4>
      <div class="ease-tracks">${durs.map(([k, ms]) => `<div class="ease-track"><span class="ease-label">${esc(k)} · ${num(l, ms)}ms</span><div class="rail"><i style="--dur:${ms}ms"></i></div></div>`).join('')}</div>
      <button type="button" class="play" data-play>${t(l, 'play')} ▶</button>
      <div class="ease-code"><code dir="ltr">${esc(css)}</code>${copyBtn(css, l, `${t(l, 'copy')} CSS`)}</div></div></div>`;
}

function modelViewer({ b, l, a }: Ctx) {
  const m = b.tokens.models.find((x: any) => x.id === (a.model ?? 'cover'));
  if (!m?.src) return `<div class="blk model empty"><div class="model-ph" aria-hidden="true"><div class="cube"><i></i><i></i><i></i><i></i><i></i><i></i></div></div><p>${t(l, 'noModel')} ${ph(l, true)}</p></div>`;
  return `<div class="blk model"><model-viewer src="${assetUrl(b.brand.id, m.src)}" ${m.poster ? `poster="${assetUrl(b.brand.id, m.poster)}"` : ''} camera-controls touch-action="pan-y" loading="lazy" shadow-intensity="1" alt="${esc(tx(m.name, l))}"></model-viewer></div>`;
}

function materialGrid({ b, l }: Ctx) {
  return `<div class="blk materials">${b.tokens.materials.map((m) => {
    const c = color(b, m.baseColor.ref);
    const gloss = 1 - m.roughness;
    return `<figure class="material"><div class="sphere" style="--base:${c.hex};--gloss:${gloss.toFixed(2)};--metal:${m.metallic}"></div>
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

function download({ b, l, a }: Ctx) {
  const href = a.href?.startsWith('assets/') ? assetUrl(b.brand.id, a.href) : a.href ?? '#';
  return `<a class="blk download" href="${esc(href)}"${a.href?.startsWith('assets/') ? ' download' : ''}><span>${esc(a.label ?? t(l, 'download'))}</span><small dir="ltr">${esc(a.meta ?? '')}</small><b aria-hidden="true">↓</b></a>`;
}

export const DATA_BLOCKS: Record<string, (c: Ctx) => string> = {
  'color-palette': colorPalette, 'color-usage': colorUsage, 'contrast-matrix': contrastMatrix,
  'logo-grid': logoGrid, 'clear-space': clearSpace,
  'type-specimen': typeSpecimen, 'type-tester': typeTester, 'type-scale': typeScale,
  easing, 'model-viewer': modelViewer, 'material-grid': materialGrid, 'light-setup': lightSetup,
  'camera-preset': cameraPreset, 'render-preset': renderPreset, download,
};
// بلوک‌هایی که محتوای Markdown خودشان را نگه می‌دارند
export const WRAP_BLOCKS = ['do-dont', 'values', 'timeline', 'spectrum', 'quote', 'placeholder', 'image-grid', 'note'];
