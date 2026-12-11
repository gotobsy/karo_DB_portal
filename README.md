# KaroEarth ポータル

## 手元で動かす (Node.js 20以上、追加インストール不要)
    node server.mjs
http://localhost:3000 を開く。起動時と以後1時間ごとにデータを取得します。

## 無料で公開する (GitHub Pages)
1. GitHubに公開リポジトリを作り、このフォルダの中身を全部アップロード (.github も忘れずに)
2. Settings → Pages → Source を「GitHub Actions」にする
3. Actions → update → Run workflow

## VPSで常時稼働
    npm i -g pm2
    pm2 start server.mjs --name karo
外部公開するときは前段に Caddy などを置いてHTTPS化してください。
