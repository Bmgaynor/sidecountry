"""Shared by the browser tests: a static server, headless Chrome with software 3D, and a phone or desktop page."""
import os, shutil, subprocess, sys, time
from contextlib import asynccontextmanager
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.environ.get('OUT', '/tmp'); PORT = int(os.environ.get('PORT', 8765)); URL = f'http://localhost:{PORT}/'
errs = []; os.makedirs(OUT, exist_ok=True)
def check(ok, what):
    print(('  ok   ' if ok else '  FAIL ') + what, flush=True)
    if not ok: errs.append(what)
    return ok
@asynccontextmanager
async def stage(sizes=('phone', 'desk')):
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '-d', ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    try:
        async with async_playwright() as pw:
            b = await pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            async def page(name):
                phone = name == 'phone'; c = await b.new_context(viewport={'width': 390 if phone else 1200, 'height': 844 if phone else 760}, has_touch=phone, is_mobile=phone); c.set_default_navigation_timeout(90000); await c.add_init_script('window.__check??=false;window.__fold??=false'); pg = await c.new_page()   # a slow machine can take a while to leave a page full of 3D
                pg.on('pageerror', lambda e: errs.append(f'{name}: {e}')); pg.on('response', lambda r: errs.append(f'{name}: {r.status} {r.url}') if r.status >= 400 and 'localhost' in r.url else None); return pg
            yield page; await b.close()
    except BaseException: print('\n'.join(['stopped early, after:', *errs]) if errs else 'stopped early, no page errors', flush=True); raise
    finally: srv.kill()
def finish(name):
    if errs: sys.exit(f'{name} FAILED\n' + '\n'.join(errs))
    print(name, 'ok')
# Skis like someone who reads the map: looks ahead for trees, stays off loaded snow, slows down in timber
BOT = """()=>{const s=__game.sim,p=s.p,t=s.t;let best=0,bs=1e9;for(let a=-1.1;a<=1.11;a+=.22){let c=Math.abs(a)*1.2+Math.abs(a-s.heading)*.8;for(let d=5;d<45;d+=4){const x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;for(const k of t.tile(Math.floor(x/48),Math.floor(z/48)))if(Math.hypot(k.x-x,k.z-z)<3.4)c+=60/d;c+=t.load(x,z)*5;if(Math.abs(x)>t.half-40)c+=3}if(c<bs){bs=c;best=a}}return {steer:Math.max(-1,Math.min(1,(s.heading-best+Math.sin(s.time*2.6)*.45)*2.5)),brake:s.speed>(t.cover&&t.cover(p.x,p.z+15)>.3?10:24)}}"""
# Rides the snowmobile uphill, looking ahead for trees
RIDER = """()=>{const s=__game.sim;if(!s.near)return {};const p=s.p,t=s.t;let best=0,bs=1e9;for(let a=-1;a<=1.01;a+=.2){let c=Math.abs(a)*1.5;const h=Math.PI+a;for(let d=4;d<36;d+=4){if(s.near(p.x+Math.sin(h)*d,p.z+Math.cos(h)*d,2.6))c+=40/d}if(c<bs){bs=c;best=a}}const e=Math.atan2(Math.sin(s.heading-Math.PI-best),Math.cos(s.heading-Math.PI-best));return {steer:Math.max(-1,Math.min(1,e*2.5))}}"""
# Runs the game clock without drawing, then draws one frame
SKI = """secs=>{const g=__game,f=g.r.gl.render;g.r.gl.render=()=>{};for(let i=0;i<secs*60&&g.state==='play';i++)g.tick(1/60,__bot());g.r.gl.render=f;g.tick(1/60,g.state==='play'?__bot():{});return [g.state,g.sim.over,Math.round(g.sim.time),Math.round(g.sim.score)]}"""
