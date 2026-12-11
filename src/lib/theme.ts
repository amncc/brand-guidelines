// پوسته‌ی برند ← متغیرهای CSS. تنها جایی که ظاهر هر برند از موتور جدا می‌شود.
import type { Brand } from './brand';
import { color, font, fontStack } from './brand';
import type { Lang } from './i18n';

export function themeVars(b: Brand, l: Lang): string {
  const th = b.theme;
  const disp = font(b, th.fontRoles.display[l]);
  const v: Record<string, string> = {
    '--bg': color(b, th.background.ref).hex,
    '--surface': color(b, th.surface.ref).hex,
    '--fg': color(b, th.text.ref).hex,
    '--muted': color(b, th.muted.ref).hex,
    '--accent': color(b, th.accent.ref).hex,
    '--radius': `${th.radius}px`,
    // هر نقش: اول فونت خط همان زبان، بعد فونت خط دیگر (برای کلمه‌های مخلوط)
    '--font-display': `${fontStack(b, th.fontRoles.display[l])}, ${fontStack(b, th.fontRoles.display[l === 'fa' ? 'en' : 'fa'])}`,
    '--font-body': `${fontStack(b, th.fontRoles.body[l])}, ${fontStack(b, th.fontRoles.body[l === 'fa' ? 'en' : 'fa'])}`,
    '--font-latin-display': fontStack(b, th.fontRoles.display.en),
    '--font-latin-body': fontStack(b, th.fontRoles.body.en),
    '--font-fa-display': fontStack(b, th.fontRoles.display.fa),
    '--font-fa-body': fontStack(b, th.fontRoles.body.fa),
    '--font-mono': `${fontStack(b, th.fontRoles.mono)}, ui-monospace, monospace`,
    '--display-scale': String(disp.sizeAdjust ?? 1),
  };
  const body = b.tokens.typeScale.find((s) => s.id === 'body');
  if (body) { v['--body-size'] = `${body.size}px`; v['--body-leading'] = String(body.leading[l]); }
  return Object.entries(v).map(([k, x]) => `${k}:${x}`).join(';');
}
