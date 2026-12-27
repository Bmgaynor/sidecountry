"""Runs in GitHub Actions. Saves public data for the Stevens Pass zone into data/.
Elevation: USGS 3DEP (public domain). Snow: NRCS SNOTEL station 791, Stevens Pass.
Forecasts: National Weather Service Seattle zone forecast (public domain), from the Iowa Environmental Mesonet archive."""
import json, os, sys, time, urllib.request, urllib.parse
import numpy as np, rasterio
from pyproj import Transformer
from datetime import date
def get(url, tries=6):
    for i in range(tries):
        try: return once(url)
        except Exception as e:
            print('retry', i, e, flush=True)
            if i == tries - 1: raise
            time.sleep(8 * (i + 1))
def once(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'user-agent': 'sidecountry-game (github.com/Bmgaynor/sidecountry)'}), timeout=180) as r: return r.read()
os.makedirs('data', exist_ok=True)
BOX = [-121.16, 47.705, -121.02, 47.82]   # west, south, east, north. Change it and the terrain is fetched again.
if not os.path.exists('data/stevens-5m.json') or json.load(open('data/stevens-5m.json')).get('box') != BOX:
    T = Transformer.from_crs(4326, 32610, always_xy=True)
    W, S, E, N = BOX; cell = 5
    x0, y0 = T.transform(W, S); x1, y1 = T.transform(E, N)
    x0, y0 = (int(v // 100 * 100) for v in (x0, y0)); w, h = int((x1 - x0) // cell), int((y1 - y0) // cell)
    z = np.zeros((h, w), 'f4'); n = 400
    for r in range(0, h, n):
        for c in range(0, w, n):
            hh, ww = min(n, h - r), min(n, w - c); top = y0 + (h - r) * cell; left = x0 + c * cell
            q = dict(bbox=f'{left},{top - hh * cell},{left + ww * cell},{top}', bboxSR=32610, imageSR=32610, size=f'{ww},{hh}', format='tiff', pixelType='F32', interpolation='RSP_BilinearInterpolation', f='image')
            open('/tmp/dem.tif', 'wb').write(get('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?' + urllib.parse.urlencode(q)))
            with rasterio.open('/tmp/dem.tif') as d: z[r:r + hh, c:c + ww] = d.read(1)
            print('tile', r, c, flush=True)
    print('dem', z.shape, z.min(), z.max()); assert z.shape == (h, w) and 500 < z.min() < z.max() < 2600
    np.round(z * 10).astype('<u2').tofile('data/stevens-5m.u16')
    json.dump(dict(box=BOX, epsg=32610, x0=x0, y1=y0 + h * cell, cell=cell, w=w, h=h, unit='decimetres, rows run north to south', source='USGS 3DEP, public domain'), open('data/stevens-5m.json', 'w'), indent=1)
y = date.today().year; start = date(y - 2, 10, 1)
# periodRef START: a value dated D is the reading at midnight as D begins. The default (END) would leak the day into its own morning brief.
u = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?' + urllib.parse.urlencode(dict(stationTriplets='791:WA:SNTL', elements='SNWD,WTEQ,PREC,TAVG,TMAX,TMIN', duration='DAILY', periodRef='START', beginDate=str(start), endDate=str(date.today())))
rows = {}
for s in json.loads(get(u))[0]['data']:
    c = s['stationElement']['elementCode']
    for v in s['values']: rows.setdefault(v['date'][:10], {})[c] = v.get('value')
print('snow days', len(rows)); assert len(rows) > 300
json.dump(dict(station='Stevens Pass SNOTEL 791', ft=3940, source='USDA NRCS. Provisional data, subject to revision.', units='inches and degrees F', dated='SNWD, WTEQ and PREC are readings at 00:00 as that date begins; temperatures cover that date', days=dict(sorted(rows.items()))), open('data/snotel-791.json', 'w'), separators=(',', ':'))

import re
from datetime import datetime, timedelta
out, path = {}, 'data/nws-stevens.json'
if os.path.exists(path): out = json.load(open(path))['days']
day = max(start, date.fromisoformat(max(out)) - timedelta(3)) if out else start
blocks = {}
while day <= date.today():
    end = min(day + timedelta(14), date.today() + timedelta(1))
    if not (day.month in (6, 7, 8, 9) and end.month in (6, 7, 8, 9)):
        t = get(f'https://mesonet.agron.iastate.edu/cgi-bin/afos/retrieve.py?pil=ZFPSEW&sdate={day}T00:00Z&edate={end}T08:00Z&limit=9999&fmt=text').decode('utf8', 'replace').replace('\r', '')
        for b in t.split('$$'):
            if not re.search(r'^Stevens Pass\s+-?\d', b, re.M) and 'Including the city of Stevens Pass' not in b: continue
            h = re.search(r'^(\d{1,2})(\d\d) (AM|PM) P[SD]T \w{3} (\w{3} \d{1,2} \d{4})', b, re.M)
            if not h: continue
            at = datetime.strptime(f'{h[1]}:{h[2]} {h[3]} {h[4]}', '%I:%M %p %b %d %Y'); body = b[h.end():].split('&&')[0]
            head = re.search(r'^\.\.\.(.+?)\.\.\.\s*$', body, re.M | re.S); per = re.findall(r'^\.([A-Z][A-Z \']+)\.\.\.(.*?)(?=^\.[A-Z]|\Z)', body, re.M | re.S)
            if per: blocks[at] = dict(issued=at.strftime('%Y-%m-%dT%H:%M'), headline=' '.join(head[1].split()) if head and head.start() < 40 else '', periods=[[n.strip(), ' '.join(x.split())] for n, x in per[:3]])
        print('forecasts', day, len(blocks), flush=True); time.sleep(1)
    day = end
# The one a skier would read at 7 AM: the latest issued that morning
for at in sorted(blocks):
    if at.hour < 7: out[str(at.date())] = blocks[at]
print('forecast mornings', len(out)); assert len(out) > 200
json.dump(dict(source='National Weather Service Seattle, zone forecast for Stevens Pass. Archived by the Iowa Environmental Mesonet.', days=dict(sorted(out.items()))), open(path, 'w'), separators=(',', ':'))
