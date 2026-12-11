// 全APIを取得して public/data.json にまとめる (Node 20+)
import { readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const API = 'https://karon.jp/api/v1/';
const SOURCES = {
  ...Object.fromEntries(['servers','countries','territories','gates','companies','trades','players'].map(k => [k, API + k])),
  map: 'https://map.karon.jp/api/map/data',
};
const OUT = new URL('./public/data.json', import.meta.url);

export async function update() {
  const old = await readFile(OUT, 'utf8').then(JSON.parse).catch(() => ({}));
  const data = { fetchedAt: new Date().toISOString(), errors: [] };
  for (const [key, url] of Object.entries(SOURCES)) { // 負荷を避けて1件ずつ
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (!Array.isArray(json[key === 'map' ? 'countries' : key === 'territories' ? 'chunks' : key])) throw new Error('想定外の形式');
      data[key] = json;
    } catch (e) {
      console.error(key, e.message);
      data.errors.push(key);
      data[key] = old[key] ?? null; // 失敗時は前回分を残す
    }
  }
  const tmp = new URL('./public/data.tmp', import.meta.url);
  await writeFile(tmp, JSON.stringify(data));
  await rename(tmp, OUT);
  console.log('更新', data.fetchedAt, '失敗', data.errors.length);
  return data;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const d = await update();
  // CIでは一部でも失敗したら公開せず、前回のサイトを残す
  if (process.env.CI && d.errors.length) process.exit(1);
}
