"""Runs in GitHub Actions. Saves public data for the Stevens Pass zone into data/.
Elevation: USGS 3DEP (public domain). Snow: NRCS SNOTEL station 791, Stevens Pass."""
import json, os, sys, urllib.request, urllib.parse
import numpy as np, rasterio
from pyproj import Transformer
from datetime import date
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'user-agent': 'sidecountry-game (github.com/Bmgaynor/sidecountry)'}), timeout=180) as r: return r.read()
os.makedirs('data', exist_ok=True)
if not os.path.exists('data/stevens-5m.u16') or 'terrain' in sys.argv:
    T = Transformer.from_crs(4326, 32610, always_xy=True)
    W, S, E, N = -121.16, 47.705, -121.02, 47.79; cell = 5
    x0, y0 = T.transform(W, S); x1, y1 = T.transform(E, N)
    x0, y0 = (int(v // 100 * 100) for v in (x0, y0)); w, h = int((x1 - x0) // cell), int((y1 - y0) // cell)
    q = dict(bbox=f'{x0},{y0},{x0 + w * cell},{y0 + h * cell}', bboxSR=32610, imageSR=32610, size=f'{w},{h}', format='tiff', pixelType='F32', interpolation='RSP_BilinearInterpolation', f='image')
    raw = get('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?' + urllib.parse.urlencode(q))
    open('/tmp/dem.tif', 'wb').write(raw)
    with rasterio.open('/tmp/dem.tif') as d: z = d.read(1)
    print('dem', z.shape, z.min(), z.max()); assert z.shape == (h, w) and 500 < z.min() < z.max() < 2600
    np.round(z * 10).astype('<u2').tofile('data/stevens-5m.u16')
    json.dump(dict(epsg=32610, x0=x0, y1=y0 + h * cell, cell=cell, w=w, h=h, unit='decimetres, rows run north to south', source='USGS 3DEP, public domain'), open('data/stevens-5m.json', 'w'), indent=1)
y = date.today().year; start = date(y - 2, 10, 1)
u = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?' + urllib.parse.urlencode(dict(stationTriplets='791:WA:SNTL', elements='SNWD,WTEQ,PREC,TAVG,TMAX,TMIN', duration='DAILY', beginDate=str(start), endDate=str(date.today())))
rows = {}
for s in json.loads(get(u))[0]['data']:
    c = s['stationElement']['elementCode']
    for v in s['values']: rows.setdefault(v['date'][:10], {})[c] = v.get('value')
print('snow days', len(rows)); assert len(rows) > 300
json.dump(dict(station='Stevens Pass SNOTEL 791', ft=3940, source='USDA NRCS. Provisional data, subject to revision.', units='inches and degrees F', days=dict(sorted(rows.items()))), open('data/snotel-791.json', 'w'), separators=(',', ':'))
