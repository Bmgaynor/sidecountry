"""The run-through: one whole day on every run, the way a player does it. Map, plan, climb, ski, verdict, log.
Usage: python3 tools/runthrough.py [run id ...]. Set SHOTS=1 to refresh the pictures on the how-to page."""
import asyncio, io, json, os, sys
from PIL import Image
from stage import BOT, OUT, ROOT, SKI, URL, check, finish, stage
RUNS = sys.argv[1:] or [l['id'] for l in json.load(open(f'{ROOT}/data/lines.json'))]; HOME = {r: m['id'] for m in json.load(open(f'{ROOT}/data/map/runs.json'))['mountains'] for r in m['lines']}; DAY = '2025-12-26'
async def snap(pg, n):
    b = await pg.screenshot(); open(f'{OUT}/run_{n}.png', 'wb').write(b)
    if os.environ.get('SHOTS'): Image.open(io.BytesIO(b)).convert('RGB').save(f'{ROOT}/how-to/img/{n}.jpg', quality=80)
async def main():
    async with stage() as page:
        pg = await page('phone')
        for i, run in enumerate(RUNS):
            star = run == 'skyline' or len(RUNS) == 1; print(run)
            await pg.goto('about:blank'); await pg.goto(f'{URL}map/index.html?day={DAY}#{HOME[run]}/{run}'); await pg.wait_for_selector('#stage[data-ready]')
            check(await pg.locator('#run .btn.main').count() == 1, 'the map offers this run')
            if run == 'licht-s' or star: await pg.wait_for_timeout(700); await pg.evaluate("document.getElementById('mName').scrollIntoView()"); await snap(pg, 'pick')
            await pg.click('#run .btn.main'); await pg.wait_for_function('window.__game')
            check(await pg.evaluate('[__game.sim.t.meta.id,__game.sim.t.dayInfo.day].join()') == f'{run},{DAY}', 'run and day carry over to the game')
            if star: await snap(pg, 'brief')
            await pg.click('#plan'); await pg.wait_for_selector('#mapBase[data-ready]'); await pg.click('#mUp'); await pg.click('#mAuto')
            check(await pg.evaluate('__game.map.upDone'), 'the suggested track reaches the top')
            if star: await pg.evaluate("document.getElementById('mapBox').scrollTop=0"); await snap(pg, 'plan')
            await pg.evaluate('window.__fast=8'); await pg.click('#mapEnd'); asked = 0
            for _ in range(600):
                if await pg.evaluate('__game.state') != 'map': break
                if await pg.is_visible('#choice'):
                    if star and not asked: await snap(pg, 'choice')
                    asked += 1; await pg.click('#goOn')
                await pg.wait_for_timeout(40)
            st = await pg.evaluate('__game.state')
            if st == 'over': check(await pg.inner_text('#endTitle') == 'Caught on the way up' and await pg.inner_html('#callLump') == '', f'caught on the climb after {asked} choices, told soberly')
            else:
                check(st == 'play', f'climbed to the top after {asked} choices'); await pg.evaluate(f'window.__hold=true;window.__bot={BOT}')
                await pg.evaluate(SKI, 9)
                if star: await pg.evaluate('__game.setLens(true);for(let i=0;i<30;i++)__game.tick(1/60,__bot())'); await snap(pg, 'ski'); await pg.evaluate('__game.setLens(false)')
                r = await pg.evaluate(SKI, 420); check(r[1] in ('road', 'buried'), f'the run ends ({r[1]}, {r[2]} s, {r[3]} points)'); await pg.wait_for_timeout(1500)
            check(await pg.evaluate('__game.state') == 'over' and await pg.is_visible('#reveal') and len(await pg.inner_text('#callText')) > 20, 'the day is revealed and the call is judged')
            if star: await pg.evaluate("document.getElementById('over').scrollTop=0"); await snap(pg, 'reveal')
            if st == 'over':   # the climb ended the day, so ski this run once anyway
                await pg.evaluate(f'window.__hold=true;window.__bot={BOT};__game.drop()'); r = await pg.evaluate(SKI, 420); check(r[1] in ('road', 'buried'), f'without the climb the run ends ({r[1]}, {r[2]} s, {r[3]} points)'); await pg.wait_for_timeout(1500)
            check(await pg.evaluate("JSON.parse(localStorage['sidecountry.log']).length") == i + 1, 'the season log has it'); await pg.evaluate('window.__hold=false')
    finish('run-through')
asyncio.run(main())
