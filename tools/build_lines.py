"""Runs in GitHub Actions. Builds each ski line in tools/line_defs.json from public data:
ground and every tree from USGS 3DEP lidar (2022, public domain), an aerial photo and place names from The National Map.
Local frame: +z runs from the top point to the bottom point, +x is the skier's left. See CLAUDE.md for places that are off limits."""
import gzip, io, json, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor
import laspy, numpy as np, requests
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter
from scipy.sparse import csr_matrix
from scipy.sparse.linalg import spsolve
SURVEYS = ['WA_CentralWildfire_1_D22', 'WA_EasternCascades_6_2019', 'WA_EasternCascades_5_2019']   # newest first; older ones fill its gaps
ROOT = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/'
STEP, HALF, PRE, POST = 5, 560, 150, 460
to_utm, merc_utm, utm_merc = (Transformer.from_crs(a, b, always_xy=True) for a, b in ((4326, 32610), (3857, 32610), (32610, 3857)))
utm_ll = Transformer.from_crs(32610, 4326, always_xy=True)
S = requests.Session(); S.mount('https://', requests.adapters.HTTPAdapter(pool_maxsize=32, max_retries=4))
def get(u, t=60):
    r = S.get(u, timeout=t); r.raise_for_status(); return r
R = json.load(open('data/stevens-5m.json')); dem = np.fromfile('data/stevens-5m.u16', '<u2').reshape(R['h'], R['w']) / 10
region = lambda e, n: map_coordinates(dem, [(R['y1'] - n) / R['cell'] - .5, (e - R['x0']) / R['cell'] - .5], order=1, mode='nearest')
class Survey:
    def __init__(self, name):
        self.name, self.url, self.hier = name, ROOT + name + '/', {}; m = get(self.url + 'ept.json').json()
        self.B, self.span = m['bounds'], m['span']; self.cube = self.B[3] - self.B[0]; self.load('0-0-0-0'); print(name, m['points'], flush=True)
    def load(self, key): self.hier.update(get(self.url + f'ept-hierarchy/{key}.json').json())
    def nodes(self, box):
        x0, y0, x1, y1 = box; out = []; todo = [(0, 0, 0, 0)]
        while todo:
            d, x, y, z = todo.pop(); k = f'{d}-{x}-{y}-{z}'; n = self.hier.get(k)
            if n is None: continue
            s = self.cube / 2 ** d; a, b = self.B[0] + x * s, self.B[1] + y * s
            if a > x1 or a + s < x0 or b > y1 or b + s < y0: continue
            if n == -1: self.load(k); n = self.hier.get(k, 0)
            if n > 0: out.append((k, d, a, b, s))
            todo += [(d + 1, 2 * x + i, 2 * y + j, 2 * z + l) for i in (0, 1) for j in (0, 1) for l in (0, 1)]
        return out
    def fetch(self, k):
        for i in range(4):
            try:
                l = laspy.read(io.BytesIO(get(self.url + f'ept-data/{k}.laz').content)); return np.asarray(l.x), np.asarray(l.y), np.asarray(l.z), np.asarray(l.classification)
            except Exception as e: err = e; time.sleep(2 * i + 1)
        print('lost', k, err, flush=True); return None
surveys = [Survey(n) for n in SURVEYS]

names = []
for layer in (5, 6, 7):
    try:
        q = get(f'https://carto.nationalmap.gov/arcgis/rest/services/geonames/MapServer/{layer}/query?geometry=-121.16,47.705,-121.02,47.82&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=gaz_name&f=json&where=1%3D1').json()
        for f in q['features']:
            g = f['geometry']; p = g.get('points', [[g.get('x'), g.get('y')]]); p = p[-1] if layer == 6 else p[0]
            if '(not official)' not in f['attributes']['gaz_name']: names.append((f['attributes']['gaz_name'], *p))
    except Exception as e: print('names', layer, e)
names = sorted(set(names)); print('names', len(names))

tiles = {}
def tile(x, y, Z=16):
    if (x, y) not in tiles:
        try: tiles[x, y] = np.asarray(Image.open(io.BytesIO(get(f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{Z}/{y}/{x}', 40).content)).convert('RGB'))
        except Exception as e: tiles[x, y] = None; print('tile', x, y, e)
    return tiles[x, y]

def tops(chm):
    """Tree tops: highest first, each one claiming the ground its crown would cover."""
    f = gaussian_filter(chm, .6); pk = np.argwhere((maximum_filter(f, 3) == f) & (chm > 3.5)); h = chm[pk[:, 0], pk[:, 1]]
    keep, grid = [], {}
    for i in np.argsort(-h):
        r, c = pk[i]; R0 = 1.7 + .06 * h[i]; a, b = r // 5, c // 5
        if any((r - p) ** 2 + (c - q) ** 2 < R0 * R0 for u in (-1, 0, 1) for v in (-1, 0, 1) for p, q in grid.get((a + u, b + v), ())): continue
        grid.setdefault((a, b), []).append((r, c)); keep.append((r, c, h[i]))
    return np.array(keep)

def stretch(d, has):
    """Carry the lidar's height correction across the gaps like a stretched sheet, so the two surveys meet without a step."""
    h, w = d.shape; n = np.full((h, w), -1); n[~has] = np.arange((~has).sum()); R_, C_ = np.nonzero(~has); m = len(R_); out = d.copy()
    if not m: return out
    rows, cols, vals, rhs, deg = [], [], [], np.zeros(m), np.zeros(m)
    for a, b in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        r, c = R_ + a, C_ + b; ok = (r >= 0) & (r < h) & (c >= 0) & (c < w); i = np.flatnonzero(ok); j = n[r[ok], c[ok]]; deg[i] += 1; q = j >= 0
        rows.append(i[q]); cols.append(j[q]); vals.append(-np.ones(q.sum())); rhs[i[~q]] += d[r[ok], c[ok]][~q]
    A = csr_matrix((np.concatenate(vals + [deg]), (np.concatenate(rows + [np.arange(m)]), np.concatenate(cols + [np.arange(m)]))), (m, m)); out[~has] = spsolve(A, rhs); return out

FINE, UNIT = 2, .02
def fine(ground, X, Z, y, W, H):
    """The small shapes the 5 m grid averages away: rolls, gullies, ledges. Each 2 m cell is moved off the 5 m surface by what the lidar
    says there. Where no pulse reached the ground (thick trees) it eases back to the 5 m surface, so nothing is invented."""
    w, h = W // FINE + 1, H // FINE + 1; coarse = lambda z, x: map_coordinates(ground, [z / STEP, x / STEP], order=1, mode='nearest')
    i = ((Z / FINE).round().astype(int), (X / FINE).round().astype(int)); s, n = np.zeros((h, w)), np.zeros((h, w)); np.add.at(s, i, y - coarse(Z, X)); np.add.at(n, i, 1); n = np.minimum(n, 4) / 4 / np.maximum(n, 1) * (n > 0) * n
    r = np.where(n > 0, s / np.maximum(np.bincount(i[0] * w + i[1], minlength=w * h).reshape(h, w), 1), 0); near = gaussian_filter(n, 1.5); wide = gaussian_filter(r * n, 1.5) / np.maximum(near, 1e-6) * np.minimum(1, near / .15)
    zz, xx = np.mgrid[0:h, 0:w] * FINE; g = coarse(zz.astype(float), xx.astype(float)) + n * r + (1 - n) * wide; base = float(np.floor(g.min())); q = np.round((g - base) / UNIT); assert q.max() < 65536
    print('   fine', w, h, 'measured %.2f' % (n > 0).mean(), 'rms change %.2f' % np.std(g - coarse(zz.astype(float), xx.astype(float))), flush=True); return q.astype('<u2'), dict(step=FINE, w=w, h=h, base=base, unit=UNIT)
def pack(q):
    """Differences across, then down, low bytes then high bytes, zipped. js/fine.js undoes it."""
    d = np.diff(q, axis=1, prepend=np.zeros((q.shape[0], 1), 'u2')).astype('u2'); d = np.diff(d, axis=0, prepend=np.zeros((1, q.shape[1]), 'u2')).astype('<u2'); b = d.tobytes(); return gzip.compress(b[::2] + b[1::2], 9, mtime=0)

os.makedirs('data/lines', exist_ok=True); out = []; only = sys.argv[1:]
old = {l['id']: l for l in json.load(open('data/lines.json'))} if os.path.exists('data/lines.json') else {}
for l in json.load(open('tools/line_defs.json')):
    t0 = time.time(); a, b = (np.array(to_utm.transform(*l[k][::-1])) for k in ('top', 'bottom')); d = b - a; L = float(np.hypot(*d)); u = d / L
    az = float(np.degrees(np.arctan2(u[0], u[1])) % 360); left = np.array([-u[1], u[0]])
    want = dict(top=l['top'], bottom=l['bottom'], v=5)
    was = old.get(l['id'], {}); whole = was.get('built') == {**want, 'v': 4} and was['cover'] >= .995   # version 5 only changed how gaps are filled
    if (was.get('built') == want or whole) and l['id'] not in only:
        out.append({**old[l['id']], **{k: l[k] for k in ('name', 'end', 'road', 'car', 'walk', 'note')}}); continue
    corner = [a + left * x + u * z for x in (-HALF, HALF) for z in (-PRE, L + POST)]; mx, my = utm_merc.transform(*np.array(corner).T)
    k0 = 1 / math.cos(math.radians(l['top'][0])); W, H = 2 * HALF, int((PRE + L + POST) // STEP) * STEP; gw, gh = W // STEP + 1, H // STEP + 1
    print(l['id'], 'length', round(L), 'azimuth', round(az), flush=True)
    top = np.full((H + 1, W + 1), -np.inf, 'f4'); ground = np.full((gh, gw), np.nan); seen = np.zeros((gh // 4 + 1, gw // 4 + 1), bool); pts = 0; shots = []
    zs, xs = np.mgrid[0:gh, 0:gw] * STEP; reg = region(a[0] + left[0] * (xs - HALF) + u[0] * (zs - PRE), a[1] + left[1] * (xs - HALF) + u[1] * (zs - PRE))
    for sv in surveys:
        if seen.all(): break
        keep = []
        for k, dep, x, y, s in sv.nodes((mx.min(), my.min(), mx.max(), my.max())):
            if dep and sv.cube / 2 ** (dep - 1) / sv.span < .7 * k0: continue            # about 0.7 m point spacing is enough
            e, n = merc_utm.transform(x + s / 2, y + s / 2); q = np.array([e, n]) - a; r = s / k0 * .71
            if abs(q @ left) < HALF + r and -PRE - r < q @ u < L + POST + r: keep.append(k)
        mine = []; t1 = np.full_like(top, -np.inf); gs, gn = np.zeros((gh, gw)), np.zeros((gh, gw)); hit = np.zeros_like(seen, int)
        with ThreadPoolExecutor(20) as ex:
            for p in ex.map(sv.fetch, keep):
                if p is None: continue
                e, n = merc_utm.transform(p[0], p[1]); X = (e - a[0]) * left[0] + (n - a[1]) * left[1] + HALF; Z = (e - a[0]) * u[0] + (n - a[1]) * u[1] + PRE
                ok = (X >= 0) & (X < W) & (Z >= 0) & (Z < H) & ~np.isin(p[3], (7, 13, 14, 15, 16, 17, 18)); X, Z, y, c = X[ok], Z[ok], p[2][ok], p[3][ok]; pts += len(X)
                np.maximum.at(t1, (Z.round().astype(int), X.round().astype(int)), y); np.add.at(hit, ((Z / 20).astype(int), (X / 20).astype(int)), 1)
                g = np.isin(c, (2, 9)); mine.append((X[g], Z[g], y[g])); i = ((Z[g] / STEP).round().astype(int), (X[g] / STEP).round().astype(int)); np.add.at(gs, i, y[g]); np.add.at(gn, i, 1)
        new = (hit > 40) & ~seen; big = np.kron(new, np.ones((20, 20), bool))[:H + 1, :W + 1]; big = np.pad(big, ((0, H + 1 - big.shape[0]), (0, W + 1 - big.shape[1])), 'edge'); top = np.where(big, t1, top)
        cell = np.kron(new, np.ones((4, 4), bool))[:gh, :gw]; has = (gn > 0) & cell; ground = np.where(has, gs / np.maximum(gn, 1), ground); seen |= new
        if mine: mx_, mz_, my_ = (np.concatenate(v) for v in zip(*mine)); ok = new[(mz_ / 20).astype(int), (mx_ / 20).astype(int)]; shots.append((mx_[ok], mz_[ok], my_[ok]))
        if has.any(): off = np.median((ground - reg)[has]); print('  ', sv.name, 'nodes', len(keep), 'adds %.2f' % new.mean(), 'offset %.2f' % off, flush=True); assert abs(off) < 12
    has = ~np.isnan(ground); ground = np.where(has, ground, reg + stretch(np.where(has, ground - reg, 0), has)); inside = seen[:H // 20, :W // 20]; cover = float(inside.mean())
    zz, xx = np.mgrid[0:H + 1, 0:W + 1]; chm = top - map_coordinates(ground, [zz / STEP, xx / STEP], order=1, mode='nearest'); chm[~np.isfinite(chm)] = 0; chm = np.clip(chm, 0, None); chm[chm > 65] = 0
    tr = tops(chm); print('  points', pts, 'lidar cover %.3f' % cover, 'trees', len(tr), 'median h', np.median(tr[:, 2]).round(1), 'max', tr[:, 2].max().round(1), 'canopy %.2f' % (chm > 3.5).mean(), flush=True)
    np.round(ground * 10).astype('<u2').tofile(f"data/lines/{l['id']}.u16")
    fq, fm = fine(ground, *(np.concatenate(v) for v in zip(*shots)), W, H); blob = pack(fq); open(f"data/lines/{l['id']}.fine", 'wb').write(blob); print('   fine file', len(blob), flush=True)
    # Aerial photo at 2 m per pixel
    zz, xx = np.mgrid[0:H:2, 0:W:2]; mx, my = utm_merc.transform(a[0] + left[0] * (xx - HALF) + u[0] * (zz - PRE), a[1] + left[1] * (xx - HALF) + u[1] * (zz - PRE)); E = 2 * math.pi * 6378137; px, py = (mx / E + .5) * 2 ** 16 * 256, (.5 - my / E) * 2 ** 16 * 256
    img = np.zeros((*zz.shape, 3), 'u1'); tx, ty = (px // 256).astype(int), (py // 256).astype(int); good = True
    for t in set(zip(tx.ravel(), ty.ravel())):
        im = tile(*t); s = (tx == t[0]) & (ty == t[1])
        if im is None: good = False; continue
        img[s] = im[(py[s] % 256).astype(int), (px[s] % 256).astype(int)]
    if good: Image.fromarray(img).save(f"data/lines/{l['id']}.jpg", quality=74)
    # No survey here: learn from the measured part how canopy looks in the photo, then plant to match. Flat ground (lakes) stays bare.
    est = 0; gap = ~np.pad(np.kron(seen, np.ones((20, 20), bool)), 20, 'edge')[20:20 + H + 1, 20:20 + W + 1]
    if good and cover < .995:
        P = img.astype('f4') / 255; soft = np.stack([gaussian_filter(P[..., i], 4) for i in range(3)], -1); F = np.concatenate([P, soft, soft ** 2, np.ones((*P.shape[:2], 1))], -1)
        can = gaussian_filter((chm > 3.5).astype('f4'), 3)[:H:2, :W:2]; g2 = gap[:H:2, :W:2]; F = F[:can.shape[0], :can.shape[1]]
        w = np.linalg.lstsq(F[~g2][::7], can[~g2][::7], rcond=None)[0]; guess = np.clip(F @ w, 0, 1); r2 = np.corrcoef(guess[~g2], can[~g2])[0, 1] ** 2
        gz, gx = np.gradient(ground, STEP); flat = np.hypot(gz, gx) < .05; rng = np.random.default_rng(7); add = []; dens = len(tr) / (~gap).sum() / max(can[~g2].mean(), .05); cell = 4
        for q in range(0, H - cell, cell):
            for c in range(0, W - cell, cell):
                y, x = q + rng.random() * cell, c + rng.random() * cell
                if gap[int(y), int(x)] and not flat[int(y / STEP), int(x / STEP)] and rng.random() < guess[min(int(y / 2), guess.shape[0] - 1), min(int(x / 2), guess.shape[1] - 1)] * dens * cell * cell:
                    add.append((y, x, tr[rng.integers(len(tr)), 2]))
        est = len(add); tr = np.vstack([tr, add]) if add else tr; print('  estimated', est, 'photo fit r2 %.2f' % r2, flush=True)
    tr = tr[np.argsort(tr[:, 0])]; open(f"data/lines/{l['id']}.trees", 'wb').write((tr[:, 1] * 10).astype('<u2').tobytes() + (tr[:, 0] * 10).astype('<u2').tobytes() + np.clip(tr[:, 2] * 4, 0, 255).astype('u1').tobytes())
    near = []
    for nm, lo, la in names:
        q = np.array(to_utm.transform(lo, la)) - a; x, z = q @ left, q @ u
        if abs(x) < HALF - 60 and -60 < z < L + 100: near.append([nm, round(x), round(z)])
    j0, i0 = PRE // STEP, HALF // STEP; ft = lambda j: ground[j, i0] * 3.2808
    out.append(dict(id=l['id'], **{k: l[k] for k in ('name', 'end', 'road', 'car', 'walk', 'note')}, length=round(L), azimuth=round(az, 1), step=STEP, half=HALF, pre=PRE, w=gw, h=gh, topFt=round(ft(j0)), dropFt=round(ft(j0) - ft(j0 + int(L // STEP))), trees=len(tr), cover=round(cover, 3), estimated=est, photo=good, names=near, fine=fm, built=want))
    print('  ', out[-1]['topFt'], 'ft drop', out[-1]['dropFt'], near, 'photo', good, '%.0fs' % (time.time() - t0), flush=True)
json.dump(out, open('data/lines.json', 'w'), indent=1)
