"""
رندرهای انتزاعی سه‌بعدی برای فصل «عکاسی» گاید aminxdesign (پیشنهاد Claude، موقت).
یک ری‌مارچر کوچک با numpy: بدون هیچ نرم‌افزار سه‌بعدی، رایگان و قابل بازتولید.
اجرا:  python3 tools/render_photos.py   (خروجی در brands/aminxdesign/assets/photos/)
وقتی رندرهای واقعی امین آماده شد، همین فایل‌ها جایگزین می‌شوند.
"""
import sys, os, numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'brands', 'aminxdesign', 'assets', 'photos')
os.makedirs(OUT, exist_ok=True)

def hexrgb(h):
    h = h.lstrip('#'); return np.array([int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]) ** 2.2

P = {k: hexrgb(v) for k, v in dict(midnight='#0F2027', sand='#D8CBBA', umber='#59453A', stone='#8D8777',
                                    clay='#D9B18E', dune='#F2D4AE', ink='#0A0F11', paper='#F6F1EA').items()}

def norm(v): return v / np.linalg.norm(v, axis=-1, keepdims=True)
def length(v): return np.sqrt((v * v).sum(-1))

# ── SDF primitives (p: (N,3)) ──
def sphere(c, r): return lambda p: length(p - c) - r
def box(c, b, r=0.0):
    def f(p):
        q = np.abs(p - c) - (np.array(b) - r)
        return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
    return f
def torus(c, R, r, rot=None):
    def f(p):
        q = p - c
        if rot is not None: q = q @ rot
        xz = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2) - R
        return np.sqrt(xz ** 2 + q[:, 1] ** 2) - r
    return f
def cylinder(c, r, h, rr=0.02):
    def f(p):
        q = p - c
        d = np.stack([np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2) - r + rr, np.abs(q[:, 1]) - h + rr], -1)
        return np.minimum(d.max(-1), 0) + length(np.maximum(d, 0)) - rr
    return f
def capsule(a, b, r):
    a, b = np.array(a, float), np.array(b, float)
    def f(p):
        pa, ba = p - a, b - a
        h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
        return length(pa - h[:, None] * ba) - r
    return f
def arch(c, R, r, depth, rot=None):
    # نیم‌حلقه‌ی ضخیم (قوس) ایستاده روی زمین
    def f(p):
        q = p - c
        if rot is not None: q = q @ rot
        d2 = np.sqrt(q[:, 0] ** 2 + q[:, 1] ** 2)
        ring = np.abs(d2 - R) - r
        d = np.maximum(ring, np.abs(q[:, 2]) - depth)
        return np.maximum(d, -q[:, 1])
    return f
def roty(a):
    c, s = np.cos(a), np.sin(a); return np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
def rotx(a):
    c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, s], [0, -s, c]])

def studio(curve=1.2, wall=-3.0):
    # «سایک» استودیو: کف + دیوار با انحنای نرم بینشان — فاصله‌ی دقیق تا هر سه تکه (بدون تخمین بیش از حد)
    def f(p):
        y, z = p[:, 1], p[:, 2]
        zc = wall + curve
        d_floor = np.where(z >= zc, y, np.sqrt((z - zc) ** 2 + y ** 2))
        d_wall = np.where(y >= curve, z - wall, np.sqrt((z - wall) ** 2 + (y - curve) ** 2))
        corner = (z < zc) & (y < curve)
        d_arc = np.where(corner, curve - np.sqrt((z - zc) ** 2 + (y - curve) ** 2), np.inf)
        return np.minimum(np.minimum(d_floor, d_wall), d_arc)
    return f

def render(name, objs, mats, cam, look, W=1400, H=1050, fov=32, key=(-0.5, 0.8, 0.45), keyc=(1.0, 0.96, 0.9),
           amb=0.35, ambc=None, fog=None, rim=0.25, exposure=1.0, grain=0.018, soft=10.0, vignette=0.28):
    print('render', name, flush=True)
    cam, look = np.array(cam, float), np.array(look, float)
    fw = norm(look - cam); rt = norm(np.cross(fw, [0, 1, 0])); up = np.cross(rt, fw)
    ys, xs = np.mgrid[0:H, 0:W]
    t = np.tan(np.radians(fov) / 2)
    u = (2 * (xs + 0.5) / W - 1) * t * W / H; v = (1 - 2 * (ys + 0.5) / H) * t
    rd = norm(u.reshape(-1, 1) * rt + v.reshape(-1, 1) * up + fw).astype(np.float64)
    N = rd.shape[0]
    def scene(p):
        ds = np.stack([o(p) for o in objs], -1)
        return ds.min(-1), ds.argmin(-1)
    dist = np.zeros(N); hit = np.zeros(N, bool); alive = np.ones(N, bool)
    for _ in range(160):
        idx = np.nonzero(alive)[0]
        if not len(idx): break
        p = cam + rd[idx] * dist[idx, None]
        d, _ = scene(p)
        dist[idx] += d * 0.9
        h = d < 1e-3; far = dist[idx] > 40
        hit[idx[h]] = True; alive[idx[h | far]] = False
    p = cam + rd * dist[:, None]
    col = np.zeros((N, 3))
    hi = np.nonzero(hit)[0]; ph = p[hi]
    _, mid = scene(ph)
    e = 1e-3
    n = norm(np.stack([scene(ph + np.array(dv))[0] - scene(ph - np.array(dv))[0] for dv in ([e, 0, 0], [0, e, 0], [0, 0, e])], -1))
    L = norm(np.array(key, float))
    # سایه‌ی نرم
    sh = np.ones(len(hi)); tt = np.full(len(hi), 0.02)
    pd = np.full(len(hi), 1e10)
    for _ in range(220):
        d, _ = scene(ph + n * 0.002 + L * tt[:, None])
        # تخمین بهبودیافته‌ی نیم‌سایه (بدون نوار)؛ گام کوچک تا لبه‌ی اجسام جا نیفتد
        y = d * d / (2 * pd); dd = np.sqrt(np.maximum(d * d - y * y, 0))
        sh = np.minimum(sh, soft * dd / np.maximum(tt - y, 1e-4)); pd = d
        tt += np.clip(d, 0.004, 0.05)
        if tt.min() > 8: break
    sh = np.clip(sh, 0, 1); sh = sh * sh * (3 - 2 * sh)
    # AO
    ao = np.zeros(len(hi))
    for i in range(1, 6):
        hs = 0.06 * i; d, _ = scene(ph + n * hs); ao += (hs - d) / (2 ** i)
    ao = np.clip(1 - 2.2 * ao, 0, 1)
    albedo = np.array([mats[i][0] for i in range(len(mats))])[mid]
    rough = np.array([mats[i][1] for i in range(len(mats))])[mid]
    V = -rd[hi]
    diff = np.clip((n * L).sum(-1), 0, 1) * sh
    Hh = norm(L + V); shin = 2 / np.maximum(rough ** 4, 1e-3)
    spec = np.clip((n * Hh).sum(-1), 0, 1) ** np.minimum(shin, 2000) * (1 - rough) * sh * 0.9
    fres = (1 - np.clip((n * V).sum(-1), 0, 1)) ** 4
    ambc = np.array(ambc if ambc is not None else [1, 1, 1], float)
    sky = 0.5 + 0.5 * n[:, 1]
    lit = albedo * (diff[:, None] * np.array(keyc) * 1.7 + amb * ambc * (0.55 + 0.45 * sky)[:, None] * ao[:, None]) \
        + spec[:, None] * np.array(keyc) + rim * fres[:, None] * ao[:, None] * albedo * 1.5
    col[hi] = lit
    if fog is not None:
        fc, fd = np.array(fog[0]), fog[1]
        f = 1 - np.exp(-np.maximum(dist - fd, 0) * 0.08)
        col = col * (1 - f[:, None]) + fc * f[:, None]
        col[~hit] = fc
    col *= exposure
    col = col / (1 + col * 0.15)          # شانه‌ی نرم
    img = np.clip(col, 0, 1) ** (1 / 2.2)
    img = img.reshape(H, W, 3)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((xx - W / 2) / W) ** 2 + ((yy - H / 2) / H) ** 2)
    img *= (1 - vignette * r ** 2 * 2.2)[..., None]
    rng = np.random.default_rng(7)
    img += rng.normal(0, grain, (H, W, 1))
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(os.path.join(OUT, name + '.jpg'), quality=86, optimize=True, progressive=True)

S = [0.0]
scenes = {}
def scene_def(f): scenes[f.__name__] = f; return f

@scene_def
def clay_sphere():          # شن: کره‌ی رس روی سکوی خاک‌سوخته
    render('clay-sphere', [studio(), cylinder([0.35, 0.35, 0], 0.9, 0.35, 0.05), sphere([0.35, 1.25, 0], 0.55), sphere([-1.3, 0.28, 0.6], 0.28)],
           [(P['sand'], 0.9), (P['umber'], 0.75), (P['clay'], 0.35), (P['dune'], 0.5)],
           cam=[0.2, 1.6, 6.2], look=[0, 0.8, 0], key=(-0.6, 0.9, 0.5), amb=0.45)

@scene_def
def midnight_torus():       # نیمه‌شب: حلقه‌ی رس با نور لبه
    render('midnight-torus', [studio(), torus([0, 1.15, 0], 0.85, 0.3, rotx(1.15) @ roty(0.5)), sphere([1.4, 0.25, 0.9], 0.25)],
           [(P['midnight'], 0.8), (P['clay'], 0.3), (P['sand'], 0.4)],
           cam=[0, 1.5, 6.5], look=[0, 1.0, 0], key=(0.7, 0.55, -0.25), keyc=(1.0, 0.85, 0.7), amb=0.12, rim=0.9, exposure=1.15)

@scene_def
def dune_arches():          # تپه: قوس‌های پشت‌سرهم
    objs = [studio()] + [arch([-1.2 + i * 0.95, 0, -0.4 * i], 0.75 - i * 0.06, 0.16, 0.18) for i in range(4)]
    render('dune-arches', objs, [(P['dune'], 0.9)] + [(c, 0.6) for c in (P['clay'], P['sand'], P['dune'], P['clay'])],
           cam=[2.8, 1.4, 5.6], look=[0.2, 0.6, -0.6], key=(-0.8, 0.7, 0.3), amb=0.5)

@scene_def
def stone_steps():          # سنگ: پله‌های گرد
    objs = [studio()] + [box([0.9 - i * 0.6, 0.15 + i * 0.15, -0.2], [0.3, 0.15 + i * 0.15, 0.7], 0.06) for i in range(4)] + [sphere([1.0, 0.62, -0.2], 0.32)]
    render('stone-steps', objs, [(P['stone'], 0.9)] + [(P['sand'], 0.8)] * 4 + [(P['umber'], 0.3)],
           cam=[3.2, 2.4, 4.8], look=[0, 0.5, -0.3], key=(0.4, 0.9, 0.6), amb=0.4)

@scene_def
def ink_capsules():         # مرکب: کپسول‌های معلق
    objs = [studio(), capsule([-0.9, 0.6, 0], [-0.2, 1.7, 0], 0.26), capsule([0.1, 0.4, 0.3], [1.0, 0.9, -0.2], 0.22), sphere([0.55, 1.75, -0.1], 0.3)]
    render('ink-capsules', objs, [(P['ink'], 0.85), (P['sand'], 0.35), (P['clay'], 0.25), (P['dune'], 0.4)],
           cam=[0, 1.3, 6.4], look=[0, 1.0, 0], key=(-0.5, 0.6, 0.6), amb=0.14, rim=0.6, exposure=1.2)

@scene_def
def paper_stack():          # کاغذ: مکعب‌های روی‌هم
    objs = [studio(), box([0, 0.3, 0], [0.6, 0.3, 0.6], 0.07), box([0.1, 0.85, 0.05], [0.42, 0.25, 0.42], 0.07),
            box([0.05, 1.3, 0.0], [0.26, 0.2, 0.26], 0.07), sphere([-1.2, 0.22, 0.7], 0.22)]
    render('paper-stack', objs, [(P['paper'], 0.95), (P['sand'], 0.7), (P['clay'], 0.6), (P['dune'], 0.5), (P['umber'], 0.4)],
           cam=[2.6, 2.1, 5.2], look=[0, 0.7, 0], key=(-0.4, 0.9, 0.3), amb=0.55, W=1050, H=1312)

@scene_def
def umber_pebbles():        # خاک‌سوخته: نمای نزدیک سنگریزه‌ها
    rng = np.random.default_rng(3)
    objs = [lambda p: p[:, 1]]
    for i in range(14):
        c = [rng.uniform(-1.6, 1.6), 0, rng.uniform(-1.4, 1.0)]; r = rng.uniform(0.18, 0.38)
        c[1] = r * 0.6
        objs.append((lambda c, r: (lambda p: length((p - c) * np.array([1, 1.6, 1])) / 1.6 - r * 0.62))(np.array(c), r))
    mats = [(P['umber'], 0.9)] + [((P['clay'], P['sand'], P['umber'], P['stone'])[i % 4], 0.45 + 0.1 * (i % 3)) for i in range(14)]
    render('umber-pebbles', objs, mats, cam=[0, 3.2, 3.0], look=[0, 0, -0.2], fov=40, key=(0.6, 0.7, 0.3), amb=0.35, W=1050, H=1312)

@scene_def
def sand_ring():            # شن: حلقه‌ی ایستاده و کره در افق
    render('sand-ring', [studio(curve=2.0, wall=-4), torus([0, 1.1, -0.6], 1.0, 0.1, rotx(np.pi / 2)), sphere([0, 0.42, -0.6], 0.42)],
           [(P['sand'], 0.95), (P['umber'], 0.35), (P['clay'], 0.4)],
           cam=[0, 1.1, 6.0], look=[0, 0.95, 0], key=(-0.3, 0.5, 0.8), amb=0.45, W=1400, H=1050)

if __name__ == '__main__':
    names = sys.argv[1:] or list(scenes)
    for n in names: scenes[n]()
