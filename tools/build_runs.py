"""Measures every line and draws it on its mountain. Uses only files already in data/, so it can run anywhere.
Angles are ours, measured on the lidar ground. Nothing here comes from a guidebook."""
import json, math
import numpy as np
from PIL import Image
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, label, map_coordinates, zoom
T = Transformer.from_crs(4326, 32610, always_xy=True); FT = 3.2808
def winter(m, ce, cn):
    """The mountain in snow: real trees where the lidar strips are, and trees learned from the photo everywhere else."""
    N = 1536; H = m['half']; px = 2 * H / N; P = np.asarray(Image.open(f"data/map/{m['id']}-photo.jpg").resize((N, N), 3)).astype('f4') / 255; n = int(2 * H / 10) + 1; g = np.fromfile(f"data/map/{m['id']}.u16", '<u2').reshape(n, n) / 10
    dot = np.zeros((N, N), 'f4'); known = np.zeros((N, N), bool); J, I = np.mgrid[0:N, 0:N]; E = ce - H + (I + .5) * px; Nn = cn + H - (J + .5) * px
    for l in L.values():
        a = np.array(T.transform(*l['built']['top'][::-1])); az = math.radians(l['azimuth']); u = np.array([math.sin(az), math.cos(az)]); left = np.array([-u[1], u[0]]); x = (E - a[0]) * left[0] + (Nn - a[1]) * left[1]; z = (E - a[0]) * u[0] + (Nn - a[1]) * u[1]
        inside = (abs(x) < l['half']) & (z > -l['pre']) & (z < l['length'] + 455) & ~known
        if not inside.any(): continue
        b = open(f"data/lines/{l['id']}.trees", 'rb').read(); k = l['trees']; tx, tz = (np.frombuffer(b, '<u2', k, o) / 10. for o in (0, 2 * k)); th = np.frombuffer(b, 'u1', k, 4 * k) / 4; e = a + left * (tx - l['half'])[:, None] + u * (tz - l['pre'])[:, None]
        c = ((e[:, 0] - ce + H) / px).astype(int); r = ((cn + H - e[:, 1]) / px).astype(int); ok = (c > 0) & (c < N - 1) & (r > 0) & (r < N - 1); c, r, t = c[ok], r[ok], np.clip(th[ok] / 22, .35, 1); ok = inside[r, c]; c, r, t = c[ok], r[ok], t[ok]
        np.maximum.at(dot, (r, c), t); np.maximum.at(dot, (r + 1, c), t * .6); np.maximum.at(dot, (r, c + 1), t * .6); known |= inside
    lum = P @ [.3, .59, .11]; sm = lambda s: np.stack([gaussian_filter(P[..., i], s) for i in range(3)], -1); a, b = sm(1.5), sm(5); hue = (b - b.mean(-1, keepdims=True)) / (b.mean(-1, keepdims=True) + .05); G = np.gradient(zoom(g, N / n, order=1)[:N, :N], px); steep = gaussian_filter(np.hypot(*G), 2)
    F = np.concatenate([a, a ** 2, b, b ** 2, hue, hue ** 2, steep[..., None], np.ones((N, N, 1))], -1); want = np.clip(gaussian_filter(dot, 3) * 2.2, 0, 1); w = np.linalg.lstsq(F[known][::9], want[known][::9], rcond=None)[0]; guess = np.clip(F @ w, 0, 1); print(m['id'], 'known %.2f' % known.mean(), 'fit r2 %.2f' % np.corrcoef(guess[known], want[known])[0, 1] ** 2)
    thick = np.where(known, want, guess); thick = np.clip(gaussian_filter(thick, 1.5), 0, 1)
    rnd = np.random.default_rng(3).random((N, N)); far = np.where(rnd < guess * .5, .75, 0); tree = np.clip(np.where(known, dot, gaussian_filter(far, .5) * 1.5) * .75 + thick ** 1.3 * .55, 0, 1)[..., None]; lab, q = label(steep < .03); size = np.bincount(lab.ravel()); lake = np.isin(lab, np.flatnonzero(size * px * px > 15000)) & (lab > 0); tree[lake] = 0
    snow = np.broadcast_to(np.array([240., 245, 252]), P.shape).copy(); snow[gaussian_filter(lake.astype('f4'), 1) > .5] = [196, 216, 240]; wood = np.array([34, 62, 64.])
    Image.fromarray((snow * (1 - tree * .92) + wood * tree * .92).astype('u1')).save(f"data/map/{m['id']}.jpg", quality=80)
L = {l['id']: l for l in json.load(open('data/lines.json'))}; out = dict(mountains=json.load(open('tools/mountains.json')), runs={})
for m in out['mountains']:
    m['lines'] = [i for i in m['lines'] if i in L]; ce, cn = T.transform(*m['center'][::-1])
    for i in m['lines']:
        l = L[i]; g = np.fromfile(f'data/lines/{i}.u16', '<u2').reshape(l['h'], l['w']) / 10; S = l['step']; g = gaussian_filter(g, 1)
        b = open(f'data/lines/{i}.trees', 'rb').read(); n = l['trees']; tx, tz = (np.frombuffer(b, '<u2', n, o) / 10 for o in (0, 2 * n)); th = np.frombuffer(b, 'u1', n, 4 * n) / 4
        cv = np.zeros_like(g); np.add.at(cv, (np.clip((tz / S).round().astype(int), 0, l['h'] - 1), np.clip((tx / S).round().astype(int), 0, l['w'] - 1)), np.pi * (1.2 + .09 * th) ** 2 / S ** 2); cv = np.clip(gaussian_filter(cv, 2), 0, 1)
        gz, gx = np.gradient(g, S); sl = np.degrees(np.arctan(np.hypot(gx, gz)))
        # The way a skier would go: down, through the open snow, around cliffs, not far from the middle of the strip
        j0, rows, c0, half = l['pre'] // S, int(l['length'] // S) + 1, l['half'] // S, 50; cols = np.arange(c0 - half, c0 + half + 1)
        cost = 1 + 2.5 * cv[j0:j0 + rows, cols] + 3 * np.clip((sl[j0:j0 + rows, cols] - 42) / 8, 0, 2) + (np.abs(cols - c0) / half) ** 4
        D = np.full((rows, len(cols)), 1e9); P = np.zeros((rows, len(cols)), int); D[0, half] = 0; h = g[j0:j0 + rows, cols]
        for r in range(1, rows):
            for d in (-2, -1, 0, 1, 2):
                src = np.arange(len(cols)) - d; ok = (src >= 0) & (src < len(cols)); a = np.full(len(cols), 1e9); a[ok] = D[r - 1, src[ok]] + cost[r, ok] * math.hypot(1, d) + 2 * np.clip(h[r, ok] - h[r - 1, src[ok]], 0, None) + .12 * abs(d)
                b_ = a < D[r]; D[r, b_] = a[b_]; P[r, b_] = src[b_]
        c = [int(np.argmin(D[-1] + .02 * np.abs(cols - c0)))]
        for r in range(rows - 1, 0, -1): c.append(P[r, c[-1]])
        c = gaussian_filter(np.array(c[::-1], float), 4, mode='nearest'); c += (half - c[0]) * np.exp(-np.arange(rows) / 8); x = (cols[0] + c) * S - l['half']; z = np.arange(rows) * S
        at = lambda A: map_coordinates(A, [j0 + z / S, (x + l['half']) / S], order=1); y = at(g); ds = np.hypot(np.gradient(x), np.gradient(z)); s = np.cumsum(ds)
        # Slope under the skis averaged over 30 m of travel; the steepest such stretch is the run's angle
        k = np.ones(6) / 6; p = at(sl); steep = np.convolve(p, k, 'valid'); asp = (l['azimuth'] + np.degrees(np.arctan2(at(gx), -at(gz)))) % 360; w = ds * (p > 15); octo = np.bincount(np.round(asp / 45).astype(int) % 8, w, 8); octo = octo / max(octo.sum(), 1)
        # What surrounds it: open ground at slide angle within 150 m, uphill included
        X = np.arange(l['w']) * S - l['half']; Z = (np.arange(l['h']) - l['pre'] // S) * S; near = np.zeros_like(g, bool)
        for a, b_ in zip(x[::4], z[::4]): near |= ((X[None] - a) ** 2 + (Z[:, None] - b_) ** 2) < 150 ** 2
        start = near & (sl >= 30) & (sl <= 50) & (cv < .45)
        az = math.radians(l['azimuth']); u = np.array([math.sin(az), math.cos(az)]); left = np.array([-u[1], u[0]]); a = np.array(T.transform(*l['built']['top'][::-1])); q = (a - [ce, cn])[None] + left[None] * x[:, None] + u[None] * z[:, None]
        r = dict(max=round(float(steep.max())), avg=round(math.degrees(math.atan((y[0] - y[-1]) / s[-1]))), over30=round(float(ds[p >= 30].sum() / ds.sum()), 2), over35=round(float(ds[p >= 35].sum() / ds.sum()), 2), open=round(float(1 - at(cv).mean()), 2), around=round(float(start.sum() / near.sum()), 2), cliff=round(float((near & (sl > 50)).sum() / near.sum()), 3), dropFt=round(float(y[0] - y[-1]) * FT), topFt=round(float(y[0]) * FT), lengthFt=round(float(s[-1]) * FT / 10) * 10,
                 faces=[round(float(v), 2) for v in octo], path=[[round(float(e)), round(float(n_))] for e, n_ in q[::4]])
        # Rating: the game's own rule, in the spirit of simple / challenging / complex terrain
        r['rating'] = 'complex' if r['max'] >= 45 or r['max'] >= 40 and r['around'] >= .4 or r['over35'] >= .3 or r['cliff'] >= .03 and r['around'] >= .3 else 'simple' if r['max'] < 32 and r['around'] < .2 else 'challenging'
        out['runs'][i] = r; print(i, {k: v for k, v in r.items() if k != 'path'})
for m in out['mountains']: winter(m, *T.transform(*m['center'][::-1]))
json.dump(out, open('data/map/runs.json', 'w'), separators=(',', ':'))
