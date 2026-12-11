// بسته‌ی برند: لوگوها، آیکن‌ها، تصویرسازی‌ها، توکن‌های رنگ، brand.md — بدون هیچ فایل فونت تجاری.
import fs from 'node:fs';
import path from 'node:path';
import type { APIRoute } from 'astro';
import { zipSync, strToU8 } from 'fflate';
import { BRANDS_DIR, hexToRgb, listBrands, loadBrand, rgbToCmykApprox, tx } from '../../lib/brand';
import { buildBrandMd } from '../../lib/brandmd';
import { chapterUrl } from '../../lib/paths';

export function getStaticPaths() { return listBrands().map((brand) => ({ params: { brand } })); }

export const GET: APIRoute = ({ params, site }) => {
  const b = loadBrand(params.brand!); const id = b.brand.id;
  const dir = path.join(BRANDS_DIR, id, 'assets');
  const files: Record<string, Uint8Array> = {};
  const addDir = (sub: string, to: string, ext = /\.svg$/) => {
    const d = path.join(dir, sub); if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d).filter((x) => ext.test(x)).sort()) files[`${id}-brand-kit/${to}/${f}`] = fs.readFileSync(path.join(d, f));
  };
  addDir('logo', 'logos'); addDir('icons', 'icons'); addDir('illustrations', 'illustrations');
  const colors = b.tokens.colors.map((c) => ({ id: c.id, name: c.name, hex: c.hex.toUpperCase(), rgb: hexToRgb(c.hex), cmyk: c.cmyk ?? rgbToCmykApprox(hexToRgb(c.hex)), cmykApprox: !c.cmyk, role: c.role ?? 'brand', usage: c.usage ?? null, placeholder: !!c.placeholder }));
  files[`${id}-brand-kit/colors/colors.json`] = strToU8(JSON.stringify(colors, null, 2));
  files[`${id}-brand-kit/colors/colors.css`] = strToU8(`:root {\n${colors.map((c) => `  --${id}-${c.id}: ${c.hex};`).join('\n')}\n}\n`);
  files[`${id}-brand-kit/colors/colors.txt`] = strToU8(colors.map((c) => `${c.name.en ?? c.name.fa}\tHEX ${c.hex}\tRGB ${c.rgb.join(' ')}\tCMYK ${c.cmyk.join(' ')}${c.cmykApprox ? ' (approx.)' : ''}`).join('\n') + '\n');
  const live = (l: 'fa' | 'en') => new URL(chapterUrl(id, l), site ?? 'https://example.com').href;
  files[`${id}-brand-kit/brand.md`] = strToU8(buildBrandMd(b, 'en', live('en')));
  if (b.brand.languages.includes('fa')) files[`${id}-brand-kit/brand.fa.md`] = strToU8(buildBrandMd(b, 'fa', live('fa')));
  const fonts = b.tokens.fonts.map((f) => `- ${f.family} (${f.license.name})${f.brandFont ? ` — web stand-in for ${f.brandFont.family}` : ''}`).join('\n');
  files[`${id}-brand-kit/README.txt`] = strToU8(`${tx(b.brand.name, 'en')} — brand kit (v${b.brand.version})
Live guide: ${live('fa')}

logos/          SVG logo files, one per colour. Keep the clear space and minimum size from the guide.
icons/          24 × 24 line icons, stroke 1.5, colour = currentColor.
illustrations/  Line illustrations.
colors/         colors.json, colors.css (CSS variables), colors.txt. CMYK marked approx. needs a print proof.
brand.md        The whole guide as Markdown, for people and AI tools. brand.fa.md is the Persian version.

Fonts are not included. Free web fonts (SIL OFL), get them from Google Fonts or Fontsource:
${fonts}
Commercial brand typefaces must be licensed from their foundries and are never shared in this kit.

Items marked "placeholder" or "proposal" in the guide are temporary and may change.
`);
  const zip = zipSync(files, { level: 9, mtime: new Date(String(b.brand.updated)) });
  return new Response(zip as unknown as BodyInit, { headers: { 'Content-Type': 'application/zip' } });
};
