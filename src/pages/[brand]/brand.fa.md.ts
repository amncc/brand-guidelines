import type { APIRoute } from 'astro';
import { listBrands, loadBrand } from '../../lib/brand';
import { buildBrandMd } from '../../lib/brandmd';
import { chapterUrl } from '../../lib/paths';
export function getStaticPaths() { return listBrands().map((brand) => ({ params: { brand } })); }
export const GET: APIRoute = ({ params, site }) => {
  const b = loadBrand(params.brand!);
  const live = new URL(chapterUrl(b.brand.id, 'fa'), site ?? 'https://example.com').href;
  return new Response(buildBrandMd(b, 'fa', live), { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
