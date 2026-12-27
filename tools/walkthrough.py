"""The walkthrough: a new visitor clicks through the whole site on a phone and a desktop. Every page, toy, link and setting."""
import asyncio, json
from stage import BOT, SKI, OUT, ROOT, URL, check, finish, stage
async def main():
    async with stage() as page:
        for size in ('phone', 'desk'):
            print(size); pg = await page(size); shot = lambda n: pg.screenshot(path=f'{OUT}/walk_{size}_{n}.png', full_page=True)
            async def fits(): return await pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
            # How to play
            await pg.goto(URL + 'how-to/index.html'); await pg.wait_for_selector('body[data-ready]'); check(await fits(), 'how-to fits the screen')
            check(await pg.locator('.steps li').count() == 6 and await pg.locator('.hero .lump').count() == 1, 'six steps and one mountain')
            for i in await pg.locator('.steps img').all(): await i.scroll_into_view_if_needed(); await pg.wait_for_function('e=>e.complete&&e.naturalWidth>0', arg=await i.element_handle())
            await pg.locator('#deg').fill('38'); check('Prime' in await pg.inner_text('#degSay') and '38°' in await pg.inner_text('#hill'), 'the slope slider explains 38°'); await pg.locator('#deg').fill('15'); check('above you' in await pg.inner_text('#degSay'), 'and warns to look up at 15°')
            await pg.click('#flip'); check('East wind' in await pg.inner_text('#windSay'), 'the wind flips')
            for b in await pg.locator('.chips button').all(): await b.click(); check(len(await pg.inner_text('#signSay')) > 30, 'sign: ' + await b.inner_text())
            for c in await pg.locator('.q').all(): await c.locator('button').last.click(); check(await c.get_attribute('data-right') is not None, 'quiz: ' + await c.locator('h3').inner_text())
            check('nwac.us/avalanche-awareness-classes' in await pg.inner_html('#real'), 'real classes are linked'); bug = await pg.locator('[data-bug]').first.get_attribute('href'); check('template=bug.yml' in bug and 'version=' in bug and 'device=' in bug, 'bug form is filled in')
            await pg.evaluate('scrollTo(0,0)'); await shot('howto')
            # Every internal link on every page goes somewhere
            seen = set(); todo = ['index.html', 'how-to/index.html', 'map/index.html', 'log/index.html']
            for u in todo:
                await pg.goto(URL + u); await pg.wait_for_timeout(600)
                check('Not for trip planning' in await pg.content(), u + ' carries the warning')
                for h in await pg.evaluate("[...document.links].map(a=>a.href.split('#')[0]).filter(h=>h.startsWith(location.origin))"): seen.add(h)
            for h in sorted(seen): r = await pg.request.get(h); check(r.ok, 'link ' + h.replace(URL, '/')[:60])
            await pg.wait_for_selector('article'); await shot('log')
            # Map
            await pg.goto(URL + 'map/index.html'); await pg.wait_for_selector('body[data-ready]'); check(await fits(), 'map fits the screen'); check(await pg.locator('.mark.play').count() == 4 and await pg.locator('.mark:not(.play)').count() >= 8, 'four mountains to play, more to come')
            await pg.locator('.mark:not(.play)').first.click(); check('30° or steeper' in await pg.inner_text('#area'), 'an unbuilt area describes itself'); await shot('map')
            await pg.locator('.mark.play', has_text='Lichtenberg').click(); await pg.wait_for_selector('#stage[data-ready=lichtenberg]'); check(await pg.locator('#picks button').count() == 3 and await fits(), 'Lichtenberg shows three runs')
            await pg.locator('#picks button', has_text='northeast').click(); check('northeast bowl' in await pg.inner_text('#run h3'), 'a run can be picked')
            await pg.click('#slope'); check(await pg.is_visible('#key'), 'slope colors come with a key'); box = await pg.locator('#gl').bounding_box(); await pg.wait_for_timeout(1200)
            for k in (0.5, 0.42, 0.6, 0.34, 0.68):
                await pg.mouse.click(box['x'] + box['width'] * k, box['y'] + box['height'] * 0.75)
                if await pg.inner_text('#read'): break
            check('°, facing' in await pg.inner_text('#read'), 'tapping snow reads the slope: ' + await pg.inner_text('#read')); await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(200); await shot('mountain')
            # Game: brief, skier, rating, share-able address
            await pg.locator('#run .btn.main').click(); await pg.wait_for_function('window.__game'); check('licht-ne' in pg.url, 'the run opens in the game'); check(await pg.locator('#fitLump .lump').count() == 1 and len(await pg.inner_text('#fitText')) > 30, 'Lump has an opinion')
            check((await pg.inner_text('#look b')).strip() in ('Storm day.','Wet and gray.','Flat light.','Some cloud.','Blue sky.') and '% timber' in await pg.inner_text('#runFacts'), 'the brief says what the light is like and how treed the run is'); await pg.click('#obsHead'); check('Up high' in await pg.inner_text('#obsText') and 'Lyman Lake' in await pg.inner_text('#obsText'), 'what was measured before dawn opens up'); await pg.locator('#obs').scroll_into_view_if_needed(); await pg.screenshot(path=f'{OUT}/walk_{size}_dawn.png')
            await pg.click('#dress'); await pg.wait_for_timeout(300); await pg.click('[data-k="jacket.pink"]'); await pg.click('[data-k="hat.fin"]'); await pg.click('[data-k="skis.green"]'); await pg.click('[data-k="ride.fat"]'); check('Float' in await pg.inner_text('#rideNote') and 'climbs 10% slower' in await pg.inner_text('#rideNote'), 'skis come with a trade-off'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/walk_{size}_skier.png')
            await pg.click('[data-k="partner.0"]'); check(await pg.get_attribute('[data-k="partner.0"]', 'aria-pressed') == 'true', 'you can choose to ski alone'); await pg.click('[data-k="partner.1"]'); await pg.click('[data-k="pack.none"]'); check(await pg.locator('[data-k^="packColor"]').count() == 0, 'no pack, no pack colors'); await pg.click('#dressed'); await pg.reload(); await pg.wait_for_function('window.__game')
            check(await pg.evaluate("[__game.look.jacket,__game.look.hat,__game.look.pack,__game.look.ride].join()") == 'pink,fin,none,fat', 'the skier is remembered')
            await pg.evaluate('window.__hold=true'); await pg.click('#go'); check(not await pg.evaluate('__game.sim.airbag'), 'no pack means no airbag'); await pg.evaluate("for(let i=0;i<300;i++)__game.sim.step({})")
            if size == 'phone':
                b = await pg.locator('#bSkid').bounding_box(); o = await pg.locator('#bPop').bounding_box(); check(b['y'] + b['height'] <= o['y'] and b['height'] >= 44, 'Skid sits above Pop, big enough for a thumb'); cdp = await pg.context.new_cdp_session(pg); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': b['x'] + 40, 'y': b['y'] + 40}]}); await pg.evaluate('__game.tick(1/30)'); await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            else: await pg.keyboard.down('x'); await pg.evaluate('__game.tick(1/30)'); await pg.keyboard.up('x')
            check(await pg.evaluate('__game.sim.skids') == 1, 'Skid kicks the skis sideways'); await pg.click('#bPause'); check(await pg.locator('#paused [data-bug]').is_visible() and 'licht-ne' in await pg.locator('#paused [data-bug]').get_attribute('href'), 'pause screen can report a bug with the run filled in')
            # Practice mountain: groomer, rope and gate
            await pg.goto('about:blank'); await pg.goto(URL + 'index.html?seed=7&kind=volcano'); await pg.wait_for_function('window.__game'); check(await pg.input_value('#kind') == 'volcano' and await pg.evaluate("__game.sim.t.kind") == 'volcano', 'a link carries the kind of mountain'); await pg.select_option('#kind', 'forest'); check('kind=forest' in pg.url and 'old trees' in await pg.inner_text('#kindNote'), 'and you can pick another'); await pg.evaluate(f'window.__hold=true;window.__bot={BOT}'); await pg.click('#go'); await pg.evaluate(SKI, 34); await pg.evaluate('for(let i=0;i<60;i++)__game.r.stream(false);__game.tick(1/60,{})'); await pg.wait_for_timeout(200); await pg.screenshot(path=f'{OUT}/walk_{size}_forest.png'); await pg.click('#bPause'); await pg.click('#quit'); await pg.select_option('#kind', 'classic')
            await pg.goto('about:blank'); await pg.goto(URL + 'index.html?seed=20261226'); await pg.wait_for_function('window.__game'); await pg.evaluate('window.__hold=true'); await pg.click('#go')
            await pg.evaluate("()=>{const g=__game,f=g.r.gl.render;g.r.gl.render=()=>{};for(let i=0;i<1500&&g.sim.p.z<120;i++)g.tick(1/60,{steer:g.sim.p.x<-2?-.5:g.sim.p.x>2?.5:0});g.r.gl.render=f;g.tick(1/60,{})}"); check(await pg.evaluate('__game.sim.groomed') and 'Gate' in await pg.inner_text('#safe'), 'the practice run starts on a groomer, with an arrow to the gate'); await pg.screenshot(path=f'{OUT}/walk_{size}_groomer.png')
            await pg.evaluate("()=>{const g=__game,s=g.sim;s.p={x:0,y:s.t.height(0,162),z:162};s.v={x:0,y:-4,z:10};s.grounded=true;for(let i=0;i<40&&!s.out;i++)g.tick(1/60,{})}"); check('Out the gate' in await pg.inner_text('#toast'), 'the gate lets you out')
            await pg.evaluate("()=>{const g=__game,s=g.sim,p=s.t.pillows[0],z=p.z-28,f=g.r.gl.render;g.r.gl.render=()=>{};s.p={x:p.x,y:s.t.height(p.x,z),z};s.v={x:0,y:-5,z:9};s.heading=0;s.grounded=true;for(let i=0;i<700&&!s.pillowed;i++)g.tick(1/60,{brake:s.speed>10,steer:Math.max(-1,Math.min(1,(s.heading-Math.atan2(p.x-s.p.x,14))*2.5))});g.r.gl.render=f;g.tick(1/60,{})}"); check(await pg.evaluate('__game.sim.pillowed') >= 2 and 'pillows' in await pg.inner_text('#toast'), 'a pillow line can be bounced down'); await pg.wait_for_timeout(200); await pg.screenshot(path=f'{OUT}/walk_{size}_pillows.png')
            await pg.evaluate("()=>{const g=__game,s=g.sim,p=s.t.chute,z=p.z-24,f=g.r.gl.render;g.r.gl.render=()=>{};s.t.load=()=>0;s.snow=[];s.crashes=0;s.tumble=0;s.p={x:p.x,y:s.t.height(p.x,z),z};s.v={x:0,y:-5,z:9};s.heading=0;s.grounded=true;window.__in=n=>{g.r.gl.render=()=>{};for(let i=0;i<1500&&!s.chuteDone&&s.p.z<p.z+p.len*n;i++)g.tick(1/60,{brake:s.speed>12,steer:Math.max(-1,Math.min(1,(s.heading-Math.atan2(p.x+p.bend*Math.sin(Math.min(1,Math.max(0,(s.p.z+12-p.z)/p.len))*Math.PI)-s.p.x,12))*2.5))});g.r.gl.render=f;for(let i=0;i<60;i++)g.r.stream(false);g.tick(1/60,{})};__in(.12)}"); await pg.wait_for_timeout(200); await pg.screenshot(path=f'{OUT}/walk_{size}_couloir.png'); check(await pg.evaluate('!!__game.sim.inChute'), 'the couloir knows you are in it'); await pg.evaluate('__in(2)'); check(await pg.evaluate('__game.sim.chuteDone') and 'Couloir, clean' in await pg.inner_text('#toast'), 'and pays for a clean way down')
            # A storm day and a blue one look different
            for day, kind in (('2025-12-26', 'storm'), ('2026-02-15', 'clear')):
                await pg.goto('about:blank'); await pg.goto(URL + f'index.html?line=licht-s&day={day}'); await pg.wait_for_function('window.__game'); await pg.evaluate(f'window.__hold=true;window.__bot={BOT}'); check(await pg.get_attribute('#look', 'data-kind') == kind, f'{day} is a {kind} day'); await pg.click('#go'); await pg.evaluate(SKI, 7)
                check(await pg.evaluate('__game.r.flakes.visible&&__game.r.scene.fog.far<260') == (kind == 'storm'), 'and it shows on the hill'); await pg.screenshot(path=f'{OUT}/walk_{size}_{kind}.png')
            # A corn day: pick the hour, read the sun on the map, ski ice early and corn later
            await pg.goto('about:blank'); await pg.goto(URL + 'index.html?line=licht-s&day=2026-04-25'); await pg.wait_for_function('window.__game'); check(await pg.get_attribute('#look', 'data-kind') == 'corn' and await pg.locator('#hour option').count() == 5, 'a spring day offers five times to drop in')
            for hour, want in (('8', 'ice'), ('12', 'corn')):
                await pg.select_option('#hour', hour); check(f'at={hour}' in pg.url, f'{hour}:00 goes in the address'); await pg.evaluate(f'window.__hold=true;window.__bot={BOT}'); await pg.click('#go'); await pg.evaluate(SKI, 7)
                check(await pg.evaluate('__game.sim.snowKind') == want, f'at {hour}:00 this slope is {want}'); await pg.screenshot(path=f'{OUT}/walk_{size}_{want}.png'); await pg.click('#bPause'); await pg.click('#quit')
            await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]', timeout=60000); await pg.evaluate('__game.map.tap(0,300)'); check('sun on it' in await pg.inner_text('#spot') and '12:00 PM' in await pg.inner_text('#mapWind'), 'the map says how long the sun has been on a slope'); await pg.screenshot(path=f'{OUT}/walk_{size}_sunmap.png'); await pg.click('#mapBack')
            await pg.evaluate("()=>{const s=document.getElementById('hour');s.selectedIndex=4;s.dispatchEvent(new Event('change'))}"); await pg.click('#go'); await pg.evaluate(SKI, 7); check(await pg.evaluate('__game.r.dusk.value') > .9, 'last light is low light'); await pg.screenshot(path=f'{OUT}/walk_{size}_dusk.png'); await pg.evaluate('window.__hold=false')
            # Snowpack test
            await pg.goto('about:blank'); await pg.goto(URL + 'index.html?line=licht-s&day=2025-12-26'); await pg.wait_for_function('window.__game'); await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]'); await pg.evaluate('window.__hold=true'); await pg.click('#mPit'); taps = 0
            while await pg.is_visible('#pitTap') and taps < 40: await pg.click('#pitTap'); taps += 1
            check(taps <= 30 and await pg.inner_text('#pitHead') in ('It broke', 'It held') and len(await pg.inner_text('#pitSay')) > 40, f'a snowpack test ends by tap {taps}'); await pg.wait_for_timeout(450); await pg.screenshot(path=f'{OUT}/walk_{size}_pit.png'); await pg.click('#pitDone'); check(not await pg.is_visible('#pit') and await pg.evaluate('__game.map.pits.size') == 1, 'and is marked on the map')
    finish('walkthrough')
asyncio.run(main())
