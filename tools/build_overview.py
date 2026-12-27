"""Runs in GitHub Actions. The map page: a relief map from Stevens to Snoqualmie, and a 3D model of each playable mountain.
Elevation, names and photos: USGS (public domain). Highways: US Census TIGER (public domain)."""
import io, json, math, os, zipfile
import numpy as np, rasterio, requests, shapefile
from PIL import Image
from pyproj import Transformer
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy.ndimage import gaussian_filter, label, map_coordinates
T, I, M = (Transformer.from_crs(a, b, always_xy=True) for a, b in ((4326, 32610), (32610, 4326), (32610, 3857)))
S = requests.Session(); S.mount('https://', requests.adapters.HTTPAdapter(max_retries=4))
def get(u, t=90): r = S.get(u, timeout=t); r.raise_for_status(); return r
os.makedirs('data/map', exist_ok=True); C = json.load(open('tools/areas.json')); W, S_, E, N = C['box']; cell = 40
xs, ys = zip(*[T.transform(lo, la) for lo in (W, E) for la in (S_, N)]); x0, x1, y0, y1 = max(xs[:2]), min(xs[2:]), max(ys[0], ys[2]), min(ys[1], ys[3]); w, h = int((x1 - x0) / cell), int((y1 - y0) / cell)
DEM = ['/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/%s/USGS_13_%s.tif' % (n, n) for n in ('n48w122', 'n48w121')]
def dem(x, y, w, h, cell, shrink):
    """Elevation on a UTM grid whose north-west corner is x, y."""
    out = np.full((h, w), np.nan, 'f4')
    lo, la = zip(*[I.transform(a, b) for a in (x, x + w * cell) for b in (y, y - h * cell)])
    for f in DEM:
        with rasterio.open(f) as d:
            b = d.bounds; l, r, s, n = max(min(lo) - .01, b.left), min(max(lo) + .01, b.right), max(min(la) - .01, b.bottom), min(max(la) + .01, b.top)
            if l >= r or s >= n: continue
            win = d.window(l, s, r, n).round_offsets().round_lengths(); sh = (int(win.height / shrink), int(win.width / shrink)); z = d.read(1, window=win, out_shape=sh, resampling=Resampling.average).astype('f4')
            tr = d.window_transform(win) * rasterio.Affine.scale(win.width / sh[1], win.height / sh[0]); z[z < -100] = np.nan; tmp = np.full_like(out, np.nan)
            reproject(z, tmp, src_transform=tr, src_crs=d.crs, src_nodata=np.nan, dst_nodata=np.nan, dst_transform=from_origin(x, y, cell, cell), dst_crs='EPSG:32610', resampling=Resampling.bilinear); out = np.where(np.isnan(out), tmp, out)
    if np.isnan(out).any(): print('filling', np.isnan(out).mean()); from scipy.ndimage import distance_transform_edt as e; out = out[tuple(e(np.isnan(out), return_distances=False, return_indices=True))]
    return out
z = dem(x0, y1, w, h, cell, 4); print('overview', z.shape, z.min(), z.max(), flush=True); assert 100 < z.min() < z.max() < 3000

# Relief: lit from the north-west, green valleys to white tops, lakes where the ground is dead flat
gy, gx = np.gradient(z, cell); k = 1.5; n = 1 / np.sqrt(1 + (k * gx) ** 2 + (k * gy) ** 2); lit = np.clip((-k * gx * -.5 + -k * gy * -.5 + .75) * n, 0, 1.2)
stops = np.array([200, 700, 1150, 1500, 1900, 2900]); cols = np.array([[150, 176, 158], [172, 194, 176], [203, 216, 210], [230, 237, 243], [246, 249, 254], [255, 255, 255]])
rgb = np.stack([np.interp(z, stops, cols[:, i]) for i in range(3)], -1) * (.42 + .62 * lit[..., None])
flat, m = label(np.hypot(gx, gy) < .0015); size = np.bincount(flat.ravel()); lake = np.isin(flat, np.flatnonzero(size > 90)) & (flat > 0); rgb[lake] = [92, 128, 176]
Image.fromarray(np.clip(rgb, 0, 255).astype('u1')).save('data/map/relief.jpg', quality=82); px = lambda lo, la: (lambda p: [round((p[0] - x0) / cell / w, 5), round((y1 - p[1]) / cell / h, 5)])(T.transform(lo, la))

names = {}
for lay in range(0, 12):
    try: q = get(f'https://carto.nationalmap.gov/arcgis/rest/services/geonames/MapServer/{lay}/query?geometry={W},{S_},{E},{N}&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=*&f=json&where=1%3D1').json()
    except Exception as e: print('names', lay, e); continue
    fs = q.get('features', []); print('names layer', lay, len(fs), fs[0]['attributes'] if fs else q.get('error'))
    for f in fs:
        g = f.get('geometry') or {}; p = (g.get('points') or [[g.get('x'), g.get('y')]])[0]; nm = f['attributes'].get('gaz_name')
        if nm and p[0]: names.setdefault(nm, []).append((p, f['attributes'].get('gaz_featureclass')))
def find(nm, near=None):
    c = names.get(nm, [])
    if near: c = sorted(c, key=lambda q: math.dist(q[0], near[::-1]))
    return c[0][0] if c else None
areas = []
for a in C['areas']:
    p = a['ll'][::-1] if 'll' in a else find(a['at'], a.get('near'))
    if not p: print('NO NAME', a['at'], [n for n in names if a['at'].split()[-1] in n][:12]); continue
    e, nn = T.transform(*p); r = 2500; g = dem(e - r, nn + r, 500, 500, 10, 1) if W < p[0] < E else None
    gy, gx = np.gradient(gaussian_filter(g, 1), 10); s = np.degrees(np.arctan(np.hypot(gx, gy)))
    areas.append(dict(id=a['id'], name=a['name'], at=a.get('at'), road=a['road'], mountain=a.get('mountain'), p=px(*p), highFt=int(round(float(g.max()) * 3.2808, -1)), lowFt=int(round(float(g.min()) * 3.2808, -1)), steep=round(float((s >= 30).mean()), 2))); print(areas[-1], flush=True)
places = [dict(name=n, p=px(*find(n))) for n in C['places'] if find(n)]; print('places', [p['name'] for p in places], 'missing', [n for n in C['places'] if not find(n)])

roads = []
try:
    y = 2024; zf = zipfile.ZipFile(io.BytesIO(get(f'https://www2.census.gov/geo/tiger/TIGER{y}/PRISECROADS/tl_{y}_53_prisecroads.zip').content)); b = f'tl_{y}_53_prisecroads'
    r = shapefile.Reader(**{e: io.BytesIO(zf.read(f'{b}.{e}')) for e in ('shp', 'shx', 'dbf')})
    for s in r.iterShapeRecords():
        nm = s.record['FULLNAME']; line = []
        for lo, la in s.shape.points:
            if not (W < lo < E and S_ < la < N): 
                if len(line) > 1: roads.append([nm, line])
                line = []; continue
            q = px(lo, la)
            if not line or math.dist(q, line[-1]) > .003 or [lo, la] == list(s.shape.points[-1]): line.append(q)
        if len(line) > 1: roads.append([nm, line])
except Exception as e: print('roads', e)
print('roads', len(roads), sorted({str(r[0]) for r in roads}))
json.dump(dict(w=w, h=h, box=C['box'], miles=round(w * cell / 1609.34, 1), areas=areas, places=places, roads=roads), open('data/map/overview.json', 'w'), separators=(',', ':'))

# Mountains: ground at 10 m from the region grid, dressed with the aerial photo
R = json.load(open('data/stevens-5m.json')); D = np.fromfile('data/stevens-5m.u16', '<u2').reshape(R['h'], R['w']) / 10; tiles = {}
def tile(x, y):
    if (x, y) not in tiles: tiles[x, y] = np.asarray(Image.open(io.BytesIO(get(f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/16/{y}/{x}', 40).content)).convert('RGB'))
    return tiles[x, y]
for m in json.load(open('tools/mountains.json')):
    e, nn = T.transform(*m['center'][::-1]); H = m['half']; g = np.arange(-H, H + 1, 10.); X, Y = np.meshgrid(e + g, nn - g)
    q = map_coordinates(D, [(R['y1'] - Y) / R['cell'] - .5, (X - R['x0']) / R['cell'] - .5], order=1, mode='nearest'); np.round(q * 10).astype('<u2').tofile(f"data/map/{m['id']}.u16")
    n = 1280; g = (np.arange(n) + .5) / n * 2 * H - H; X, Y = np.meshgrid(e + g, nn - g); mx, my = M.transform(X, Y); L = 2 * math.pi * 6378137; a, b = (mx / L + .5) * 65536 * 256, (.5 - my / L) * 65536 * 256
    img = np.zeros((n, n, 3), 'u1'); tx, ty = (a // 256).astype(int), (b // 256).astype(int)
    for t in set(zip(tx.ravel(), ty.ravel())): s = (tx == t[0]) & (ty == t[1]); img[s] = tile(*t)[(b[s] % 256).astype(int), (a[s] % 256).astype(int)]
    # Winter: dark timber stays, everything else turns to snow
    f = img.astype('f4') / 255; lum = f @ [.3, .59, .11]; soft = gaussian_filter(lum, 1.2); tree = np.clip((.40 - soft) / .16, 0, 1)[..., None]; snow = np.array([238, 243, 251]) * (.9 + .1 * np.clip(lum * 2, 0, 1))[..., None]; wood = np.array([44, 66, 66]) * (.7 + .9 * lum[..., None])
    Image.fromarray(np.clip(snow * (1 - tree) + wood * tree, 0, 255).astype('u1')).save(f"data/map/{m['id']}.jpg", quality=78); Image.fromarray(img).save(f"data/map/{m['id']}-photo.jpg", quality=70); print(m['id'], 'trees %.2f' % tree.mean(), flush=True)
