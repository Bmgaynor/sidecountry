"""The run-through: one whole day on every run, the way a player does it. Map, plan, climb, ski, verdict, log.
Usage: python3 tools/runthrough.py [run id ...]. Set SHOTS=1 to refresh the pictures on the how-to page."""
import asyncio, io, json, math, os, sys
from PIL import Image
from stage import BOT, OUT, ROOT, SKI, URL, check, finish, stage
RUNS = [r for r in sys.argv[1:] if r != 'live'] or [l['id'] for l in json.load(open(f'{ROOT}/data/lines.json'))]; HOME = {r: m['id'] for m in json.load(open(f'{ROOT}/data/map/runs.json'))['mountains'] for r in m['lines']}; DAY = '2025-12-26'
QUIET = SKI.replace('__bot()', '{}')   # the same clock with nobody at the controls
async def snap(pg, n):
    b = await pg.screenshot(); open(f'{OUT}/run_{n}.png', 'wb').write(b)
    if os.environ.get('SHOTS'): Image.open(io.BytesIO(b)).convert('RGB').save(f'{ROOT}/how-to/img/{n}.jpg', quality=80)
async def main():
    async with stage() as page:
        pg = await page('phone')
        for i, run in enumerate(RUNS):
            star = run == 'skyline' or len(RUNS) == 1; print(run)
            await pg.goto('about:blank'); await pg.goto(f'{URL}map/index.html?day={DAY}#{HOME[run]}/{run}'); await pg.evaluate("localStorage['sidecountry.guide']='no'"); await pg.wait_for_selector('#stage[data-ready]')
            check(await pg.locator('#run .btn.main').count() == 1, 'the map offers this run')
            if run == 'licht-s' or star: await pg.wait_for_timeout(700); await pg.evaluate("document.getElementById('mName').scrollIntoView()"); await snap(pg, 'pick')
            await pg.click('#run .btn.main'); await pg.wait_for_function('window.__game')
            check(await pg.evaluate('[__game.sim.t.meta.id,__game.sim.t.dayInfo.day].join()') == f'{run},{DAY}', 'run and day carry over to the game')
            if star: await snap(pg, 'brief')
            await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]'); await pg.click('#mUp'); await pg.click('#mAuto')
            check(await pg.evaluate('__game.map.upDone'), 'the suggested track reaches the top')
            if star: await pg.evaluate("document.getElementById('mapBox').scrollTop=0"); await snap(pg, 'plan')
            await pg.evaluate('window.__fast=8'); await pg.click('#mapQuick'); asked = 0
            for _ in range(600):
                if await pg.evaluate('__game.state') != 'map': break
                if await pg.is_visible('#choice'):
                    if star and not asked: await pg.screenshot(path=f'{OUT}/run_choice.png')
                    asked += 1; await pg.click('#goOn')
                await pg.wait_for_timeout(40)
            st = await pg.evaluate('__game.state')
            if st == 'over': check(await pg.inner_text('#endTitle') == 'Caught on the way up' and await pg.inner_html('#callLump') == '', f'caught on the climb after {asked} choices, told soberly')
            else:
                check(st == 'play', f'climbed to the top after {asked} choices'); await pg.evaluate(f'window.__hold=true;window.__bot={BOT}')
                await pg.evaluate(SKI, 9)
                if star: await pg.evaluate('__game.setLens(true);for(let i=0;i<30;i++)__game.tick(1/60,__bot())'); await snap(pg, 'ski'); await pg.evaluate('__game.setLens(false)')
                if star:   # park in the first safe spot and bank the score
                    ok = await pg.evaluate("()=>{const g=__game,s=g.sim,q=s.spots.find(q=>!q.done&&q.z>s.p.z)||s.spots.find(q=>!q.done);if(!q)return false;s.p={x:q.x,y:s.t.height(q.x,q.z-60),z:q.z-60};s.v={x:0,y:0,z:4};s.heading=0;s.grounded=true;for(let i=0;i<20;i++)g.tick(1/60,{});return true}"); check(ok and await pg.is_visible('#safe') and 'Safe spot' in await pg.inner_text('#safe'), 'a safe spot is called out ahead'); await snap(pg, 'safe')
                    got = await pg.evaluate("()=>{const g=__game,s=g.sim,q=s.spots.find(q=>!q.done&&q.z>s.p.z);s.p={x:q.x,y:s.t.height(q.x,q.z-4),z:q.z-4};s.v={x:0,y:0,z:1};for(let i=0;i<60;i++)g.tick(1/60,{brake:true});return q.done&&s.bank>0}"); check(got and 'banked' in await pg.inner_text('#toast'), 'stopping there banks the score'); await pg.screenshot(path=f'{OUT}/run_banked.png')
                    await pg.evaluate("()=>{const g=__game,f=g.r.gl.render;g.r.gl.render=()=>{};for(let i=0;i<1500&&!g.pal.canAsk;i++)g.tick(1/60,{brake:true});g.r.gl.render=f;for(let i=0;i<150;i++)g.pal.step(1/60);g.tick(1/60,{brake:true})}"); check(await pg.is_visible('#bWait'), 'Robin pulls up beside you'); await pg.screenshot(path=f'{OUT}/run_robin.png'); await pg.click('#bWait'); check(await pg.evaluate('__game.pal.waiting') and not await pg.is_visible('#bWait') and 'watch' in await pg.inner_text('#toast'), 'and waits when asked')
                r = await pg.evaluate(SKI, 420); check(r[1] in ('road', 'buried'), f'the run ends ({r[1]}, {r[2]} s, {r[3]} points)'); await pg.wait_for_timeout(1500)
            check(await pg.evaluate('__game.state') == 'over' and await pg.is_visible('#reveal') and len(await pg.inner_text('#callText')) > 20, 'the day is revealed and the call is judged')
            said = await pg.is_visible('#callBelow'); check(not said or r[1] == 'road' and 'below' in await pg.inner_text('#callBelow'), 'what was below you: ' + (await pg.inner_text('#callBelow') if said else 'nothing to say'))
            if star: await pg.evaluate("document.getElementById('over').scrollTop=0"); await snap(pg, 'reveal')
            await pg.click('#trip'); await pg.wait_for_function("document.getElementById('tripSay').textContent.startsWith('Made on')", timeout=60000); check(await pg.evaluate("(i=>i.naturalWidth===1080&&i.naturalHeight>900)(document.getElementById('tripPic'))"), 'the day makes a trip report')
            async with pg.expect_download() as d: await pg.click('#tripSave')
            await (await d.value).save_as(f'{OUT}/trip_{run}.png'); await pg.click('#tripBack')
            if st == 'over':   # the climb ended the day, so ski this run once anyway
                await pg.evaluate(f'window.__hold=true;window.__bot={BOT};__game.drop()'); r = await pg.evaluate(SKI, 420); check(r[1] in ('road', 'buried'), f'without the climb the run ends ({r[1]}, {r[2]} s, {r[3]} points)'); await pg.wait_for_timeout(1500)
            check(await pg.evaluate("JSON.parse(localStorage['sidecountry.log']).length") == i + 1, 'the season log has it'); await pg.evaluate('window.__hold=false')
        # Your own GPX track: opened, moved to the run it belongs on, turned into a plan, taken away again
        print('gpx'); L = {l['id']: l for l in json.load(open(f'{ROOT}/data/lines.json'))}; t, b = (L['yodelin']['built'][k] for k in ('top', 'bottom'))
        def gpx(name, pts): f = f'{OUT}/{name}.gpx'; open(f, 'w').write('<gpx><trk><name>Dawn lap</name><trkseg>' + ''.join(f'<trkpt lat="{y:.6f}" lon="{x:.6f}"></trkpt>' for y, x in pts) + '</trkseg></trk></gpx>'); return f
        way = [(t[0] + (b[0] - t[0]) * f + .0006 * math.sin(f * 9), t[1] + (b[1] - t[1]) * f) for f in [i / 60 for i in range(61)]]
        await pg.goto('about:blank'); await pg.goto(f'{URL}index.html?line=skyline&day={DAY}'); await pg.wait_for_function('window.__game'); await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]')
        async with pg.expect_file_chooser() as fc: await pg.click('#mGpx')
        await (await fc.value).set_files(gpx('far', [(46.85, -121.76), (46.86, -121.75)])); await pg.wait_for_function("document.getElementById('spot').textContent.includes('does not cross')"); check(not await pg.is_visible('#trk'), 'a track from somewhere else is turned down, with a reason')
        await pg.set_input_files('#gpxFile', gpx('lap', way[::-1] + way)); await pg.wait_for_function("__game.sim.t.meta.id==='yodelin'&&__game.state==='map'"); await pg.wait_for_selector('#mapBase[data-ready]')
        check('Your track is on Yodelin' in await pg.inner_text('#spot') and 'Dawn lap' in await pg.inner_text('#trkText'), 'a GPX track opens the run it crosses'); await pg.evaluate("document.getElementById('mapBox').scrollTop=0"); await snap(pg, 'gpx')
        await pg.click('#trkUse'); check(await pg.evaluate('__game.map.pts.length>2&&__game.map.pts.at(-1).z>800') and await pg.is_visible('#lineBox'), 'and becomes the planned line'); await pg.screenshot(path=f'{OUT}/run_gpxplan.png')
        await pg.reload(); await pg.wait_for_function('window.__game'); await pg.click('#plan'); check(await pg.is_visible('#trk'), 'the track is still there after a reload'); await pg.click('#trkDrop'); check(not await pg.is_visible('#trk') and not await pg.evaluate("localStorage['sidecountry.gpx']"), 'and gone when removed')
        # Saved lines: listed, watched, raced, sent to a friend, backed up
        print('saved lines'); n = await pg.evaluate('__game.runs().length'); check(n == len(RUNS), f'{n} runs saved'); await pg.goto('about:blank'); await pg.goto(URL + 'index.html'); await pg.wait_for_function('window.__game')
        await pg.click('#log'); check(await pg.locator('#runList li').count() == n, 'saved lines survive a reload'); await pg.fill('#who', 'Tester'); await pg.locator('#who').blur(); await pg.evaluate("document.getElementById('season').scrollTop=0"); await snap(pg, 'lines')
        link = await pg.evaluate('__game.runLink(__game.runs()[0])'); check(len(link) < 5000, f'the link is {len(link)} characters')
        async with pg.expect_download() as d: await pg.click('#backup')
        keep = f'{OUT}/backup.json'; await (await d.value).save_as(keep); await pg.locator('#runList li').first.get_by_text('Watch', exact=True).click(); await pg.wait_for_function('__game.sim.replay'); await pg.evaluate('window.__hold=true'); await pg.evaluate(QUIET, 10); check(await pg.evaluate('__game.sim.replay&&__game.sim.p.z>40') and await pg.is_visible('#watchBar'), 'a saved line plays back'); await snap(pg, 'watch')
        at = await pg.evaluate('__game.sim.time'); await pg.click('#watchCam'); await pg.evaluate(QUIET, 4); check(await pg.evaluate('__game.sim.time') > at + 14 and await pg.evaluate('__game.r.line.visible&&__game.r.line.geometry.drawRange.count>30') and await pg.inner_text('#watchCam') == 'Follow' and await pg.is_visible('#watchZoom'), 'from above, the line is drawn down the mountain'); await pg.screenshot(path=f'{OUT}/run_flyover.png')
        d0 = await pg.evaluate('Math.hypot(__game.r.cam.position.x-__game.sim.p.x,__game.r.cam.position.y-__game.sim.p.y,__game.r.cam.position.z-__game.sim.p.z)'); await pg.click('#watchOut'); await pg.click('#watchOut'); await pg.evaluate(QUIET, 1); d1 = await pg.evaluate('Math.hypot(__game.r.cam.position.x-__game.sim.p.x,__game.r.cam.position.y-__game.sim.p.y,__game.r.cam.position.z-__game.sim.p.z)'); check(await pg.evaluate('__game.r.flyZoom>1.5') and d1 > d0 * 1.4, 'zooming out from above pulls the camera back'); await pg.screenshot(path=f'{OUT}/run_flyover_out.png'); await pg.click('#watchIn'); await pg.evaluate(QUIET, 1); check(await pg.evaluate('__game.r.flyZoom<1.6'), 'and zooming back in brings it closer')
        await pg.click('#watchCam'); await pg.evaluate(QUIET, 1); check(not await pg.evaluate('__game.r.line.visible') and not await pg.is_visible('#watchZoom'), 'and back to following')
        fr = await page('desk'); await fr.goto(link); await fr.wait_for_function('window.__game'); check(await fr.evaluate('__game.state') == 'guest' and 'Tester sent you' in await fr.inner_text('#guestTitle'), 'a friend opens the link and sees who sent it'); check('#watch' not in fr.url, 'the address is tidied up')
        await fr.click('#guestWatch'); await fr.wait_for_function('__game.sim.replay'); await fr.evaluate(QUIET, 420); check(await fr.evaluate('__game.state') == 'guest' and 'was Tester' in await fr.inner_text('#guestTitle') or 'burial' in await fr.inner_text('#guestTitle'), 'the replay runs to the end')
        await fr.click('#guestRace'); await fr.wait_for_function('__game.ghost'); await fr.evaluate('window.__hold=true'); await fr.evaluate(f'window.__bot={BOT}'); await fr.evaluate(SKI, 10); check(await fr.evaluate('!!__game.ghost&&__game.ghost.p.z>20') and 'Tester' in await fr.inner_text('#gap'), 'racing shows their ghost and the gap'); await fr.screenshot(path=f'{OUT}/run_race.png')
        r = await fr.evaluate(SKI, 420); await fr.wait_for_timeout(1500); check(r[0] == 'over' or await fr.evaluate('__game.state') == 'over', 'the race finishes'); check(await fr.evaluate('__game.runs().length') == 1, 'and is saved on their side')
        await fr.goto('about:blank'); await fr.goto(link[:link.index('#watch=') + 80] + 'zz!'); await fr.wait_for_function('window.__game'); check(await fr.evaluate('__game.state') == 'title', 'a broken link is refused politely')
        await fr.evaluate('localStorage.clear()'); await fr.reload(); await fr.wait_for_function('window.__game'); await fr.click('#log'); await fr.set_input_files('#file', keep); await fr.wait_for_function("document.getElementById('runSum').textContent!=='Ski a run and it is saved here, ready to watch, race or share.'", timeout=15000); check(await fr.locator('#runList li').count() == n, 'a backup brings every line back')
        # A live race: a phone and a computer, really connected, from the invite to a rematch
        print('live race'); a = await page('phone'); b = await page('desk'); text = lambda p, s: p.inner_text(s)
        for p in (a, b): await p.add_init_script("try{localStorage['sidecountry.guide']='no';const say=[];window.__said=say;new MutationObserver(()=>say.push(document.getElementById('toast')?.textContent)).observe(document,{childList:true,subtree:true})}catch{}")
        await a.goto(f'{URL}index.html?line=skyline&day={DAY}'); await a.wait_for_function('window.__game'); await a.click('#liveGo'); await a.fill('#lvName', 'Ana'); await a.locator('#lvModes button').nth(1).click(); await a.screenshot(path=f'{OUT}/run_live1.png')
        await a.click('#lvActs >> text=Over the internet'); check('Cloudflare' in await text(a, '#lvText') and 'address' in await text(a, '#lvText'), 'going over the internet says who sees what first'); await a.click('#lvActs >> text=Back'); await a.click('#lvActs >> text=Same wifi'); await a.wait_for_selector('#lvQr svg'); url = await a.evaluate('__game.net.url'); check(len(url) < 330 and '#join=' in url, f'the invite is {len(url)} characters'); await snap(a, 'live')
        await a.fill('#lvBack', url); await a.click('#lvTake'); check("isn't the reply" in await text(a, '#lvSay'), 'pasting the wrong link says so')
        await b.goto(url[:-3] + 'zzz'); await b.wait_for_function('window.__game'); check('broken' in await text(b, '#lvHead'), 'a cut-off invite is refused politely'); await b.goto('about:blank')
        await b.goto(url); await b.wait_for_function('window.__game'); check('Ana wants to race you' in await text(b, '#lvHead') and 'Skyline' in await text(b, '#lvText') and '#join' not in b.url, 'the friend sees who, where and how to win'); await b.fill('#lvName', 'Ben'); await b.click('#lvActs .main'); await b.wait_for_selector('#lvQr svg'); await b.screenshot(path=f'{OUT}/run_live2.png'); back = await b.evaluate('__game.net.url')
        tab = await a.context.new_page(); await tab.goto(back); await tab.wait_for_function('window.__game'); check('Go back to your invite' in await text(tab, '#lvHead'), 'a reply opened in a new tab sends you back')
        for p, who in ((a, 'Ben'), (b, 'Ana')): await p.wait_for_function("w=>__game.net.step==='lobby'&&document.getElementById('lvHead').innerText.includes(w)", arg=who, timeout=40000)
        check('Ben' in await text(a, '#lvHead') and 'Ana' in await text(b, '#lvHead'), 'connected, and each knows the other'); await tab.wait_for_function("document.getElementById('lvSay').innerText.startsWith('Got it')"); await tab.close(); check('Not for trip planning' in await text(a, '#lvNote'), 'a real run carries the warning')
        await b.click('#lvActs .main'); await a.wait_for_function("document.getElementById('lvSay').innerText==='Ben is ready.'"); await a.screenshot(path=f'{OUT}/run_live3.png'); await a.click('#lvActs .main')
        for p in (a, b): await p.wait_for_function("__game.state==='play'&&!__game.net.hold&&__game.net.other.heard.length>1&&__game.sim.time>1", timeout=60000)
        at = [await p.evaluate('performance.timeOrigin+__game.net.t0') for p in (a, b)]; check(abs(at[0] - at[1]) < 250, f'both start together, {abs(at[0] - at[1]):.0f} ms apart'); check('Ben' in await text(a, '#gap') and not await a.is_visible('#bMap'), 'the gap is on screen and the map is put away'); await a.screenshot(path=f'{OUT}/run_live4.png')
        await a.evaluate('__game.sim.release()'); await b.wait_for_function('__game.sim.snow.length>5'); await b.wait_for_function("__said.some(t=>/set off/.test(t))"); check(await b.evaluate('__game.sim.slides') == 0, "one skier's slide runs down on the other")
        await b.evaluate('__game.sim.snow=[]'); await a.evaluate("__game.sim.snow=[];__game.sim.finish('road')"); await a.wait_for_function("__game.net.step==='wait'"); await a.wait_for_function("document.getElementById('lvSay').innerText.includes('from the road')"); check(True, 'first one down waits'); await b.evaluate("__game.sim.finish('road')")
        for p in (a, b): await p.wait_for_function("__game.net.step==='end'"); check('Both down, barely' in await text(p, '#lvHead') and 'slide' in await text(p, '#lvText') and not await p.locator('#lvLump svg').count(), 'both see the same result')
        await b.screenshot(path=f'{OUT}/run_live5.png'); check(await a.evaluate('__game.runs().length') == 0, 'nothing is saved'); await a.click('#lvActs .main'); await b.click('#lvActs .main')
        for p in (a, b): await p.wait_for_function("__game.net.n===2&&__game.state==='play'")
        await b.keyboard.press('Escape'); await b.wait_for_selector('#pLive'); await b.click('#quit'); await a.wait_for_function('__game.net.gone'); check(await a.evaluate("__said.some(t=>/^Ben left/.test(t))"), 'and you hear when they leave'); await a.evaluate("__game.sim.finish('road')"); await a.wait_for_function("__game.net.step==='end'"); check('Ben left' in await text(a, '#lvHead'), 'with no made-up result'); await a.click('#lvActs .main'); check(await a.evaluate("__game.state==='title'&&!__game.net"), 'back to the start')
    finish('run-through')
asyncio.run(main())
