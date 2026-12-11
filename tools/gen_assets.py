"""
تولید دارایی‌های برداری پیشنهادی aminxdesign (Claude):
- نسخه‌های رنگی لوگوتایپ، نشانه‌ی «AX» (پیشنهاد)، آیکن اپ
- شش تصویرسازی خطی با مضمون سه‌بعدی
- مجموعه‌ی آیکن ۲۴×۲۴ با خط ۱٫۵
اجرا: python3 tools/gen_assets.py
"""
import os, re, math
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'brands', 'aminxdesign', 'assets')
C = dict(midnight='#0F2027', sand='#D8CBBA', umber='#59453A', stone='#8D8777', clay='#D9B18E', dune='#F2D4AE', ink='#0A0F11', paper='#F6F1EA', white='#FFFFFF')

def w(rel, s):
    p = os.path.join(ROOT, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w').write(s)

# ── لوگو ──
src = open(os.path.join(ROOT, 'logo', 'wordmark.svg')).read()
paths = re.findall(r'<path class="st0" d="([^"]+)"', src)
poly = re.findall(r'<polygon class="st0" points="([^"]+)"', src)[0]
rect = re.search(r'<rect class="st0" ([^/]+)/>', src).group(1)
def wordmark(fill):
    body = ''.join(f'<path d="{d}"/>' for d in paths) + f'<polygon points="{poly}"/><rect {rect}/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 42.05"><g fill="{fill}">{body}</g></svg>\n'
for k in ('sand', 'midnight', 'umber', 'clay', 'ink', 'paper', 'white', 'dune', 'stone'):
    w(f'logo/wordmark-{k}.svg', wordmark(C[k]))
# نشانه‌ی AXD: «A»، «X» و «D» خود لوگوتایپ، کنار هم (مخفف برند به تصمیم امین: AXD)
A, X, D = paths[0], paths[5], paths[6]
GAP = 1.6
dx = -108.2 + 29.74 + GAP
dd = -143.41 + 29.74 + GAP + 33.13 + GAP
sw = 29.74 + GAP + 33.13 + GAP + 26.27
def glyphs():
    return f'<path d="{A}"/><path transform="translate({dx:.2f} 0)" d="{X}"/><path transform="translate({dd:.2f} 0)" d="{D}"/>'
def symbol(fill):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0.78 {sw:.2f} 33.31">'
            f'<g fill="{fill}">{glyphs()}</g></svg>\n')
for k in ('sand', 'midnight', 'umber', 'clay', 'ink', 'paper', 'white', 'dune', 'stone'):
    w(f'logo/symbol-{k}.svg', symbol(C[k]))
def appicon(bg, fg):
    s = 100; inner = 64; sc = inner / sw; ty = (s - 33.31 * sc) / 2 - 0.78 * sc
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s} {s}"><rect width="{s}" height="{s}" rx="22" fill="{bg}"/>'
            f'<g transform="translate({(s - inner) / 2:.2f} {ty:.2f}) scale({sc:.4f})" fill="{fg}">{glyphs()}</g></svg>\n')
w('logo/app-icon.svg', appicon(C['midnight'], C['sand']))
w('logo/app-icon-sand.svg', appicon(C['sand'], C['midnight']))

# ── تصویرسازی خطی ──
def svgcard(bg, fg, inner, sw=3.4):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="{bg}"/>'
            f'<g fill="none" stroke="{fg}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">{inner}</g></svg>\n')
def ell(cx, cy, rx, ry, rot=0, extra=''):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})" {extra}/>'
def iso(x, y, z, s=210, cx=400, cy=300):
    return cx + (x - z) * s * math.cos(math.radians(30)), cy + (x + z) * s * math.sin(math.radians(30)) - y * s
ill = {}
# ۱. وایرفریم مکعب
V = {k: iso(*k) for k in [(a, b, c) for a in (0, 1) for b in (0, 1) for c in (0, 1)]}
V = {k: iso(k[0] - .5, k[1] - .5, k[2] - .5) for k in V}
E = [(a, b) for a in V for b in V if a < b and sum(abs(i - j) for i, j in zip(a, b)) == 1]
hidden = (1, 0, 1)
inner = ''.join(f'<line x1="{V[a][0]:.1f}" y1="{V[a][1]:.1f}" x2="{V[b][0]:.1f}" y2="{V[b][1]:.1f}"{" stroke-dasharray=\"6 9\" opacity=\".55\"" if hidden in (a, b) else ""}/>' for a, b in E)
inner += ''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="currentColor" stroke="none"/>' for k, (x, y) in V.items() if k != hidden)
ill['wireframe'] = ('umber', 'dune', inner)
# ۲. مدار
inner = '<circle cx="400" cy="300" r="120"/>' + ell(400, 300, 230, 70, -18) + ell(400, 300, 190, 46, 24, 'stroke-dasharray="4 10"') + '<circle cx="612" cy="232" r="10" fill="currentColor" stroke="none"/>'
ill['orbit'] = ('clay', 'midnight', inner)
# ۳. نورپردازی سه‌نقطه‌ای
inner = '<circle cx="400" cy="330" r="80"/>'
for ang, r, lab in ((-140, 22, 'key'), (-40, 14, 'fill'), (100, 18, 'rim')):
    a = math.radians(ang); lx, ly = 400 + math.cos(a) * 250, 330 + math.sin(a) * 220
    inner += f'<circle cx="{lx:.1f}" cy="{ly:.1f}" r="{r}"/>'
    for k in (-1, 0, 1):
        b = a + math.pi + k * 0.12
        inner += f'<line x1="{lx + math.cos(b) * (r + 12):.1f}" y1="{ly + math.sin(b) * (r + 12):.1f}" x2="{lx + math.cos(b) * (r + 120):.1f}" y2="{ly + math.sin(b) * (r + 120):.1f}" opacity=".7"/>'
ill['lighting'] = ('sand', 'umber', inner)
# ۴. دوربین و فراستوم
inner = '<rect x="120" y="270" width="70" height="60" rx="8"/><path d="M190 286 L214 272 V328 L190 314"/>'
far = [(620, 150), (700, 190), (700, 450), (620, 410)]
far = [(560, 130), (700, 160), (700, 470), (560, 440)]
inner += f'<polygon points="{" ".join(f"{x},{y}" for x, y in far)}"/>'
inner += ''.join(f'<line x1="214" y1="300" x2="{x}" y2="{y}" opacity=".6"/>' for x, y in far)
inner += '<polygon points="380,232 430,240 430,360 380,352" stroke-dasharray="5 8"/>'
ill['camera'] = ('midnight', 'clay', inner)
# ۵. افق و کف شطرنجی
vp = (400, 250)
inner = '<line x1="60" y1="250" x2="740" y2="250"/><circle cx="400" cy="170" r="46"/>'
for i in range(-6, 7):
    inner += f'<line x1="{vp[0]}" y1="{vp[1]}" x2="{400 + i * 120}" y2="600" opacity=".75"/>'
for j in range(1, 7):
    y = 250 + (350) * (j / 6) ** 1.8
    inner += f'<line x1="60" y1="{y:.1f}" x2="740" y2="{y:.1f}" opacity=".75"/>'
ill['horizon'] = ('dune', 'umber', inner)
# ۶. توپولوژی کره
inner = '<circle cx="400" cy="300" r="170"/>'
for k in range(1, 5):
    inner += ell(400, 300, 170 * math.cos(math.radians(k * 18)), 170, 0) if False else ''
for k in (-60, -30, 0, 30, 60):
    y = 300 - 170 * math.sin(math.radians(k)); rx = 170 * math.cos(math.radians(k))
    inner += ell(400, round(y, 1), round(rx, 1), round(rx * 0.22, 1))
for k in (30, 60, 90):
    inner += ell(400, 300, round(170 * math.cos(math.radians(k)), 1), 170)
ill['topology'] = ('ink', 'sand', inner)
for name, (bg, fg, inner) in ill.items():
    w(f'illustrations/{name}.svg', svgcard(C[bg], C[fg], inner).replace('currentColor', C[fg]))

# ── آیکن‌ها ──
I = {
 'cube': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
 'sphere': '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="3.5"/><ellipse cx="12" cy="12" rx="3.5" ry="9"/>',
 'cylinder': '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12M19 6v12M5 18a7 2.5 0 0 0 14 0"/>',
 'camera': '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10.5l5-2.5v8l-5-2.5"/>',
 'light': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
 'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 'aperture': '<circle cx="12" cy="12" r="9"/><path d="M14.3 3.3L8.5 13.4M20.6 9H9M17.8 18.6L12 8.6M9.7 20.7l5.8-10.1M3.4 15H15M6.2 5.4l5.8 10"/>',
 'layers': '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5"/>',
 'palette': '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4.1-4-7.4-9-7.4z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
 'keyframe': '<path d="M12 4l8 8-8 8-8-8z"/>',
 'timeline': '<path d="M3 19h18M7 13v6M15 10v9"/><path d="M7 8l2.5 2.5L7 13l-2.5-2.5zM15 5l2.5 2.5L15 10l-2.5-2.5z"/>',
 'grid': '<path d="M2 20L8 8h8l6 12z"/><path d="M5 14h14M12 8v12M10 8l-3 12M14 8l3 12"/>',
 'curve': '<path d="M4 18C8 6 16 6 20 18"/><path d="M4 18L9 7M20 18L15 7" opacity=".6"/><circle cx="9" cy="7" r="1.5"/><circle cx="15" cy="7" r="1.5"/>',
 'eye': '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 'download': '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
 'link': '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>',
 'play': '<path d="M8 5l11 7-11 7z"/>',
 'search': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 'sliders': '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
 'folder': '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
 'image': '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
 'frame': '<path d="M6 2v16h16M2 6h16v16"/>',
 'move': '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
 'orbit': '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
 'scale': '<path d="M4 20L20 4M14 4h6v6M10 20H4v-6"/>',
 'sparkle': '<path d="M12 3c.6 4.8 3.2 7.4 8 8-4.8.6-7.4 3.2-8 8-.6-4.8-3.2-7.4-8-8 4.8-.6 7.4-3.2 8-8z"/>',
 'chat': '<path d="M4 5h16v11H9l-5 4z"/>',
 'check': '<path d="M5 12.5l4.5 4.5L19 7"/>',
 'arrow-forward': '<path d="M5 12h14M13 6l6 6-6 6"/>',
}
for k, v in I.items():
    w(f'icons/{k}.svg', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">{v}</svg>\n')
print('ok', len(I), 'icons', len(ill), 'illustrations')
