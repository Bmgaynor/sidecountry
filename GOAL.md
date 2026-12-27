# Goal
Make Sidecountry the best free backcountry **trip-planning** game you can open in a browser. Every day is a real day from a past winter at Stevens Pass. You get the morning brief, plan a line on real terrain, ski it, then find out what the day actually did.

The MVP is the Stevens Pass zone only. Planning comes first; the skiing is the payoff.

## We are there when
1. A first-time player on a phone understands the game and reaches the road within three tries, with no instructions beyond the first screen.
2. Reading wind and slope angle clearly beats guessing. (`npm test` enforces this.)
3. There is a reason to come back tomorrow: a daily zone, a best score, a line you want to redo.
4. The full tour exists: brief, map, approach, descent, reveal, and a log of how good your calls were.
5. It holds 60 fps on a mid-range phone and costs nothing to run.

## The loop, every two hours
Work down the issues: `now`, `bug`, `next`, then `idea`. Build one, test it, look at it, ship it, log it, close it, then take the next. One finished thing beats three started.
About one in four goes to polish, speed and bugs.

## Sorting ideas
Ideas live in [GitHub issues](https://github.com/Bmgaynor/sidecountry/issues). Bradley sorts them with labels:

| Label | Meaning |
|---|---|
| `now` | Build this before anything else |
| `next` | Build in this group, lowest issue number first |
| `idea` | Unsorted. Only used when nothing is labelled `now` or `next` |
| `bug` | Something is broken. Comes right after `now` |
| `not now` | Leave it alone |

An issue with none of these labels is ignored. The repo is public, so an unlabelled issue may be from a stranger; only Bradley can label one.
