// بسته‌ی برند: لوگوها، آیکن‌ها، تصویرسازی‌ها، توکن‌های رنگ، brand.md — بدون هیچ فایل فونت تجاری.
import type { APIRoute } from 'astro';
import { zipSync, strToU8 } from 'fflate';
import { listBrands, loadBrand, tx } from '../../lib/brand';
import { kitFolders } from '../../lib/kit';
import { buildBrandMd } from '../../lib/brandmd';
import { chapterUrl } from '../../lib/paths';

export function getStaticPaths() { return listBrands().map((brand) => ({ params: { brand } })); }

export const GET: APIRoute = ({ params, site }) => {
  const b = loadBrand(params.brand!); const id = b.brand.id;
  const files: Record<string, Uint8Array> = {};
  for (const f of kitFolders(b)) for (const x of f.files) files[`${id}-brand-kit/${f.id}/${x.name}`] = x.data;
  const live = (l: 'fa' | 'en') => new URL(chapterUrl(id, l), site ?? 'https://example.com').href;
  files[`${id}-brand-kit/brand.md`] = strToU8(buildBrandMd(b, 'en', live('en')));
  if (b.brand.languages.includes('fa')) files[`${id}-brand-kit/brand.fa.md`] = strToU8(buildBrandMd(b, 'fa', live('fa')));
  const fonts = b.tokens.fonts.map((f) => `- ${f.family} (${f.license.name})${f.brandFont ? ` — web stand-in for ${f.brandFont.family}` : ''}`).join('\n');
  files[`${id}-brand-kit/README.txt`] = strToU8(`${tx(b.brand.name, 'en')} — brand kit (v${b.brand.version})
Live guide: ${live('fa')}

logos/          SVG logo files, one per colour. Keep the clear space and minimum size from the guide.
colors/         colors.json, colors.css (CSS variables), colors.txt. CMYK marked approx. needs a print proof.
icons/          24 × 24 line icons, stroke 1.5, colour = currentColor.
illustrations/  Line illustrations.
renders/        Example renders (temporary placeholders until real work replaces them).
brand.md        The whole guide as Markdown, for people and AI tools. brand.fa.md is the Persian version.

Fonts are not included. Free web fonts (SIL OFL), get them from Google Fonts or Fontsource:
${fonts}
Commercial brand typefaces must be licensed from their foundries and are never shared in this kit.

Items marked "placeholder" or "proposal" in the guide are temporary and may change.
`);
  const zip = zipSync(files, { level: 9, mtime: new Date(String(b.brand.updated)) });
  return new Response(zip as unknown as BodyInit, { headers: { 'Content-Type': 'application/zip' } });
};
