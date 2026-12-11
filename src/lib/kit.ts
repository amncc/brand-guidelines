// پوشه‌های دانلودی برند: هم بسته‌ی کامل (brand-kit.zip) و هم زیپ هر پوشه (kit/<id>.zip) و هم صفحه‌ی منابع از این‌جا می‌خوانند.
// هیچ فایل فونتی این‌جا نیست؛ فونت تجاری هرگز وارد بسته‌ی عمومی نمی‌شود.
import fs from 'node:fs';
import path from 'node:path';
import { zipSync, strToU8 } from 'fflate';
import type { Brand } from './brand';
import { BRANDS_DIR, hexToRgb, rgbToCmykApprox } from './brand';

export type KitFile = { name: string; data: Uint8Array; src?: string };
export type KitFolder = { id: string; name: { fa: string; en: string }; kind: string; files: KitFile[] };

const FOLDERS: { id: string; dir: string; ext: RegExp; kind: string; name: { fa: string; en: string } }[] = [
  { id: 'logos', dir: 'logo', ext: /\.svg$/, kind: 'SVG', name: { fa: 'لوگوها', en: 'Logo suite' } },
  { id: 'icons', dir: 'icons', ext: /\.svg$/, kind: 'SVG', name: { fa: 'آیکن‌ها', en: 'Icon set' } },
  { id: 'illustrations', dir: 'illustrations', ext: /\.svg$/, kind: 'SVG', name: { fa: 'تصویرسازی‌ها', en: 'Illustrations' } },
  { id: 'renders', dir: 'photos', ext: /\.(jpe?g|png|webp)$/, kind: 'JPG', name: { fa: 'رندرها', en: 'Renders' } },
];

export function colorTokens(b: Brand) {
  return b.tokens.colors.map((c) => ({ id: c.id, name: c.name, hex: c.hex.toUpperCase(), rgb: hexToRgb(c.hex), cmyk: c.cmyk ?? rgbToCmykApprox(hexToRgb(c.hex)), cmykApprox: !c.cmyk, role: c.role ?? 'brand', usage: c.usage ?? null, placeholder: !!c.placeholder }));
}

const memo = new Map<string, KitFolder[]>();
export function kitFolders(b: Brand): KitFolder[] {
  const id = b.brand.id;
  if (memo.has(id)) return memo.get(id)!;
  const out: KitFolder[] = [];
  for (const f of FOLDERS) {
    const d = path.join(BRANDS_DIR, id, 'assets', f.dir);
    if (!fs.existsSync(d)) continue;
    const files = fs.readdirSync(d).filter((x) => f.ext.test(x)).sort().map((name) => ({ name, data: new Uint8Array(fs.readFileSync(path.join(d, name))), src: `assets/${f.dir}/${name}` }));
    if (files.length) out.push({ id: f.id, name: f.name, kind: f.kind, files });
  }
  const colors = colorTokens(b);
  out.splice(1, 0, { id: 'colors', name: { fa: 'پالت رنگ', en: 'Color palette' }, kind: 'JSON · CSS', files: [
    { name: 'colors.json', data: strToU8(JSON.stringify(colors, null, 2)) },
    { name: 'colors.css', data: strToU8(`:root {\n${colors.map((c) => `  --${id}-${c.id}: ${c.hex};`).join('\n')}\n}\n`) },
    { name: 'colors.txt', data: strToU8(colors.map((c) => `${c.name.en ?? c.name.fa}\tHEX ${c.hex}\tRGB ${c.rgb.join(' ')}\tCMYK ${c.cmyk.join(' ')}${c.cmykApprox ? ' (approx.)' : ''}`).join('\n') + '\n') },
  ] });
  memo.set(id, out);
  return out;
}

const zmemo = new Map<string, Uint8Array>();
export function folderZip(b: Brand, folder: string): Uint8Array {
  const key = `${b.brand.id}/${folder}`;
  if (zmemo.has(key)) return zmemo.get(key)!;
  const f = kitFolders(b).find((x) => x.id === folder);
  if (!f) throw new Error(`پوشه‌ی ناشناخته: ${folder}`);
  const files: Record<string, Uint8Array> = {};
  for (const x of f.files) files[`${b.brand.id}-${f.id}/${x.name}`] = x.data;
  const z = zipSync(files, { level: 9, mtime: new Date(String(b.brand.updated)) });
  zmemo.set(key, z);
  return z;
}
