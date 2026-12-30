// Which end card to read today, when there are several. Pure, from which cards there are and how each one went.
// One stays open and the rest fold under a button with a count. Nothing folds when someone was caught or buried, or when there are too few to bother.
export const FEW = 3;
// The order of the cards on the page. `weight` is how much there is to learn from one that went badly: what puts people at risk first, minutes last
export const CARDS = { last: 5, ownTime: 8, oldEnd: 6, trailEnd: 2, longEnd: 3, packEnd: 4, tellEnd: 6, frEnd: 8, meetEnd: 9, cloudEnd: 10, checkEnd: 7, wordEnd: 5, who2: 6 };
// `cards` is [{ id, good }], good being true, false, or null for something in between. Gives the one to read and the ones to fold
export function pick(cards, how) {
  if (how === 'caught' || how === 'buried' || cards.length < FEW) return { first: '', fold: [] };
  const rank = c => (c.good === false ? 200 : c.good === true ? 0 : 100) + (CARDS[c.id] || 0), first = cards.reduce((a, b) => (rank(b) > rank(a) ? b : a)).id; return { first, fold: cards.filter(c => c.id !== first).map(c => c.id) };
}
export const label = (n, open) => (open ? 'Show less' : `${n} more about today`);
