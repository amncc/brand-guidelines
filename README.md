# گایدلاین زنده‌ی برند — موتور نمایش (فاز ۲)

موتوری که از یک پوشه‌ی محتوای ساختاریافته، یک گایدلاین وب تعاملی، RTL و دوزبانه (فارسی/انگلیسی) و دو فایل `brand.md` و `brand.fa.md` برای هوش مصنوعی می‌سازد. خروجی کاملاً استاتیک است.

## اجرا

```bash
npm install
npm run dev      # پیش‌نمایش زنده روی http://localhost:4321
npm run check    # اعتبارسنجی محتوا (خطا = توقف، هشدار = گزارش)
npm run build    # خروجی استاتیک در dist/
```

## ساختار

```
brands/<brand>/
  brand.yaml            # قالب پرشدنی: هویت، توکن‌ها، پوسته، ترتیب فصل‌ها، دستورهای AI
  chapters/fa/*.md      # متن فصل‌ها (fa مرجع ساختار است)
  chapters/en/*.md
  assets/               # لوگو، تصویر، 3D
src/lib/                # موتور: بارگذار، بلوک‌ها، Markdown، brand.md، پوسته
src/layouts, src/pages  # قالب صفحه و مسیرها: /<brand>/<fa|en>/<chapter>/
src/styles/engine.css   # قواعد موتور؛ فقط CSS منطقی (inline-start/end)
scripts/check.mjs       # اعتبارسنج
```

## نوشتن محتوا

متن آزاد Markdown معمولی است. بلوک‌های ویژه با `:::` باز و بسته می‌شوند و داده‌شان را با شناسه از `brand.yaml` می‌گیرند:

```markdown
## پالت {#palette}

:::color-palette{colors="ink, paper"}
:::

:::do-dont
- درست: فقط متناسب بزرگ و کوچک کن.
- غلط: لوگو را کش نده.
:::
```

`::: name {…}` (با فاصله) هم پذیرفته می‌شود. بلوک‌ها: `color-palette`، `color-usage`، `contrast-matrix`، `logo-grid`، `clear-space`، `type-specimen`، `type-tester`، `type-scale`، `easing`، `model-viewer`، `material-grid`، `light-setup`، `camera-preset`، `render-preset`، `download`، `do-dont`، `values`، `timeline`، `spectrum`، `quote`، `placeholder`، `image-grid`، `note`.

## قواعد موتور که خودکار اعمال می‌شوند

- عددها در فایل‌ها لاتین نوشته می‌شوند؛ در متن فارسی به رقم فارسی تبدیل می‌شوند (به‌جز توکن‌هایی مثل `C4D` یا `#FF5A1F`).
- تکه‌های لاتین داخل متن فارسی در `<bdi lang="en">` و با فونت لاتین برند رندر می‌شوند.
- کاراکترهای نامرئی کنترل جهت پاک می‌شوند. تاریخ ISO در فارسی شمسی نمایش داده می‌شود.
- letter-spacing، ایتالیک و justify روی متن فارسی اعمال نمی‌شود.

## انتشار

با هر push به `main`، GitHub Actions سایت را می‌سازد و روی GitHub Pages منتشر می‌کند (`.github/workflows/deploy.yml`).
