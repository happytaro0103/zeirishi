// 一覧ページを、4つの大きさ・明るい画面と暗い画面・標準と170%の文字で開いて確かめる。
// 使い方: node tools/check.js (画像を置くフォルダ)
'use strict';
const { chromium } = require('playwright'), path = require('path'), http = require('http'), fs = require('fs');
const root = path.join(__dirname, '..'), out = process.argv[2], bad = [], must = (ok, t) => { if(!ok) bad.push(t); };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0] === '/' ? 'index.html' : path.basename(q.url)); fs.existsSync(f) ? r.end(fs.readFileSync(f)) : (r.statusCode = 404, r.end()); }).listen(0), url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch(); let n = 0;
  for(const [w, h] of [[390, 844], [320, 568], [844, 390], [667, 375]]) for(const dark of [false, true]) for(const size of [1, 1.7]){
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: dark ? 'dark' : 'light' }), p = await c.newPage(), t = `${w}×${h} ${dark ? '暗' : '明'} ${size * 100}%`;
    p.on('pageerror', e => bad.push(t + ' ' + e.message)); p.on('console', m => { if(m.type() === 'error') bad.push(t + ' ' + m.text()); });
    await p.addInitScript(s => { localStorage.setItem('bjTextScale', s); }, size); await p.goto(url);
    const r = await p.evaluate(() => { const m = document.querySelector('main'), s = getComputedStyle(m); return { over: Math.max(m.scrollWidth - m.clientWidth, document.documentElement.scrollWidth - innerWidth), fade: /gradient/.test(s.maskImage || s.webkitMaskImage), font: parseFloat(getComputedStyle(document.documentElement).fontSize), robots: (document.querySelector('meta[name=robots]') || {}).content, low: [...document.querySelectorAll('.list>*')].some(e => e.offsetHeight < 60), links: [...document.querySelectorAll('.list a')].map(a => a.getAttribute('href')) }; });
    must(r.over <= 0, t + ' はみ出し'); must(r.fade, t + ' 上下のにじみがない'); must(r.font === 16 * size, t + ' 文字の大きさ'); must(/noindex/.test(r.robots), 'noindex がない'); must(!r.low, t + ' 押す所が小さい'); must(r.links.length && r.links.every(x => /^\/[a-z]+\/\?i=[1-9]\d*$/.test(x)), 'リンクの形: ' + r.links);
    if(out) await p.screenshot({ path: path.join(out, `${++n}.png`) }); await c.close();
  }
  await b.close(); srv.close(); console.log(bad.length ? '問題:\n- ' + [...new Set(bad)].join('\n- ') : '問題なし（4サイズ×明暗×文字2つ）'); process.exitCode = bad.length ? 1 : 0;
})();
