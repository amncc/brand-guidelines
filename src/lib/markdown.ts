// تبدیل فایل فصل (Markdown + directive) به HTML
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import remarkRehype from 'remark-rehype';
import rehypeStringify from 'rehype-stringify';
import { visit, SKIP } from 'unist-util-visit';
import type { Brand } from './brand';
import { DATA_BLOCKS, TEXT_BLOCKS, WRAP_BLOCKS } from './blocks';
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
        parent.children.splice(i!, 1, { type: 'html', value: html, data: { media: !TEXT_BLOCKS.includes(name) } });
        return [SKIP, i!];
      }
      if (WRAP_BLOCKS.includes(name)) {
        const cls = ['blk', name];
        const props: Record<string, any> = { className: cls };
        // بایدها و نبایدها به سبک Joisti: گروه‌ها در دو ستون؛ «درست» با خط روشن، «غلط» کم‌رنگ و خط‌خورده
        if (name === 'do-dont' || name === 'rules') {
          const el = (tag: string, cls: string[] | null, children: any[]) => ({ type: 'ddNode', data: { hName: tag, hProperties: cls ? { className: cls } : {} }, children });
          const item = (ok: boolean, label: string, kids: any[]) => el('div', ['dd-i', ok ? 'dd-do' : 'dd-dont'], [el('span', ['dd-k'], [{ type: 'text', value: label }]), el('p', null, kids)]);
          const groups: any[] = [];
          if (name === 'rules') {
            const table = n.children.find((c: any) => c.type === 'table');
            if (table) {
              const [head, ...rows] = table.children;
              const lab = (k: number, fb: string) => plainText(head.children[k] ?? { children: [] }).trim() || fb;
              const lDo = lab(1, t(lang, 'do')); const lDont = lab(2, t(lang, 'dont'));
              for (const r of rows) {
                const [c0, c1, c2] = r.children;
                const kids = [] as any[];
                if (c0 && plainText(c0).trim()) kids.push(el('p', ['dd-t'], c0.children));
                if (c1) kids.push(item(true, lDo, c1.children));
                if (c2) kids.push(item(false, lDont, c2.children));
                groups.push(el('div', ['dd-g'], kids));
              }
            }
          } else {
            let cur: any[] = [];
            visit(n, 'listItem', (li: any) => {
              const p = li.children[0]; const first = p?.children?.[0];
              if (first?.type !== 'text') return;
              const m = first.value.match(/^\s*(درست|غلط|Do|Don['’]t)\s*[:：]\s*/i);
              if (!m) return;
              first.value = first.value.slice(m[0].length);
              const ok = /^(درست|do)$/i.test(m[1]);
              if (ok && cur.length) { groups.push(el('div', ['dd-g'], cur)); cur = []; }
              cur.push(item(ok, t(lang, ok ? 'do' : 'dont'), p.children));
              if (!ok) { groups.push(el('div', ['dd-g'], cur)); cur = []; }
            });
            if (cur.length) groups.push(el('div', ['dd-g'], cur));
          }
          if (groups.length) { n.children = [el('div', ['dd-grid', ...(groups.length === 1 ? ['dd-one'] : [])], groups)]; props.className = ['blk', 'dd']; }
        }
        // صدا به سبک Joisti: سه واژه‌ی بزرگ قابل کلیک؛ هرکدام «نمای کلی»، «هستیم» و «نیستیم»
        if (name === 'voice' || name === 'practice') {
          const el = (tag: string, cls: string[] | null, children: any[], extra: Record<string, any> = {}) => ({ type: 'vcNode', data: { hName: tag, hProperties: { ...(cls ? { className: cls } : {}), ...extra } }, children });
          const txt = (value: string) => ({ type: 'text', value });
          const list = n.children.find((c: any) => c.type === 'list');
          const items: any[] = list?.children ?? [];
          const uid = `v${Math.abs([...plainText(n)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)).toString(36)}`;
          if (name === 'voice') {
            const words: any[] = []; const panels: any[] = [];
            items.forEach((li: any, k: number) => {
              const p = li.children.find((c: any) => c.type === 'paragraph');
              const strong = p?.children.find((c: any) => c.type === 'strong');
              const word = strong ? plainText(strong).trim() : `#${k + 1}`;
              const rest = (p?.children ?? []).filter((c: any) => c !== strong);
              if (rest[0]?.type === 'text') rest[0] = { ...rest[0], value: rest[0].value.replace(/^\s+/, '') };
              const cols: any[] = [];
              const sub = li.children.find((c: any) => c.type === 'list');
              (sub?.children ?? []).forEach((sl: any, j: number) => {
                const s = plainText(sl).trim(); const m = s.match(/^([^:：]+)[:：]\s*(.*)$/s);
                const label = m ? m[1].trim() : ''; const vals = (m ? m[2] : s).split(/\s*[,،]\s*/).filter(Boolean);
                cols.push(el('div', ['vc-col', ...(j ? ['vc-not'] : [])], [el('span', ['vc-k'], [txt(label)]), el('ul', null, vals.map((v) => el('li', null, [txt(v)])))]));
              });
              const on = k === 0;
              words.push(el('button', ['vc-w'], [txt(word)], { type: 'button', role: 'tab', id: `${uid}-t${k}`, 'aria-selected': on ? 'true' : 'false', 'aria-controls': `${uid}-p${k}`, tabIndex: on ? 0 : -1 }));
              panels.push(el('div', ['vc-panel', ...(on ? ['on'] : [])], [
                el('div', ['vc-ov'], [el('span', ['vc-k'], [txt(t(lang, 'overview'))]), el('p', null, rest)]),
                ...cols,
              ], { role: 'tabpanel', id: `${uid}-p${k}`, 'aria-labelledby': `${uid}-t${k}` }));
            });
            n.children = [el('div', ['vc-words'], words, { role: 'tablist' }), el('div', ['vc-panels'], panels)];
            props['data-voice'] = '';
          } else {
            n.children = [el('div', ['pc-grid'], items.map((li: any) => {
              const p = li.children.find((c: any) => c.type === 'paragraph');
              const kids: any[] = p?.children ?? [];
              const si = kids.findIndex((c: any) => c.type === 'strong');
              const quote = (si < 0 ? kids : kids.slice(0, si)).map((c: any) => c.type === 'text' ? { ...c, value: c.value.replace(/\s+$/, '') } : c).filter((c: any) => c.type !== 'break');
              const title = si < 0 ? [] : kids[si].children;
              const desc = si < 0 ? [] : kids.slice(si + 1).map((c: any, j: number) => j === 0 && c.type === 'text' ? { ...c, value: c.value.replace(/^\s+/, '') } : c);
              return el('figure', ['pc'], [
                el('div', ['pc-card'], [el('blockquote', ['pc-q'], quote)]),
                el('figcaption', ['pc-cap'], [el('strong', null, title), ...(desc.length ? [el('p', null, desc)] : [])]),
              ]);
            }))];
          }
        }
        if (name === 'spectrum') {
          const v = Math.max(0, Math.min(1, parseFloat(a.value ?? '0.5')));
          props.style = `--v:${v}`;
          n.children.push({ type: 'html', value: `<div class="spec-rail" aria-hidden="true"><i></i></div><div class="spec-ends"><span>${esc(a.start ?? '')}</span><span>${esc(a.end ?? '')}</span></div>` });
        }
        if (name === 'placeholder' || name === 'proposal') {
          const k = name === 'placeholder' ? 'placeholder' : 'proposal';
          n.children.unshift({ type: 'html', value: `<span class="badge badge-${k}" title="${esc(t(lang, k === 'placeholder' ? 'placeholderNote' : 'proposalNote'))}">${t(lang, k)}</span>` });
        }
        if (name === 'gallery' || name === 'image-grid') {
          const imgs: any[] = []; visit(n, 'image', (im: any) => { imgs.push(im); });
          const cap = a.captions !== 'off';
          const cls = a.layout ?? 'mosaic';
          props.className = ['blk', 'gallery', `g-${cls}`];
          if (a.cols) props.style = `--cols:${a.cols}`;
          n.children = [{ type: 'html', value: imgs.map((im) => `<figure class="g-item"><button type="button" class="g-btn" data-lb="${esc(im.url)}" aria-label="${esc(t(lang, 'zoom'))}: ${esc(im.alt ?? '')}"><img src="${esc(im.url)}" alt="${esc(im.alt ?? '')}" loading="lazy" decoding="async"></button>${cap && im.title ? `<figcaption>${esc(im.title)}</figcaption>` : ''}</figure>`).join('') }];
        }
        if (name === 'principles') {
          let k = 0;
          visit(n, 'listItem', (li: any) => { k++; li.data = { hProperties: { className: ['pr-item'], 'data-n': (lang === 'fa' ? localizeDigits(String(k).padStart(2, '0')) : String(k).padStart(2, '0')) } }; });
        }
        n.data = { hName: name === 'quote' ? 'blockquote' : 'div', hProperties: props, media: !TEXT_BLOCKS.includes(name) } as any;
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

    // ۵. گروه‌بندی سکشن‌ها (الگوی دوستونه):
    //    ردیف بالا = عنوان (h2) در یک ستون + متن معرفی در ستون دیگر
    //    زیرش = بلوک‌های بصری تمام‌عرض (هر چیزی که بعد از اولین بلوک بصری می‌آید)
    const isMedia = (c: any) => !!c.data?.media || (c.type === 'paragraph' && c.children.every((x: any) => x.type === 'image' || (x.type === 'text' && !x.value.trim())));
    const el = (cls: string, children: any[], tag = 'div', extra: Record<string, any> = {}) => ({ type: 'wrap', data: { hName: tag, hProperties: { className: cls.split(' '), ...extra } }, children });
    const out: any[] = []; let cur: any = null;
    const lead: any[] = [];
    for (const c of tree.children) {
      if (c.type === 'heading' && c.depth === 2) {
        cur = { head: c, text: [], media: [] }; out.push(cur);
      } else if (cur) (cur.media.length || isMedia(c) ? cur.media : cur.text).push(c);
      else lead.push(c);
    }
    const nodes: any[] = [];
    if (lead.length) {
      const lt = lead.filter((c) => !isMedia(c)); const lm = lead.filter(isMedia);
      if (!lt.length) nodes.push(el('sec sec-bare', lm, 'section'));
      else nodes.push(el('sec sec-lead', [
        { type: 'html', value: `<p class="sec-label">${t(lang, 'overview')}</p>` },
        el('lead-text', lt), ...(lm.length ? [el('sec-media', lm)] : []),
      ], 'section'));
    }
    for (const s of out) {
      const id = s.head.data.hProperties.id;
      nodes.push(el(`sec${s.text.length ? '' : ' no-text'}`, [
        el('sec-row', [el('sec-head', [s.head]), ...(s.text.length ? [el('sec-text', s.text)] : [])]),
        ...(s.media.length ? [el('sec-media', s.media)] : []),
      ], 'section', { 'aria-labelledby': id }));
    }
    tree.children = nodes;
  };

  const html = String(unified().use(remarkParse).use(remarkGfm).use(remarkDirective).use(plugin)
    .use(remarkRehype, { allowDangerousHtml: true }).use(rehypeStringify, { allowDangerousHtml: true }).processSync(src));
  return { html, sections, warnings };
}
