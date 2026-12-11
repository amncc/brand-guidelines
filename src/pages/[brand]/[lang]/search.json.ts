// نمایه‌ی جست‌وجو: هر سکشن یک ورودی (عنوان فصل، عنوان سکشن، متن ساده، لینک)
import type { APIRoute } from 'astro';
import { chapterList, listBrands, loadBrand, loadChapter } from '../../../lib/brand';
import { renderChapter } from '../../../lib/markdown';
import type { Lang } from '../../../lib/i18n';
import { chapterUrl } from '../../../lib/paths';

export function getStaticPaths() {
  return listBrands().flatMap((brand) => loadBrand(brand).brand.languages.map((lang) => ({ params: { brand, lang } })));
}
const plain = (h: string) => h.replace(/<(script|style|svg|button|canvas|select|label)[\s\S]*?<\/\1>/g, ' ').replace(/<a [^>]*class="chip[^>]*>[\s\S]*?<\/a>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/\s+/g, ' ').trim();

export const GET: APIRoute = ({ params }) => {
  const b = loadBrand(params.brand!); const lang = params.lang as Lang;
  const out: { c: string; ct: string; s?: string; st?: string; x: string; u: string }[] = [];
  for (const { id, title } of chapterList(b, lang)) {
    const ch = loadChapter(b.brand.id, id, lang); if (!ch) continue;
    const r = renderChapter(b, ch.lang, ch.body); const base = chapterUrl(b.brand.id, lang, id);
    // HTML را با <section ... id=> می‌شکنیم
    const parts = r.html.split(/(?=<section\b)/);
    for (const p of parts) {
      const sid = p.match(/<h2[^>]*\bid="([^"]+)"/)?.[1];
      const st = sid ? r.sections.find((s) => s.id === sid)?.title : undefined;
      const x = plain(p).slice(0, 600);
      if (!x) continue;
      out.push({ c: id, ct: title, s: sid, st, x, u: sid ? `${base}#${sid}` : base });
    }
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
