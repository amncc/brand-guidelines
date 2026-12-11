// ساخت brand.md (انگلیسی) و brand.fa.md (فارسی) از همان داده — هرگز دستی نوشته نمی‌شود (اسپک ۲.۵)
import type { Brand } from './brand';
import { color, font, hexToRgb, loadChapter, rgbToCmykApprox, tx } from './brand';
import { formatDate, localizeDigits, type Lang } from './i18n';

const H = {
  fa: { guide: 'گاید زنده', version: 'نسخه', updated: 'به‌روزرسانی', ai: 'دستورهای AI (اول این را بخوان)', colors: 'رنگ‌ها', type: 'تایپوگرافی',
    rtl: 'قواعد RTL، ارقام و متن فارسی', logo: 'لوگو', motion: 'حرکت', voice: 'زبان و لحن', d3: 'سه‌بعدی', ph: 'جای خالی',
    phNote: 'مقدارهایی که با ⚠ جای خالی علامت خورده‌اند هنوز نهایی نیستند.', role: 'نقش', usage: 'سهم', name: 'نام',
    family: 'خانواده', script: 'خط', weights: 'وزن', license: 'مجوز', fallback: 'جایگزین', file: 'فایل', min: 'حداقل اندازه', clear: 'حریم',
    material: 'متریال', base: 'رنگ پایه', rough: 'زبری', metal: 'فلزی', generated: 'این فایل خودکار از brand.yaml و فصل‌های گاید ساخته شده است.' },
  en: { guide: 'Live guide', version: 'Version', updated: 'Updated', ai: 'AI directives (read first)', colors: 'Colours', type: 'Typography',
    rtl: 'RTL, digits and Persian text rules', logo: 'Logo', motion: 'Motion', voice: 'Language and voice', d3: '3D', ph: 'placeholder',
    phNote: 'Values marked ⚠ placeholder are not final.', role: 'Role', usage: 'Usage', name: 'Name',
    family: 'Family', script: 'Script', weights: 'Weights', license: 'Licence', fallback: 'Fallback', file: 'File', min: 'Min size', clear: 'Clear space',
    material: 'Material', base: 'Base colour', rough: 'Roughness', metal: 'Metallic', generated: 'This file is generated automatically from brand.yaml and the guide chapters.' },
};

const RTL_RULES = {
  fa: [
    'جهت: صفحه‌ی فارسی `dir="rtl"`؛ لوگو، عکس، رندر 3D، کد و مقادیر فنی هرگز آینه نمی‌شوند.',
    'ارقام: در متن فارسی ارقام فارسی (۰–۹، U+06F0–U+06F9)، نه ارقام عربی (٤٥٦). کدهای رنگ، CSS و مقادیر فنی همیشه لاتین.',
    'تاریخ: در متن فارسی شمسی (مثلاً ۲۰ آذر ۱۴۰۵)؛ در داده همیشه ISO.',
    'نیم‌فاصله (ZWNJ) الزامی: «می‌شود»، «طراحی‌ها»، «امین‌ایکس‌دیزاین».',
    'فاصله‌ی بین حروف (letter-spacing) برای فارسی همیشه صفر. فارسی ایتالیک و حروف بزرگ ندارد؛ تأکید با وزن یا رنگ.',
    'متن فارسی justify نمی‌شود و کشیده (ـ U+0640) درج نمی‌شود.',
    'نشانه‌گذاری فارسی: ، ؛ ؟ « ». کاراکترهای نامرئی کنترل جهت (U+202A–U+202E، U+2066–U+2069) ممنوع.',
    'ارتفاع خط: بدنه‌ی فارسی ۱٫۸ تا ۲٫۰، لاتین ۱٫۴ تا ۱٫۶.',
  ],
  en: [
    'Direction: Persian pages use `dir="rtl"`; logos, photos, 3D renders, code and technical values never mirror.',
    'Digits: Persian text uses Persian digits (U+06F0–U+06F9), not Arabic-Indic (U+0660–U+0669). Colour codes, CSS and technical values always use Latin digits.',
    'Dates: Solar Hijri in Persian text (e.g. ۲۰ آذر ۱۴۰۵); ISO in data.',
    'ZWNJ (U+200C) is required in Persian words such as «می‌شود».',
    'Letter-spacing is always 0 for Persian. Persian has no italics or capitals; emphasise with weight or colour.',
    'Never justify Persian text and never insert tatweel (ـ U+0640).',
    'Use Persian punctuation: ، ؛ ؟ « ». Invisible bidi control characters (U+202A–U+202E, U+2066–U+2069) are forbidden.',
    'Line height: Persian body 1.8–2.0, Latin 1.4–1.6.',
  ],
};

export function buildBrandMd(b: Brand, l: Lang, liveUrl: string): string {
  const h = H[l];
  const n = (s: string | number) => (l === 'fa' ? localizeDigits(String(s)) : String(s));
  const ph = (on?: boolean) => (on ? ` ⚠ ${h.ph}` : '');
  const tk = b.tokens;
  const out: string[] = [];
  out.push(`# ${tx(b.brand.name, l)} — ${l === 'fa' ? b.brand.name.en : b.brand.name.fa}`, '');
  if (b.brand.tagline) out.push(`> ${tx(b.brand.tagline, l)}${ph((b.brand.tagline as any).placeholder)}`, '');
  out.push(`- ${h.guide}: ${liveUrl}`, `- ${h.version}: ${b.brand.version}`, `- ${h.updated}: ${formatDate(l, String(b.brand.updated))} (${b.brand.updated})`, '', `_${h.generated} ${h.phNote}_`, '');

  if (b.ai) { out.push(`## ${h.ai}`, ''); b.ai.directives.forEach((d, i) => out.push(`${i + 1}. ${tx(d, l)}`)); out.push(''); }

  out.push(`## ${h.colors}`, '', `| id | ${h.name} | HEX | RGB | CMYK | ${h.role} | ${h.usage} |`, '|---|---|---|---|---|---|---|');
  for (const c of tk.colors) {
    const rgb = hexToRgb(c.hex); const cmyk = c.cmyk ?? rgbToCmykApprox(rgb);
    out.push(`| \`${c.id}\` | ${tx(c.name, l)}${ph(c.placeholder)} | \`${c.hex.toUpperCase()}\` | \`${rgb.join(', ')}\` | \`${cmyk.join(', ')}\`${c.cmyk ? '' : ' ~'} | ${c.role} | ${c.usage != null ? n(Math.round(c.usage * 100)) + (l === 'fa' ? '٪' : '%') : '—'} |`);
  }
  out.push('');

  out.push(`## ${h.type}`, '', `| id | ${h.family} | ${h.script} | ${h.weights} | ${h.license} | ${h.fallback} |`, '|---|---|---|---|---|---|');
  for (const f of tk.fonts) out.push(`| \`${f.id}\` | ${f.family} | ${f.script} | ${f.weights.join('–')} | ${f.license.name}${f.license.redistributable ? '' : ' (no redistribution)'} | ${f.fallback ?? '—'} |`);
  out.push('', l === 'fa' ? '**نقش‌ها:**' : '**Roles:**', '');
  for (const [role, v] of Object.entries(b.theme.fontRoles)) out.push(`- ${role}: ${typeof v === 'string' ? font(b, v).family : `fa → ${font(b, v.fa).family}, en → ${font(b, v.en).family}`}`);
  for (const f of tk.fonts) if (f.note) out.push(`- ${f.family}: ${tx(f.note, l)}`);
  for (const f of tk.fonts) if (f.brandFont) out.push(l === 'fa'
    ? `- **فونت اصلی برند ${f.brandFont.family}** (طراح: ${f.brandFont.designer ?? '—'}) — در فایل‌های طراحی. روی وب جایگزینش ${f.family} است. لایسنس: ${f.brandFont.license}.`
    : `- **Brand font ${f.brandFont.family}** (designer: ${f.brandFont.designer ?? '—'}) — use in design files. On the web its substitute is ${f.family}. Licence: ${f.brandFont.license}.`);
  out.push('', l === 'fa' ? '**مقیاس:**' : '**Scale:**', '', '| id | role | size (px) | weight | leading fa | leading en |', '|---|---|---|---|---|---|');
  for (const s of tk.typeScale) out.push(`| \`${s.id}\` | ${s.role} | ${s.size} | ${s.weight} | ${s.leading.fa} | ${s.leading.en} |`);
  out.push('', `### ${h.rtl}`, '', ...RTL_RULES[l].map((r) => `- ${r}`), '');

  out.push(`## ${h.logo}`, '', `| id | ${h.name} | ${h.file} | ${h.min} | ${h.clear} |`, '|---|---|---|---|---|');
  for (const g of tk.logos) out.push(`| \`${g.id}\` | ${tx(g.name, l)}${ph(g.placeholder)} | ${liveUrl.replace(/\/(fa|en)\/?$/, '')}/${g.files.svg} | ${g.minSize ? `${g.minSize.px}px${g.minSize.mm ? ` / ${g.minSize.mm}mm` : ''}` : '—'} | ${g.clearSpace ?? '—'} |`);
  out.push('');

  out.push(`## ${h.motion}`, '', '```css', ':root {');
  for (const e of tk.motion.easings) {
    out.push(`  --ease-${e.id}: cubic-bezier(${e.bezier.join(', ')});`);
    for (const [k, ms] of Object.entries(e.durations)) out.push(`  --duration-${k}: ${ms}ms;`);
  }
  out.push('}', '```', '');

  const voice = loadChapter(b.brand.id, 'language', l);
  if (voice) {
    out.push(`## ${h.voice}`, '');
    // متن فصل زبان، بدون directiveها
    out.push(voice.body.replace(/^:::.*$/gm, '').replace(/\{#[\w-]+\}/g, '').replace(/^## /gm, '### ').replace(/\n{3,}/g, '\n\n').trim(), '');
  }

  if (tk.materials.length) {
    out.push(`## ${h.d3}`, '', `| id | ${h.material} | ${h.base} | ${h.rough} | ${h.metal} | IOR |`, '|---|---|---|---|---|---|');
    for (const m of tk.materials) out.push(`| \`${m.id}\` | ${tx(m.name, l)}${ph(m.placeholder)} | \`${color(b, m.baseColor.ref).hex}\` | ${m.roughness} | ${m.metallic} | ${m.ior ?? '—'} |`);
    for (const r of tk.renders as any[]) out.push('', `- ${tx(r.name, l)}: ${r.software.map((s: any) => `${s.app}/${s.engine}`).join(', ')} · ${r.resolution} · ${r.colorSpace} · ${r.output}`);
    out.push('');
  }
  return out.join('\n');
}
