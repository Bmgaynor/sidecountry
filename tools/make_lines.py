"""Cuts a rotated strip of the Stevens Pass elevation grid for each ski line. +z runs from top to bottom, +x is the skier's left.
Points are columns and rows in data/stevens-5m.u16. Do not add Tunnel Creek or in-bounds resort runs (see CLAUDE.md)."""
import json, os
import numpy as np
from scipy.ndimage import map_coordinates
m = json.load(open('data/stevens-5m.json')); dem = np.fromfile('data/stevens-5m.u16', '<u2').reshape(m['h'], m['w']) / 10
LINES = [
    dict(id='skyline', name='Skyline Ridge', a=(964, 724), b=(1050, 965), end='Highway', road=True, note='Mellow and close to the car. Steepest off the top.'),
    dict(id='yodelin', name='Yodelin trees', a=(1405, 612), b=(1235, 560), end='Highway', road=True, note='Short, treed and steeper than it looks from the ridge.'),
    dict(id='heather', name='Heather Ridge north bowl', a=(835, 735), b=(975, 400), end='Nason Creek', road=False, note='A steep headwall into a long basin. A climb to get home.'),
]
STEP, HALF, PRE, POST = 5, 560, 150, 460
os.makedirs('data/lines', exist_ok=True); out = []
for l in LINES:
    a, b = np.array(l.pop('a'), float), np.array(l.pop('b'), float); d = (b - a) * m['cell']; L = float(np.hypot(*d)); u = d / L
    az = float(np.degrees(np.arctan2(u[0], -u[1])) % 360)                 # columns run east, rows run south
    left = np.array([u[1], -u[0]])                                        # skier's left, on the map
    xs = np.arange(-HALF, HALF + 1, STEP); zs = np.arange(-PRE, L + POST, STEP); X, Z = np.meshgrid(xs, zs)
    c = a[0] + (X * left[0] + Z * u[0]) / m['cell']; r = a[1] + (X * left[1] + Z * u[1]) / m['cell']
    assert c.min() > 2 and r.min() > 2 and c.max() < m['w'] - 3 and r.max() < m['h'] - 3, l['id']
    h = map_coordinates(dem, [r, c], order=1); np.round(h * 10).astype('<u2').tofile(f"data/lines/{l['id']}.u16")
    i0, j0 = HALF // STEP, PRE // STEP; drop = (h[j0, i0] - h[j0 + int(L // STEP), i0]) * 3.2808
    out.append(dict(**l, length=round(L), azimuth=round(az, 1), step=STEP, half=HALF, pre=PRE, w=len(xs), h=len(zs), topFt=round(h[j0, i0] * 3.2808), dropFt=round(drop)))
    print(out[-1])
json.dump(out, open('data/lines.json', 'w'), indent=1)
