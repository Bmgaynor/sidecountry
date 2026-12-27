"""Runs in GitHub Actions. What was measured around Stevens Pass, split into `am` (known before 7 AM that day) and `pm` (the rest of the day).
Wind: Stampede Pass airport weather station (SMP, 3,970 ft, 35 miles south) and the Quillayute weather balloon (UIL), both National Weather
Service, public domain, from the Iowa Environmental Mesonet archive. Snow and temperature: NRCS SNOTEL stations 791, 606 and 478.
No NWAC stations: their data is not ours to use. Hours here are Pacific Standard Time all year, like the SNOTEL record."""
import csv, io, json, math, os, time, urllib.parse
from datetime import date, datetime, timedelta
from fetch_util import get
PATH, KT = 'data/obs-stevens.json', 1.15078
SNOW = {'791': 'pass', '606': 'high', '478': 'east'}
def mean_wind(rows):
    """Speed-weighted direction, average speed, top gust. Direction is left out when it was calm or came from all over."""
    s = [r[1] for r in rows if r[1] is not None]
    if len(s) < 4: return None
    x = sum(r[1] * math.sin(math.radians(r[0])) for r in rows if r[0] is not None and r[1]); z = sum(r[1] * math.cos(math.radians(r[0])) for r in rows if r[0] is not None and r[1])
    tot = sum(r[1] for r in rows if r[0] is not None and r[1]); steady = tot > 0 and math.hypot(x, z) / tot > 0.5; top = max([r[2] for r in rows if r[2]] + s)
    return [round(math.degrees(math.atan2(x, z)) % 360) if steady and sum(s) / len(s) >= 2 else None, round(sum(s) / len(s) * KT), round(top * KT)]
def aloft(rows, want=1680):
    """The balloon's wind at 5,500 ft, between the two nearest levels."""
    rows = sorted(r for r in rows if None not in r); lo = [r for r in rows if r[0] <= want]; hi = [r for r in rows if r[0] > want]
    if not lo or not hi or hi[0][0] - lo[-1][0] > 1800: return None
    a, b = lo[-1], hi[0]; k = (want - a[0]) / (b[0] - a[0]); u = [(1 - k) * a[2] * f(math.radians(a[1])) + k * b[2] * f(math.radians(b[1])) for f in (math.sin, math.cos)]
    return [round(math.degrees(math.atan2(*u)) % 360), round(math.hypot(*u) * KT)]
num = lambda v: None if v in ('', 'M', 'None', None) else float(v)
table = lambda t: csv.DictReader(io.StringIO('\n'.join(l for l in t.splitlines() if l and not l.startswith('#'))))
def fetch(a, b):
    """Every day from a to b."""
    out, end = {}, b + timedelta(2); q = lambda d: f'year{{0}}={d.year}&month{{0}}={d.month}&day{{0}}={d.day}'
    wind = {}
    for r in table(get(f'https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=SMP&data=drct&data=sknt&data=gust&{q(a - timedelta(1)).format(1)}&{q(end).format(2)}&tz=Etc/UTC&format=onlycomma&latlon=no&missing=M&trace=T&report_type=3').decode()):
        t = datetime.strptime(r['valid'], '%Y-%m-%d %H:%M') - timedelta(hours=8); wind[t] = (num(r['drct']), num(r['sknt']), num(r['gust']))
    up = {}
    for r in table(get(f'https://mesonet.agron.iastate.edu/cgi-bin/request/raob.py?station=KUIL&sts={a}T00:00:00Z&ets={end}T00:00:00Z').decode()):
        up.setdefault(datetime.strptime(r['validUTC'][:13], '%Y-%m-%d %H') - timedelta(hours=8), []).append((num(r['height_m']), num(r['drct']), num(r['speed_kts'])))
    sno = lambda dur, els, ids: json.loads(get('https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?' + urllib.parse.urlencode(dict(stationTriplets=','.join(i + ':WA:SNTL' for i in ids), elements=els, duration=dur, periodRef='START', beginDate=str(a - timedelta(1)), endDate=str(b + timedelta(1))))))
    val = {}
    for dur, els, ids in (('DAILY', 'SNWD', SNOW), ('HOURLY', 'SNWD,WTEQ,TOBS', ['791', '606'])):
        for s in sno(dur, els, ids):
            for e in s['data']:
                for v in e['values']: val[dur[0], s['stationTriplet'][:3], e['stationElement']['elementCode'], v['date']] = v.get('value')
    d = a
    while d <= b:
        t0 = datetime(d.year, d.month, d.day); w = lambda h1, h2: mean_wind([v for t, v in wind.items() if t0 + timedelta(hours=h1) <= t < t0 + timedelta(hours=h2)])
        hr = lambda i, e, h: val.get(('H', i, e, f'{d} {h:02d}:00'))
        rise = lambda i: None if None in (x := [val.get(('D', i, 'SNWD', str(d + timedelta(n)))) for n in (0, -1)]) else max(0, x[0] - x[1])
        fell = [hr('791', 'WTEQ', h) for h in (0, 5)]
        am = dict(wind=w(-6, 5.5), air=aloft(up.get(t0 + timedelta(hours=4), [])), new={n: rise(i) for i, n in SNOW.items()}, temp=hr('791', 'TOBS', 5), high=hr('606', 'TOBS', 5), water=None if None in fell else round(max(0, fell[1] - fell[0]), 1))
        pm = dict(wind=w(7, 17), air=aloft(up.get(t0 + timedelta(hours=16), [])))
        am['new'] = {k: v for k, v in am['new'].items() if v is not None}; out[str(d)] = dict(am={k: v for k, v in am.items() if v not in (None, {})}, pm={k: v for k, v in pm.items() if v is not None}); d += timedelta(1)
    return out
if __name__ == '__main__':
    days = json.load(open(PATH))['days'] if os.path.exists(PATH) else {}; today = date.today()
    a = date.fromisoformat(max(days)) - timedelta(5) if days else date(today.year - 2, 10, 1)
    while a <= today:
        b = min(a + timedelta(30), today)
        if not {a.month, b.month} <= {7, 8, 9}: days.update(fetch(a, b)); print('observed', a, b, len(days), flush=True); time.sleep(1)
        a = b + timedelta(1)
    n = {k: sum(k in d['am'] for d in days.values()) for k in ('wind', 'air', 'new', 'temp', 'high', 'water')}; print('mornings with', n); assert len(days) > 200 and n['new'] > 200
    json.dump(dict(source='National Weather Service: Stampede Pass weather station and Quillayute weather balloon, archived by the Iowa Environmental Mesonet. USDA NRCS: SNOTEL stations 791, 606 and 478, provisional.', units='wind [from degrees or null, average mph, top gust mph]; air [from degrees, mph] at 5,500 ft; new inches in the 24 hours to midnight; temp and high degrees F at 5 AM; water inches from midnight to 5 AM', dated='am was measured before 7 AM that day; pm after', days=dict(sorted(days.items()))), open(PATH, 'w'), separators=(',', ':'))
