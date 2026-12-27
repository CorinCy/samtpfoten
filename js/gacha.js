import { CATS, CAT, FEATURED_SHARE, PITY, PRICE, RATES, REFUND } from './data.js';

const pick = (list, rng) => list[Math.floor(rng() * list.length)];

/** Ein Wunsch. pity = Wünsche auf diesem Banner seit der letzten 5-Sterne-Veli. */
export function rollOne(banner, pity, { rng = Math.random, minRarity = 3 } = {}) {
  const x = rng();
  let r = pity + 1 >= PITY || x < RATES[5] ? 5 : x < RATES[5] + RATES[4] ? 4 : 3;
  r = Math.max(r, minRarity);
  const own = CATS.filter((c) => c.r === r && c.theme === banner);
  const base = CATS.filter((c) => c.r === r && c.theme === 'alltag');
  // Manche Banner haben keine eigenen Veli mit 3 Sternen, dann kommen diese immer aus Samtpfoten
  const pool = own.length && (banner === 'alltag' || rng() < FEATURED_SHARE) ? own : base;
  return { id: pick(pool, rng).id, pity: r === 5 ? 0 : pity + 1 };
}

/** Zieht 1 oder 10 Veli und verändert den Spielstand. null, wenn das Geld nicht reicht. */
export function pull(state, banner, count, rng = Math.random) {
  const cost = count === 10 ? PRICE.ten : PRICE.one * count;
  if (state.coins < cost) return null;
  state.coins -= cost;
  const out = [];
  for (let i = 0; i < count; i++) {
    const needRare = count === 10 && i === 9 && !out.some((o) => CAT[o.id].r >= 4);
    const { id, pity } = rollOne(banner, state.pity[banner] ?? 0, { rng, minRarity: needRare ? 4 : 3 });
    state.pity[banner] = pity;
    const isNew = !state.cats[id];
    const refund = isNew ? 0 : REFUND[CAT[id].r];
    if (isNew) state.cats[id] = { n: 1, bond: 0 };
    else { state.cats[id].n++; state.cats[id].bond += 10; }
    state.coins += refund;
    out.push({ id, isNew, refund });
  }
  state.pulls += count;
  return out;
}
