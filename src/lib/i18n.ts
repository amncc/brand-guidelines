// رشته‌های رابط موتور (نه محتوای برند) + ابزار ارقام و تاریخ
export type Lang = 'fa' | 'en';
export const LANGS: Lang[] = ['fa', 'en'];
export const dirOf = (l: Lang) => (l === 'fa' ? 'rtl' : 'ltr');

const UI = {
  fa: {
    chapters: 'فصل‌ها', essentials: 'ضروری‌ها', copy: 'کپی', copied: 'کپی شد',
    download: 'دانلود', placeholder: 'جای خالی', placeholderNote: 'این مقدار موقت است و امین باید مقدار واقعی را بدهد.',
    untranslated: 'ترجمه نشده', untranslatedNote: 'این فصل هنوز به فارسی ترجمه نشده؛ نسخه‌ی انگلیسی نمایش داده می‌شود.',
    next: 'فصل بعد', prev: 'فصل قبل', start: 'شروع', version: 'نسخه', updated: 'به‌روزرسانی',
    approx: 'تقریبی', usage: 'نسبت مصرف', size: 'اندازه', menu: 'فهرست', close: 'بستن',
    aiVersion: 'نسخه‌ی AI', do: 'درست', dont: 'غلط', logos: 'لوگوها', colors: 'رنگ‌ها', fonts: 'فونت‌ها',
    minSize: 'حداقل اندازه', clearSpace: 'حریم', weights: 'وزن‌ها', license: 'مجوز', fallback: 'جایگزین',
    duration: 'زمان', play: 'پخش', pass: 'قبول', fail: 'رد', large: 'فقط متن درشت',
    roughness: 'زبری', metallic: 'فلزی', focal: 'فاصله‌ی کانونی', angle: 'زاویه', height: 'ارتفاع',
    aperture: 'دیافراگم', aspect: 'نسبت تصویر', software: 'نرم‌افزار', samples: 'نمونه‌برداری',
    resolution: 'رزولوشن', colorSpace: 'فضای رنگ', output: 'خروجی', intensity: 'شدت', kelvin: 'دمای رنگ',
    noModel: 'مدل سه‌بعدی هنوز اضافه نشده (فایل GLB، حداکثر ۵ مگابایت).', skip: 'رفتن به محتوا',
    switchLang: 'English', testerSample: 'برند زنده، گاید زنده',
    guide: 'گایدلاین برند', search: 'جست‌وجو', searchPh: 'جست‌وجو در گاید…', noResults: 'چیزی پیدا نشد.',
    brandKit: 'کیت برند', overview: 'نمای کلی', hideSide: 'بستن سایدبار', showSide: 'باز کردن سایدبار',
    sgColors: 'رنگ‌ها', sgFonts: 'فونت‌ها', sgDownloads: 'دانلودها', sgSections: 'سکشن‌ها', sgGuide: 'در متن گاید',
    proposal: 'پیشنهاد', proposalNote: 'پیشنهاد Claude؛ هنوز تأیید نهایی امین را ندارد.',
    replay: 'دوباره', gridToggle: 'نمایش گرید', typeAnything: 'هر چیزی بنویس', variants: 'نسخه‌ها',
    downloadPng: 'دانلود PNG', shuffle: 'تصادفی', density: 'تراکم', swirl: 'پیچش', pair: 'جفت‌رنگ',
    copySig: 'کپی امضا', details: 'مشخصات', classification: 'طبقه‌بندی', leading: 'ارتفاع خط', tracking: 'فاصله‌ی حروف',
    rest: 'بقیه', colorsCount: 'رنگ', forAI: 'برای AI', made: 'گاید زنده · نسخه‌ی AI · brand.md', zoom: 'بزرگ‌نمایی',
    picture: 'تصویر', aspectRatio: 'قاب',
  },
  en: {
    chapters: 'Chapters', essentials: 'Essentials', copy: 'Copy', copied: 'Copied',
    download: 'Download', placeholder: 'Placeholder', placeholderNote: 'Temporary value; the real one is still to come.',
    untranslated: 'Not translated', untranslatedNote: 'This chapter has no English version yet; showing Persian.',
    next: 'Next', prev: 'Previous', start: 'Start', version: 'Version', updated: 'Updated',
    approx: 'approx.', usage: 'Usage', size: 'Size', menu: 'Menu', close: 'Close',
    aiVersion: 'AI version', do: 'Do', dont: "Don't", logos: 'Logos', colors: 'Colours', fonts: 'Fonts',
    minSize: 'Minimum size', clearSpace: 'Clear space', weights: 'Weights', license: 'Licence', fallback: 'Fallback',
    duration: 'Duration', play: 'Play', pass: 'Pass', fail: 'Fail', large: 'Large text only',
    roughness: 'Roughness', metallic: 'Metallic', focal: 'Focal length', angle: 'Angle', height: 'Height',
    aperture: 'Aperture', aspect: 'Aspect ratio', software: 'Software', samples: 'Sampling',
    resolution: 'Resolution', colorSpace: 'Colour space', output: 'Output', intensity: 'Intensity', kelvin: 'Temperature',
    noModel: 'No 3D model yet (GLB file, 5 MB max).', skip: 'Skip to content',
    switchLang: 'فارسی', testerSample: 'A living brand, a living guide',
    guide: 'Brand guidelines', search: 'Search', searchPh: 'Search this guide…', noResults: 'Nothing found.',
    brandKit: 'Brand kit', overview: 'Overview', hideSide: 'Hide sidebar', showSide: 'Show sidebar',
    sgColors: 'Colours', sgFonts: 'Typefaces', sgDownloads: 'Downloads', sgSections: 'Sections', sgGuide: 'In the guide',
    proposal: 'Proposal', proposalNote: "Claude's proposal; not yet approved by Amin.",
    replay: 'Replay', gridToggle: 'Show grid', typeAnything: 'Type anything', variants: 'Variations',
    downloadPng: 'Download PNG', shuffle: 'Shuffle', density: 'Density', swirl: 'Swirl', pair: 'Colour pair',
    copySig: 'Copy signature', details: 'Details', classification: 'Classification', leading: 'Leading', tracking: 'Tracking',
    rest: 'The rest', colorsCount: 'colours', forAI: 'For AI', made: 'Living guide · AI-ready · brand.md', zoom: 'Zoom',
    picture: 'Picture', aspectRatio: 'Format',
  },
} as const;
export type UIKey = keyof typeof UI.fa;
export const t = (l: Lang, k: UIKey) => UI[l][k];

// رقم لاتین ← رقم فارسی (U+06F0–U+06F9)، فقط برای متن فارسی
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export const faDigits = (s: string) => s.replace(/[0-9]/g, (d) => FA_DIGITS[+d]);
export const num = (l: Lang, n: number | string) => (l === 'fa' ? faDigits(String(n)).replace(/(\d|[۰-۹])\.(?=[۰-۹])/g, '$1٫') : String(n));

// تبدیل ارقام در متن فارسی، ولی نه در توکن‌هایی که حرف لاتین یا # دارند (C4D، #FF5A1F، v2.1)
export function localizeDigits(text: string): string {
  return text.replace(/[^\s«»()،؛]+/g, (tok) => (/[A-Za-z#@/_]/.test(tok) ? tok : faDigits(tok).replace(/([۰-۹])\.(?=[۰-۹])/g, '$1٫')));
}

export function formatDate(l: Lang, iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso + 'T12:00:00Z') : iso;
  return l === 'fa'
    ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d)
    : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
}

// کاراکترهای نامرئی کنترل جهت که در محتوا ممنوع‌اند (اسپک ۳.۱)
export const BIDI_CONTROLS = /[‪-‮⁦-⁩]/g;

export const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
