"""Runs in GitHub Actions. Saves the Stevens Pass region as a 5 m elevation grid (from the USGS 1/3 arc-second DEM, public domain)."""
import json, os
import numpy as np, rasterio
from pyproj import Transformer
T = Transformer.from_crs(4326, 32610, always_xy=True)
BOX = [-121.16, 47.705, -121.02, 47.82]   # west, south, east, north. Change it and the terrain is fetched again.
if not os.path.exists('data/stevens-5m.json') or json.load(open('data/stevens-5m.json')).get('box') != BOX:
    W, S, E, N = BOX; cell = 5
    x0, y0 = T.transform(W, S); x1, y1 = T.transform(E, N)
    x0, y0 = (int(v // 100 * 100) for v in (x0, y0)); w, h = int((x1 - x0) // cell), int((y1 - y0) // cell)
    # USGS 1/3 arc-second bulk file: a cloud-optimised GeoTIFF, far steadier than the live image server
    from rasterio.warp import reproject, Resampling
    from rasterio.transform import from_origin
    z = np.zeros((h, w), 'f4')
    with rasterio.open('/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n48w122/USGS_13_n48w122.tif') as d:
        win = d.window(W - .01, S - .01, E + .01, N + .01)
        reproject(d.read(1, window=win), z, src_transform=d.window_transform(win), src_crs=d.crs, dst_transform=from_origin(x0, y0 + h * cell, cell, cell), dst_crs='EPSG:32610', resampling=Resampling.cubic)
    print('dem', z.shape, z.min(), z.max()); assert z.shape == (h, w) and 500 < z.min() < z.max() < 2600
    np.round(z * 10).astype('<u2').tofile('data/stevens-5m.u16')
    json.dump(dict(box=BOX, epsg=32610, x0=x0, y1=y0 + h * cell, cell=cell, w=w, h=h, unit='decimetres, rows run north to south', source='USGS 3DEP, public domain'), open('data/stevens-5m.json', 'w'), indent=1)
