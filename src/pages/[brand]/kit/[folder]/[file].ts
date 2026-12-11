// فایل‌های ساختگی پوشه‌ها (مثل colors.json) که روی دیسک نیستند؛ صفحه‌ی منابع تک‌تک آن‌ها را نشان می‌دهد و دانلود می‌کند.
import type { APIRoute } from 'astro';
import { listBrands, loadBrand } from '../../../../lib/brand';
import { kitFolders } from '../../../../lib/kit';

const TYPES: Record<string, string> = { json: 'application/json', css: 'text/css', txt: 'text/plain' };

export function getStaticPaths() {
  return listBrands().flatMap((brand) => kitFolders(loadBrand(brand)).flatMap((f) => f.files.filter((x) => !x.src).map((x) => ({ params: { brand, folder: f.id, file: x.name } }))));
}

export const GET: APIRoute = ({ params }) => {
  const f = kitFolders(loadBrand(params.brand!)).find((x) => x.id === params.folder)!;
  const file = f.files.find((x) => x.name === params.file)!;
  return new Response(file.data as unknown as BodyInit, { headers: { 'Content-Type': `${TYPES[file.name.split('.').pop()!] ?? 'application/octet-stream'}; charset=utf-8` } });
};
