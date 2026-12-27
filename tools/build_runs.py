"""Measures every line and draws it on its mountain. Uses only files already in data/, so it can run anywhere.
Angles are ours, measured on the lidar ground. Nothing here comes from a guidebook."""
import json, math
import numpy as np
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, map_coordinates
T = Transformer.from_crs(4326, 32610, always_xy=True); FT = 3.2808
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
        r['rating'] = 'complex' if r['max'] >= 40 and r['around'] >= .4 or r['over35'] >= .3 or r['cliff'] >= .03 and r['around'] >= .3 else 'simple' if r['max'] < 32 and r['around'] < .2 else 'challenging'
        out['runs'][i] = r; print(i, {k: v for k, v in r.items() if k != 'path'})
json.dump(out, open('data/map/runs.json', 'w'), separators=(',', ':'))
