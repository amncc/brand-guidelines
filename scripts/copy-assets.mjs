// brands/<id>/assets ← public/<id>/assets (تا فایل‌های برند با آدرس ثابت سرو شوند)
import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
for (const id of fs.readdirSync(path.join(root, 'brands'))) {
  const src = path.join(root, 'brands', id, 'assets');
  if (!fs.existsSync(src)) continue;
  const dst = path.join(root, 'public', id, 'assets');
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(src, dst, { recursive: true });
  console.log(`assets: ${id} ✓`);
}
