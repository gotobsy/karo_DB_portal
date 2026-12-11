// 常時起動用: 15分ごとに取得しつつサイトを配信
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { update } from './fetch.mjs';

const run = () => update().catch(console.error);
run();
setInterval(run, 15 * 60 * 1000);

const FILES = { '/': ['index.html', 'text/html'], '/data.json': ['data.json', 'application/json'] };
const PORT = process.env.PORT || 3000;
createServer(async (req, res) => {
  const f = FILES[req.url.split('?')[0]];
  try {
    if (!f) throw 0;
    const body = await readFile(new URL('./public/' + f[0], import.meta.url));
    res.writeHead(200, { 'content-type': f[1] + '; charset=utf-8', 'cache-control': 'no-cache' }).end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(PORT, () => console.log('http://localhost:' + PORT));
