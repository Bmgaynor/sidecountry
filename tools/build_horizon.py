"""Runs in GitHub Actions. The real skyline: ground height every 120 m for about 25 km around the pass (USGS 1/3 arc-second DEM, public domain).
js/horizon.js turns it into the ridges you see in the distance."""
import gzip, json
import numpy as np, rasterio
from pyproj import Transformer
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
CELL = 120; W, S, E, N = -121.45, 47.55, -120.75, 47.98
T = Transformer.from_crs(4326, 32610, always_xy=True); x0, y0 = T.transform(W, S); x1, y1 = T.transform(E, N); x0, y0 = int(x0 // 1000 * 1000), int(y0 // 1000 * 1000); w, h = int((x1 - x0) // CELL), int((y1 - y0) // CELL)
z = np.full((h, w), np.nan, 'f4')
for t in ('n48w122', 'n48w121'):
    with rasterio.open(f'/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/{t}/USGS_13_{t}.tif') as d:
        b = d.bounds; win = d.window(max(W - .02, b.left), max(S - .02, b.bottom), min(E + .02, b.right), min(N + .02, b.top)); src = d.read(1, window=win, out_shape=(int(win.height // 5), int(win.width // 5)), resampling=Resampling.average)
        tr = d.window_transform(win) * rasterio.Affine.scale(win.width / src.shape[1], win.height / src.shape[0]); o = np.full((h, w), np.nan, 'f4')
        # The highest ground in each cell, so summits keep their height
        reproject(src, o, src_transform=tr, src_crs=d.crs, src_nodata=d.nodata, dst_transform=from_origin(x0, y0 + h * CELL, CELL, CELL), dst_crs='EPSG:32610', dst_nodata=np.nan, resampling=Resampling.max); z = np.fmax(z, o)
print('horizon', z.shape, np.nanmin(z), np.nanmax(z), 'missing', np.isnan(z).sum()); z = np.where(np.isnan(z), np.nanmin(z), z); assert 100 < z.min() < 1500 < z.max() < 3300
q = np.round(z).astype('<u2'); d = np.diff(q, axis=1, prepend=np.zeros((h, 1), 'u2')).astype('u2'); d = np.diff(d, axis=0, prepend=np.zeros((1, w), 'u2')).astype('<u2'); b = d.tobytes(); b = gzip.compress(b[::2] + b[1::2], 9, mtime=0)
open('data/horizon.fine', 'wb').write(b); json.dump(dict(x0=x0, y1=y0 + h * CELL, step=CELL, w=w, h=h, base=0, unit=1), open('data/horizon.json', 'w')); print('bytes', len(b))
