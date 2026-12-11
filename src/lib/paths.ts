// همه‌ی لینک‌ها از این‌جا ساخته می‌شوند تا base (مثلاً /brand-guidelines/ روی GitHub Pages) درست اعمال شود
const BASE = (import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');
export const url = (p = '') => BASE + p.replace(/^\//, '');
export const assetUrl = (brand: string, p: string) => url(`${brand}/${p}`);
export const chapterUrl = (brand: string, lang: string, ch?: string) => url(`${brand}/${lang}/${ch ? ch + '/' : ''}`);
