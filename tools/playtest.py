"""Plays the game in headless Chrome with a bot. Fails on any page error or if a run does not finish.
Screenshots go to $OUT (default /tmp)."""
import asyncio, os, shutil, subprocess, sys, time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=os.environ.get('OUT','/tmp'); errs=[]
from playwright.async_api import async_playwright
BOT="""(careful)=>{const s=__game.sim,p=s.p,t=s.t;let best=0,bs=1e9;for(let a=-1.1;a<=1.11;a+=.22){let c=Math.abs(a)*1.2+Math.abs(a-s.heading)*.8;for(let d=5;d<45;d+=4){const x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;for(const k of t.tile(Math.floor(x/48),Math.floor(z/48)))if(Math.hypot(k.x-x,k.z-z)<3.4)c+=60/d;if(careful)c+=t.load(x,z)*5;if(Math.abs(x)>230)c+=3}if(c<bs){bs=c;best=a}}
return {steer:Math.max(-1,Math.min(1,(s.heading-best+Math.sin(s.time*2.6)*.45)*2.5)),brake:s.speed>(t.cover&&t.cover(p.x,p.z+15)>.3?10:24)}}"""
async def main():
    srv=subprocess.Popen(['python3','-m','http.server','8765','-d',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    time.sleep(1)
    async with async_playwright() as pw:
        b=await pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for name,w,h,touch,seed in [('desk',1200,720,False,2),('phone',390,844,True,20261226)]:
            c=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch); pg=await c.new_page()
            pg.on('console',lambda m:print(name,m.type,m.text[:400]) if m.type in('error','warning') and 'GPU stall' not in m.text else None); pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto(f'http://localhost:8765/?seed={seed}'); await pg.wait_for_function('window.__game',timeout=60000)
            await pg.evaluate('window.__hold=true;__game.tick(.016)')
            async def shot(n): await pg.screenshot(path=f'{OUT}/{name}_{n}.png')
            await shot('title'); await pg.evaluate(f'window.__bot={BOT}; __game.drop()')
            # advance simulation without drawing, then draw a few frames
            adv="""(secs,careful,stop)=>{const g=__game,rf=g.r.gl.render;g.r.gl.render=()=>{};let hit=null;for(let i=0;i<secs*60;i++){if(g.state!=='play')break;g.tick(1/60,__bot(careful));if(stop&&g.sim.snow.length&&++window.__n>stop){hit='snow';break}}g.r.gl.render=rf;g.tick(1/60,__bot(careful));return [g.state,g.sim.time|0,g.sim.p.z|0,g.sim.speed|0,g.sim.score|0,hit]}"""
            await pg.evaluate('window.__n=0')
            print(name,await pg.evaluate(f'()=>({adv})(9,false,0)')); await shot('run1')
            print(name,await pg.evaluate(f'()=>{{__game.setLens(true);return ({adv})(8,false,0)}}')); await shot('lens')
            print(name,await pg.evaluate(f'()=>{{__game.setLens(false);window.__n=0;const k=__game.sim;k.release();return ({adv})(3,false,150)}}')); await shot('slide')
            print(name,await pg.evaluate(f'()=>({adv})(260,true,0)')); await pg.wait_for_timeout(1600); await shot('end')
            st=await pg.evaluate('__game.state')
            # A wind lip: approach, then mid-air
            await pg.evaluate("""()=>{const g=__game;document.getElementById('again').click();const s=g.sim,k=s.t.kickers[1],z=k.z-34;s.p={x:k.x,y:s.t.height(k.x,z),z};s.v={x:0,y:-5,z:14};g.r.first=true;g.r.stream(true);g.tick(1/60,{});}""")
            await pg.wait_for_timeout(200); await shot('lip')
            fly=await pg.evaluate("""()=>{const g=__game,f=g.r.gl.render;g.r.gl.render=()=>{};let i=0;while(g.sim.air<.5&&i++<300){if(g.sim.grounded)g.sim.heading=0;g.tick(1/60,{});if(g.sim.grounded)g.sim.air=0}g.r.gl.render=f;g.tick(1/60,{});return g.sim.clear}""")
            print(name,'lip clearance',round(fly,1)); await shot('air')
            if fly<0.8: errs.append(f'{name}: wind lip gave no air')
            if st!='over': errs.append(f'{name}: run did not finish, state {st}')
            # Mid-run map, then plan a line at the gate and ski it
            await pg.evaluate("window.__hold=false"); await pg.click('#bMap'); await pg.wait_for_selector('#mapBase[data-ready]'); await shot('mapstop')
            await pg.keyboard.press('Escape'); await pg.click('#quit'); await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]'); await pg.click('#mDraw')
            for x,z in [(-40,180),(30,420),(-20,700),(60,1000),(0,1400),(-60,1800),(0,2190)]:
                await pg.evaluate('([x,z])=>{const m=__game.map;document.getElementById("mapBox").scrollTop=z*m.k-150}',[x,z])
                q=await pg.evaluate('([x,z])=>{const m=__game.map,b=m.top.getBoundingClientRect();return [b.left+(x+270)*m.k,b.top+z*m.k]}',[x,z]); await pg.mouse.click(*q)
            n=await pg.evaluate('__game.map.pts.length'); print(name,'plan points',n)
            if n!=8: errs.append(f'{name}: drew {n} of 8 points')
            await pg.evaluate('document.getElementById("mapBox").scrollTop=0'); await shot('plan')
            await pg.evaluate('window.__hold=true'); await pg.click('#mapEnd'); await pg.evaluate(f'()=>({adv})(5,false,0)'); await shot('wands')
            if not await pg.evaluate('!!__game.sim.marks'): errs.append(f'{name}: plan was not carried into the run')
            await pg.goto('http://localhost:8765/log/'); await pg.wait_for_selector('article'); await shot('log')
            # Stevens Pass: brief, map and a full run on each real line
            await pg.goto('http://localhost:8765/?line=skyline&day=2025-12-26'); await pg.wait_for_function('window.__game',timeout=60000); await pg.evaluate('window.__hold=true;__game.tick(.016)')
            if not await pg.evaluate('__game.sim.t.real'): errs.append(f'{name}: Stevens Pass did not load')
            await shot('stevens'); await pg.select_option('#mine','4')
            if await pg.inner_text('#danger')!='High' or await pg.evaluate('__game.sim.t.danger.level')!=4: errs.append(f'{name}: entered rating was ignored')
            await shot('rated'); await pg.select_option('#mine','0');
            await pg.click('#nwsHead'); await shot('forecast')
            if 'Snow accumulation of 4 to 5 inches' not in await pg.inner_text('#nwsText'): errs.append(f'{name}: archived forecast missing')
            await pg.click('#nwsHead'); await pg.evaluate(f'window.__bot={BOT}')
            for line in ['skyline','yodelin','heather','licht-s','licht-ne']:
                await pg.evaluate('window.__hold=false'); await pg.goto(f'http://localhost:8765/?line={line}&day=2025-12-26'); await pg.wait_for_function('window.__game',timeout=60000)
                await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]'); await pg.click('#mPhoto'); await pg.wait_for_selector('#mapBase[data-ready]')
                await pg.evaluate("()=>{const m=__game.map;m.tap(40,m.t.length*.3)}"); await shot('photo_'+line); await pg.click('#mPhoto'); await pg.wait_for_selector('#mapBase[data-ready]'); await shot('map_'+line); await pg.evaluate('window.__hold=true')
                await pg.click('#mapEnd'); await pg.evaluate(f'window.__bot={BOT}'); print(name,line,await pg.evaluate(f'()=>({adv})(10,true,0)')); await shot('ski_'+line)
            await pg.evaluate(f'()=>({adv})(320,true,0)'); await pg.wait_for_timeout(1600); await shot('reveal')
            # The way up: suggested track, decisions, then the top; then turn around; then stay home
            for end in ['#goOn','#goBack']:
                await pg.evaluate('window.__hold=false'); await pg.goto('http://localhost:8765/?line=licht-ne&day=2026-02-15'); await pg.wait_for_function('window.__game',timeout=60000); await pg.evaluate('window.__fast=6')
                await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]'); await pg.click('#mUp'); await pg.click('#mAuto'); await shot('up'); await pg.click('#mapQuick'); asked=0
                for _ in range(400):
                    st=await pg.evaluate('__game.state')
                    if st!='map': break
                    if await pg.is_visible('#choice'):
                        if not asked: await shot('choice')
                        asked+=1; await pg.click(end)
                    await pg.wait_for_timeout(50)
                print(name,'climb',end,'asked',asked,'ended',st)
                if not asked or st=='map': errs.append(f'{name}: climb with {end} did not finish')
                await pg.wait_for_timeout(300); await shot('climb_'+end[1:])
            await pg.goto('http://localhost:8765/?line=skyline&day=2026-01-05'); await pg.wait_for_function('window.__game',timeout=60000); await pg.click('#home'); await shot('home')
            await pg.click('#again'); await pg.click('#log'); await shot('season')
            if await pg.locator('#logList li').count()<2: errs.append(f'{name}: season log is missing days')
            if await pg.evaluate('document.getElementById("reveal").hidden'): errs.append(f'{name}: no reveal after a Stevens day')
            await c.close()
        await b.close()
    srv.kill()
    if errs: sys.exit('FAILED\n'+'\n'.join(errs))
    print('playtest ok')
asyncio.run(main())
