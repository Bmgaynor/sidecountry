"""Runs in GitHub Actions. Lists every public USGS lidar survey that touches the Stevens area, to see what could fill the gaps."""
import json, requests
W, S, E, N = -121.16, 47.705, -121.02, 47.82
g = requests.get('https://raw.githubusercontent.com/hobu/usgs-lidar/master/boundaries/resources.geojson', timeout=120).json(); print(len(g['features']), 'surveys')
def pts(c): return [c] if isinstance(c[0], (int, float)) else [p for q in c for p in pts(q)]
for f in g['features']:
    p = pts(f['geometry']['coordinates']); x, y = [q[0] for q in p], [q[1] for q in p]
    if min(x) < E and max(x) > W and min(y) < N and max(y) > S: print(f['properties'].get('name'), f['properties'].get('count'), [round(v, 2) for v in (min(x), min(y), max(x), max(y))])
