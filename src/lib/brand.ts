// بارگذاری و اعتبارسنجی brand.yaml و فایل‌های فصل
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { z } from 'zod';
import type { Lang } from './i18n';

export const ROOT = process.cwd();
export const BRANDS_DIR = path.join(ROOT, 'brands');

const L = z.object({ fa: z.string(), en: z.string().optional() }).passthrough();
const Ref = z.object({ ref: z.string() });
const ThemeColor = z.union([Ref, z.object({ hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/) })]);

export const BrandSchema = z.object({
  schema: z.string(),
  brand: z.object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: L, tagline: L.optional(),
    languages: z.array(z.enum(['fa', 'en'])), defaultLanguage: z.enum(['fa', 'en']),
    version: z.string(), updated: z.union([z.string(), z.date()]),
    website: z.string().optional(), favicon: z.string().optional(), mark: z.string().optional(),
    social: z.record(z.string(), z.string()).optional(),
    contact: z.object({ email: z.string() }).passthrough().optional(),
  }),
  theme: z.object({
    mode: z.enum(['dark', 'light']),
    background: ThemeColor, surface: ThemeColor, text: ThemeColor, muted: ThemeColor, accent: ThemeColor,
    cover: z.object({ type: z.enum(['image', 'video', 'gradient', 'dither', '3d']), src: z.string().optional(), colors: z.array(z.string()).optional() }),
    hero: z.array(z.array(z.string()).min(2)).optional(),   // جفت‌رنگ‌های دیتر هیروی فصل‌ها (چرخشی)
    fontRoles: z.object({ display: z.object({ fa: z.string(), en: z.string() }), body: z.object({ fa: z.string(), en: z.string() }), mono: z.string() }),
    radius: z.number().default(0),
    layout: z.enum(['two-column', 'single']).default('two-column'),
  }),
  tokens: z.object({
    colors: z.array(z.object({
      id: z.string(), name: L, hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      cmyk: z.array(z.number()).length(4).optional(), pantone: z.string().nullable().optional(),
      role: z.enum(['primary', 'secondary', 'neutral', 'functional']), usage: z.number().optional(),
      placeholder: z.boolean().optional(),
    })),
    fonts: z.array(z.object({
      id: z.string(), family: z.string(), cssFamily: z.string(), script: z.enum(['arabic', 'latin']),
      weights: z.array(z.number()), source: z.object({ type: z.enum(['google', 'self', 'external']) }).passthrough(),
      license: z.object({ name: z.string(), redistributable: z.boolean(), url: z.string().optional() }),
      fallback: z.string().optional(), sizeAdjust: z.number().optional(), note: L.optional(),
      brandFont: z.object({ family: z.string(), designer: z.string().optional(), license: z.string(), url: z.string().optional() }).optional(),
    })),
    typeScale: z.array(z.object({ id: z.string(), role: z.enum(['display', 'body']), size: z.number(), weight: z.number(), leading: z.object({ fa: z.number(), en: z.number() }) })),
    motion: z.object({ easings: z.array(z.object({ id: z.string(), name: L, bezier: z.array(z.number()).length(4), durations: z.record(z.string(), z.number()), placeholder: z.boolean().optional() })) }),
    logos: z.array(z.object({ id: z.string(), name: L, files: z.record(z.string(), z.string()),
      pattern: z.string().optional(), variants: z.array(z.object({ color: z.string(), on: z.string() })).optional(), pairs: z.array(z.string()).optional(), note: L.optional(), minSize: z.object({ px: z.number(), mm: z.number().optional() }).optional(), clearSpace: z.string().optional(), primaryScript: z.enum(['fa', 'en']).optional(), placeholder: z.boolean().optional() })),
    patterns: z.array(z.object({ id: z.string(), colors: z.array(z.string()).min(2) })).default([]),
    materials: z.array(z.object({ id: z.string(), name: L, baseColor: Ref, roughness: z.number(), metallic: z.number(), ior: z.number().optional(), transmission: z.number().optional(), preview: z.string().optional(), placeholder: z.boolean().optional() })).default([]),
    lights: z.array(z.any()).default([]),
    cameras: z.array(z.any()).default([]),
    renders: z.array(z.any()).default([]),
    models: z.array(z.any()).default([]),
  }),
  chapters: z.array(z.string()),
  parts: z.array(z.object({ title: L, chapters: z.array(z.string()) })).optional(),
  ai: z.object({ directives: z.array(L) }).optional(),
});
export type Brand = z.infer<typeof BrandSchema>;
export type Color = Brand['tokens']['colors'][number];

export interface Chapter {
  id: string; lang: Lang; title: string; source: string; body: string;
  fallbackFrom?: Lang; // اگر ترجمه نبود
  hero: boolean;        // hero: false در front matter = بدون هیرو (مثل صفحه‌ی منابع Joisti)
}

const cache = new Map<string, Brand>();
export function listBrands(): string[] {
  return fs.readdirSync(BRANDS_DIR).filter((d) => fs.existsSync(path.join(BRANDS_DIR, d, 'brand.yaml')));
}
export function loadBrand(id: string): Brand {
  if (cache.has(id)) return cache.get(id)!;
  const raw = YAML.parse(fs.readFileSync(path.join(BRANDS_DIR, id, 'brand.yaml'), 'utf8'));
  const parsed = BrandSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`brand.yaml «${id}» نامعتبر است:\n` + parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n'));
  }
  const b = parsed.data;
  if (b.brand.updated instanceof Date) b.brand.updated = b.brand.updated.toISOString().slice(0, 10);
  cache.set(id, b);
  return b;
}

// front matter ساده: --- id/title ---
function splitFront(src: string): { meta: Record<string, string>; body: string } {
  const m = src.match(/^(?:<!--.*?-->\s*)?---\n([\s\S]*?)\n---\n?/);
  if (!m) return { meta: {}, body: src };
  return { meta: YAML.parse(m[1]) ?? {}, body: src.slice(m[0].length) };
}

export function loadChapter(brandId: string, id: string, lang: Lang): Chapter | null {
  const tryLang = (l: Lang) => {
    const p = path.join(BRANDS_DIR, brandId, 'chapters', l, `${id}.md`);
    return fs.existsSync(p) ? { p, l } : null;
  };
  const found = tryLang(lang) ?? tryLang(lang === 'fa' ? 'en' : 'fa');
  if (!found) return null;
  const { meta, body } = splitFront(fs.readFileSync(found.p, 'utf8'));
  return { id, lang: found.l, title: String(meta.title ?? id), source: found.p, body, fallbackFrom: found.l !== lang ? found.l : undefined, hero: meta.hero !== false };
}

export function chapterList(b: Brand, lang: Lang) {
  return b.chapters.map((id) => ({ id, title: loadChapter(b.brand.id, id, lang)?.title ?? id }));
}

// ── متن دوزبانه ──
export const tx = (v: { fa: string; en?: string } | undefined, l: Lang) => (v ? (l === 'en' ? v.en ?? v.fa : v.fa) : '');

// ── ارجاع‌ها ──
export function color(b: Brand, ref: string): Color {
  const id = ref.replace(/^colors\./, '');
  const c = b.tokens.colors.find((x) => x.id === id);
  if (!c) throw new Error(`رنگ «${id}» در brand.yaml تعریف نشده`);
  return c;
}
// رنگ پوسته: یا ارجاع به توکن، یا یک hex فقط برای رابط
export const themeHex = (b: Brand, c: { ref: string } | { hex: string }) => ('hex' in c ? c.hex : color(b, c.ref).hex);
export const font = (b: Brand, id: string) => {
  const f = b.tokens.fonts.find((x) => x.id === id);
  if (!f) throw new Error(`فونت «${id}» در brand.yaml تعریف نشده`);
  return f;
};
export const fontStack = (b: Brand, id: string) => {
  const f = font(b, id);
  return `'${f.cssFamily}', ${f.fallback ?? 'sans-serif'}`;
};

// ── تبدیل رنگ ──
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// تقریبی؛ بدون پروفایل ICC دقیق نیست (اسپک، ریسک ۶)
export function rgbToCmykApprox([r, g, b]: [number, number, number]): number[] {
  const R = r / 255, G = g / 255, B = b / 255;
  const k = 1 - Math.max(R, G, B);
  if (k >= 1) return [0, 0, 0, 100];
  return [(1 - R - k) / (1 - k), (1 - G - k) / (1 - k), (1 - B - k) / (1 - k), k].map((v) => Math.round(v * 100));
}
const lin = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminance(hex: string) { const [r, g, b] = hexToRgb(hex); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export const linearRgb = (hex: string) => hexToRgb(hex).map((c) => +lin(c).toFixed(4));

// فایل یک نسخه‌ی رنگی لوگو (pattern با {color})
export function logoFile(lg: Brand['tokens']['logos'][number], colorId?: string) {
  return colorId && lg.pattern ? lg.pattern.replace('{color}', colorId) : lg.files.svg;
}
export const hexOf = (b: Brand, id: string) => color(b, id).hex;

/** منبع دریافت فونت روی وب (برای «Get it on Google Fonts» و پنل ضروری‌ها) */
export function fontSource(f: Brand['tokens']['fonts'][number]) {
  const u = f.license.url ?? '';
  if (u.includes('fonts.google.com')) return { name: 'Google Fonts', url: u };
  if (f.license.redistributable) return { name: 'Google Fonts', url: `https://fonts.google.com/specimen/${f.family.replace(/ /g, '+')}` };
  return { name: u ? new URL(u).hostname.replace(/^www\./, '') : '', url: u };
}
