// زیپ هر پوشه‌ی صفحه‌ی منابع (لوگوها، رنگ‌ها، آیکن‌ها، ...)
import type { APIRoute } from 'astro';
import { listBrands, loadBrand } from '../../../lib/brand';
import { folderZip, kitFolders } from '../../../lib/kit';

export function getStaticPaths() {
  return listBrands().flatMap((brand) => kitFolders(loadBrand(brand)).map((f) => ({ params: { brand, folder: f.id } })));
}

export const GET: APIRoute = ({ params }) => {
  const z = folderZip(loadBrand(params.brand!), params.folder!);
  return new Response(z as unknown as BodyInit, { headers: { 'Content-Type': 'application/zip' } });
};
