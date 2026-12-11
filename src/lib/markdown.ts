// تبدیل فایل فصل (Markdown + directive) به HTML
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { visit, SKIP } from 'unist-util-visit';
import type { Brand } from './brand';
import { DATA_BLOCKS, WRAP_BLOCKS } from './blocks';
import { BIDI_CONTROLS, esc, localizeDigits, t, type Lang } from './i18n';
import { assetUrl } from './paths';

export interface Rendered { html: string; sections: { id: string; title: string }[]; warnings: string[] }

// «::: name {a=b}» (با فاصله، مثل اسپک) را به سینتکس استاندارد «:::name{a=b}» تبدیل می‌کند
export const normalizeDirectives = (s: string) => s.replace(/^(\s*:{2,})[ \t]+([a-z][\w-]*)[ \t]*(\{)?/gm, (_, c, n, br) => `${c}${n}${br ?? ''}`);

// یک تکه‌ی لاتین: کلمه‌هایی که حرف لاتین دارند (3D، C4D، AminX)، با فاصله، & یا — بینشان
const LATIN_WORD = String.raw`[0-9]*[A-Za-z][A-Za-z0-9.\-_/+’'#]*`;
const LATIN_RUN = new RegExp(`${LATIN_WORD}(?:\\s+(?:[&—–]\\s+)?(?:${LATIN_WORD}|[0-9]+(?=\\s+[A-Za-z])))*`, 'g');

function plainText(n: any): string { return n.value ?? (n.children ?? []).map(plainText).join(''); }

function attrsOf(node: any) { return (node.attributes ?? {}) as Record<string, string>; }

export function renderChapter(b: Brand, lang: Lang, body: string): Rendered {
  const warnings: string[] = [];
  const sections: { id: string; title: string }[] = [];
  if (BIDI_CONTROLS.test(body)) warnings.push('کاراکتر نامرئی کنترل جهت پیدا و پاک شد');
  const src = normalizeDirectives(body.replace(BIDI_CONTROLS, ''));

  const plugin = () => (tree: any) => {
    // ۱. مسیر تصاویر نسبی (assets/...) ← آدرس واقعی
    visit(tree, 'image', (n: any) => { if (n.url.startsWith('assets/')) n.url = assetUrl(b.brand.id, n.url); });

    // ۲. بلوک‌ها
    visit(tree, (n: any) => n.type === 'containerDirective' || n.type === 'leafDirective', (n: any, i, parent: any) => {
      const name = n.name as string; const a = attrsOf(n);
      if (DATA_BLOCKS[name]) {
        let html: string;
        try { html = DATA_BLOCKS[name]({ b, l: lang, a }); }
        catch (e: any) { warnings.push(`بلوک ${name}: ${e.message}`); html = `<div class="blk error">⚠ ${esc(name)}: ${esc(e.message)}</div>`; }
        parent.children.splice(i!, 1, { type: 'html', value: html });
        return [SKIP, i!];
      }
      if (WRAP_BLOCKS.includes(name)) {
        const cls = ['blk', name];
        const props: Record<string, any> = { className: cls };
        if (name === 'do-dont') {
          visit(n, 'listItem', (li: any) => {
            const p = li.children[0]; const first = p?.children?.[0];
            if (first?.type === 'text') {
              const m = first.value.match(/^\s*(درست|غلط|Do|Don['’]t)\s*[:：]\s*/i);
              if (m) { first.value = first.value.slice(m[0].length); const ok = /^(درست|do)$/i.test(m[1]);
                li.data = { hProperties: { className: [ok ? 'do' : 'dont'], 'data-label': ok ? t(lang, 'do') : t(lang, 'dont') } }; }
            }
          });
        }
        if (name === 'spectrum') {
          const v = Math.max(0, Math.min(1, parseFloat(a.value ?? '0.5')));
          props.style = `--v:${v}`;
          n.children.push({ type: 'html', value: `<div class="spec-rail" aria-hidden="true"><i></i></div><div class="spec-ends"><span>${esc(a.start ?? '')}</span><span>${esc(a.end ?? '')}</span></div>` });
        }
        if (name === 'placeholder') {
          n.children.unshift({ type: 'html', value: `<span class="ph-badge">${t(lang, 'placeholder')}</span>` });
        }
        n.data = { hName: name === 'quote' ? 'blockquote' : 'div', hProperties: props };
        return;
      }
      warnings.push(`بلوک ناشناخته: ${name}`);
      parent.children.splice(i!, 1, { type: 'html', value: `<div class="blk error">⚠ ${esc(name)}</div>` });
      return [SKIP, i!];
    });
    // directiveهای درون‌خطی (:name) را متن ساده برگردان تا «:» در متن گم نشود
    visit(tree, 'textDirective', (n: any, i, parent: any) => { parent.children.splice(i!, 1, { type: 'text', value: ':' + n.name + (n.children?.length ? plainText(n) : '') }); return i; });

    // ۳. شناسه‌ی سکشن‌ها {#id}
    let auto = 0;
    visit(tree, 'heading', (h: any) => {
      const last = h.children[h.children.length - 1];
      let id: string | undefined;
      if (last?.type === 'text') { const m = last.value.match(/\s*\{#([\w-]+)\}\s*$/); if (m) { id = m[1]; last.value = last.value.slice(0, m.index); } }
      if (h.depth === 2) { id ??= `s${++auto}`; sections.push({ id, title: plainText(h) }); }
      if (id) h.data = { hProperties: { id } };
    });

    // ۴. متن فارسی: ارقام فارسی + جدا کردن تکه‌های لاتین در <bdi>
    if (lang === 'fa') {
      visit(tree, 'text', (n: any, i, parent: any) => {
        if (!parent || parent.type === 'link' && /^https?:/.test(plainText(parent))) return;
        const v = localizeDigits(n.value);
        const parts: any[] = []; let last = 0;
        for (const m of v.matchAll(LATIN_RUN)) {
          if (m.index! > last) parts.push({ type: 'text', value: v.slice(last, m.index) });
          parts.push({ type: 'html', value: `<bdi lang="en">${esc(m[0])}</bdi>` });
          last = m.index! + m[0].length;
        }
        if (!parts.length) { n.value = v; return; }
        if (last < v.length) parts.push({ type: 'text', value: v.slice(last) });
        parent.children.splice(i!, 1, ...parts);
        return [SKIP, i! + parts.length];
      });
    }

    // ۵. گروه‌بندی در سکشن‌های دوستونه: عنوان (h2) یک ستون، محتوا ستون دیگر
    const out: any[] = []; let cur: any = null;
    const lead: any[] = [];
    for (const c of tree.children) {
      if (c.type === 'heading' && c.depth === 2) {
        cur = { type: 'sec', data: { hName: 'section', hProperties: { className: ['sec', 'reveal'], 'aria-labelledby': c.data.hProperties.id } },
          children: [{ type: 'sech', data: { hName: 'div', hProperties: { className: ['sec-head'] } }, children: [c] },
                     { type: 'secb', data: { hName: 'div', hProperties: { className: ['sec-body'] } }, children: [] }] };
        out.push(cur);
      } else if (cur) cur.children[1].children.push(c);
      else lead.push(c);
    }
    tree.children = [...(lead.length ? [{ type: 'lead', data: { hName: 'div', hProperties: { className: ['lead', 'reveal'] } }, children: lead }] : []), ...out];
  };

  const html = String(unified().use(remarkParse).use(remarkGfm).use(remarkDirective).use(plugin)
    .use(remarkRehype, { allowDangerousHtml: true }).use(rehypeStringify, { allowDangerousHtml: true }).processSync(src));
  return { html, sections, warnings };
}
