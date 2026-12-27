"""Polite downloads for the data workflow: says who we are, waits, and tries again."""
import time, urllib.request
def get(url, tries=6):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'user-agent': 'sidecountry-game (github.com/Bmgaynor/sidecountry)'}), timeout=180) as r: return r.read()
        except Exception as e:
            print('retry', i, e, flush=True)
            if i == tries - 1: raise
            time.sleep(8 * (i + 1))
