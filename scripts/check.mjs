// اعتبارسنج محتوا (اسپک ۲ و ۳): خطا ساخت را متوقف می‌کند، هشدار فقط گزارش می‌شود.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
const root = process.cwd();
let errors = 0, warns = 0;
const err = (m) => { errors++; console.error('✗ ' + m); };
const warn = (m) => { warns++; console.warn('⚠ ' + m); };
const BIDI = /[‪-‮⁦-⁩]/;
const KNOWN = ['color-palette','color-usage','color-combos','color-misuse','contrast-matrix','logo-grid','logo-cards','logo-pairs','logo-misuse','clear-space','type-specimen','type-tester','type-scale','easing','motion-demos','layout-grid','patterns','icon-set','icon-grid','icon-sizes','mockup','dither-maker','model-viewer','material-grid','light-setup','camera-preset','render-preset','download','resources','do-dont','values','voice','practice','timeline','spectrum','quote','placeholder','proposal','image-grid','gallery','note','principles','rules'];

for (const id of fs.readdirSync(path.join(root, 'brands'))) {
  const dir = path.join(root, 'brands', id);
  const yf = path.join(dir, 'brand.yaml');
  if (!fs.existsSync(yf)) continue;
  let b;
  try { b = YAML.parse(fs.readFileSync(yf, 'utf8')); } catch (e) { err(`${id}/brand.yaml: YAML نامعتبر — ${e.message}`); continue; }
  const colorIds = new Set((b.tokens?.colors ?? []).map((c) => c.id));
  // ارجاع‌ها
  const refs = JSON.stringify(b).match(/"ref":"colors\.([\w-]+)"/g) ?? [];
  for (const r of refs) { const c = r.match(/colors\.([\w-]+)/)[1]; if (!colorIds.has(c)) err(`${id}: رنگ «${c}» تعریف نشده`); }
  // فایل‌های لوگو
  for (const l of b.tokens?.logos ?? []) for (const f of Object.values(l.files ?? {})) if (!fs.existsSync(path.join(dir, f))) err(`${id}: فایل لوگو پیدا نشد: ${f}`);
  // placeholderها
  const ph = (JSON.stringify(b).match(/"placeholder":true/g) ?? []).length;
  if (ph) warn(`${id}/brand.yaml: ${ph} مقدار هنوز placeholder است`);
  // parts باید فقط فصل‌های فعال را داشته باشد
  for (const p of b.parts ?? []) for (const c of p.chapters) if (!b.chapters.includes(c)) warn(`${id}: فصل «${c}» در parts هست ولی در chapters نیست`);
  // فصل‌ها
  for (const ch of b.chapters ?? []) {
    const files = {};
    for (const lang of b.brand.languages) {
      const f = path.join(dir, 'chapters', lang, `${ch}.md`);
      if (!fs.existsSync(f)) { (lang === b.brand.defaultLanguage ? err : warn)(`${id}/${lang}/${ch}.md وجود ندارد${lang !== b.brand.defaultLanguage ? ' (ترجمه نشده)' : ''}`); continue; }
      const s = fs.readFileSync(f, 'utf8'); files[lang] = s;
      if (BIDI.test(s)) warn(`${id}/${lang}/${ch}.md: کاراکتر نامرئی کنترل جهت دارد (موتور پاکش می‌کند)`);
      for (const m of s.matchAll(/^\s*:::\s*([a-z][\w-]*)/gm)) if (!KNOWN.includes(m[1])) err(`${id}/${lang}/${ch}.md: بلوک ناشناخته «${m[1]}»`);
      if (lang === 'fa') {
        const lines = s.split('\n');
        lines.forEach((ln, i) => {
          if (/^\s*-\s*(غلط|Don)/.test(ln)) return; // نمونه‌های «غلط» عمداً غلط‌اند
          if (/(^|[\s«(])(ن?می) (?=[؀-ۿ])/.test(ln)) warn(`${id}/fa/${ch}.md:${i + 1}: «می» بدون نیم‌فاصله؟`);
          if (/[؀-ۿ] (ها|های|هایی)(?=[\s،.؛:!؟)]|$)/.test(ln)) warn(`${id}/fa/${ch}.md:${i + 1}: «ها» جدا نوشته شده؟`);
          if (/[٠-٩]/.test(ln) && !/عربی/.test(ln)) warn(`${id}/fa/${ch}.md:${i + 1}: رقم عربی (٠–٩) به‌جای فارسی`);
          if (/ـ/.test(ln)) warn(`${id}/fa/${ch}.md:${i + 1}: کشیده (ـ) در متن`);
        });
      }
    }
    // ساختار en باید با fa یکی باشد
    if (files.fa && files.en) {
      const sig = (s) => [...s.matchAll(/^(##\s.*\{#([\w-]+)\}|:::\s*([a-z][\w-]*))/gm)].map((m) => m[2] ?? m[3]).join(',');
      if (sig(files.fa) !== sig(files.en)) warn(`${id}/${ch}: ترتیب سکشن‌ها/بلوک‌های en با fa فرق دارد`);
    }
  }
}
console.log(`\n${errors} خطا، ${warns} هشدار`);
process.exit(errors ? 1 : 0);
