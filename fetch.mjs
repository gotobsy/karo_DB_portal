// APIを時間をずらして取得し public/data.json にまとめる (Node 20+)
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const API = 'https://karon.jp/api/v1/';
const KEYS = ['servers','countries','gates','companies','trades','players','map'];
const OUT = new URL('./public/data.json', import.meta.url);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = url => fetch(url, { signal: AbortSignal.timeout(30000) });

async function previous() {
  const url = process.env.PREV_URL;
  if (!url) return readFile(OUT, 'utf8').then(JSON.parse).catch(() => ({}));
  const res = await get(url + '?t=' + Date.now());
  if (res.status === 404) return {};           // 初回
  if (!res.ok) throw new Error('前回データを取得できません'); // 履歴を消さないため中止
  return res.json();
}

export async function update() {
  const old = await previous();
  const data = { errors: [], times: { ...old.times }, mapNextAt: old.mapNextAt ?? 0, history: old.history ?? [] };
  for (const key of KEYS) {
    data[key] = old[key] ?? null;
    if (key === 'map' && data.map && Date.now() < data.mapNextAt) continue;
    try {
      const res = await get(key === 'map' ? 'https://map.karon.jp/api/map/data' : API + key);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!Array.isArray(json[key === 'map' ? 'countries' : key])) throw new Error('想定外の形式');
      data[key] = json;
      data.times[key] = new Date().toISOString();
    } catch (e) {
      console.error(key, e.message);
      data.errors.push(key);
    }
    if (key === 'map') data.mapNextAt = Date.now() + (5 + Math.random() * 55) * 60000; // 5〜60分後
    else if (process.env.CI) await sleep(20000); // APIごとに20秒ずらす
  }
  data.fetchedAt = new Date().toISOString();
  if (!data.errors.includes('servers'))
    data.history.push({ t: Date.now(), s: Object.fromEntries(data.servers.servers.map(s => [s.name, [s.online ? 1 : 0, s.players, s.tps]])) });
  data.history = data.history.filter(h => h.t > Date.now() - 24 * 3600000);
  await writeFile(OUT, JSON.stringify(data));
  console.log('更新', data.fetchedAt, '失敗', data.errors.join() || 'なし');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await update();
