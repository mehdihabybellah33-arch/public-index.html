import { getStore } from '@netlify/blobs';

const SYMBOLS = ['🍒', '🍋', '🔔', '⭐', '7️⃣'];
const JACKPOT_CHANCE = 0.05; // 5% of spins win. Change as you like.

// ADD YOUR USERNAMES AND PASSWORDS HERE. Each pair goes to one winner only.
// These stay on the server and are never visible in the page source.
const PRIZES = [
  ['user001', 'pass-AAA-111'],
  ['user002', 'pass-BBB-222'],
  ['user003', 'pass-CCC-333'],
];

const pick = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  if ((req.headers.get('cookie') || '').includes('won=1')) {
    return json({ error: 'You already won a prize.' }, 403);
  }

  if (Math.random() >= JACKPOT_CHANCE) {
    let r = [pick(), pick(), pick()];
    while (r[0] === r[1] && r[1] === r[2]) r = [pick(), pick(), pick()];
    return json({ jackpot: false, reels: r });
  }

  // Claim the first unclaimed prize. onlyIfNew makes sure two winners never get the same one.
  const store = getStore('prizes');
  for (let i = 0; i < PRIZES.length; i++) {
    const res = await store.set('claimed-' + i, new Date().toISOString(), { onlyIfNew: true });
    if (res.modified) {
      return json(
        { jackpot: true, reels: ['7️⃣', '7️⃣', '7️⃣'], username: PRIZES[i][0], password: PRIZES[i][1] },
        200,
        { 'Set-Cookie': 'won=1; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax' }
      );
    }
  }
  return json({ error: 'All prizes have been claimed. Thanks for playing!' }, 410);
};

export const config = { path: '/api/spin' };
