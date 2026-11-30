// Renders entry.png (1024x1024) from news.json: a newspaper front page drawn as HTML and
// screenshotted by headless Microsoft Edge. Run: node build.mjs
// main.ts only copies the committed entry.png, so every run of the entry writes the same bytes.

import { readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const news = JSON.parse(readFileSync(join(here, 'news.json'), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// The deck may carry <strong> emphasis; keep only that tag.
const deck = (s) => esc(s).replace(/&lt;(\/?)strong&gt;/g, '<$1strong>');

const theme = {
  dip: { ink: '#1f3a5f', tag: 'WORLD' },
  me: { ink: '#8a2a1c', tag: 'CONFLICT' },
  mkt: { ink: '#1d5b3a', tag: 'MARKETS' },
  sci: { ink: '#5a3d7a', tag: 'SCIENCE' },
};

const { lead, stories, index } = news;

const stats = lead.stats
  .map((s) => `<div class="stat"><div class="sv">${esc(s.value)}</div><div class="sl">${esc(s.label)}</div></div>`)
  .join('');

const cards = stories
  .map((s, i) => {
    const t = theme[s.theme] ?? theme.dip;
    // The section tag: the kicker's subject before the dot (War · Ukraine), else the theme's.
    const parts = s.kicker.split('·').map((p) => p.trim());
    const tag = parts.length > 1 ? parts[0].toUpperCase() : t.tag;
    const place = parts.length > 1 ? parts.slice(1).join(' · ') : s.kicker;
    const long = s.big.length > 8 ? ' long' : '';
    return `<article class="card" style="--ink:${t.ink}">
      <div class="kick"><span class="tag">${esc(tag)}</span>${esc(place)}</div>
      <div class="big${long}">${esc(s.big)}</div>
      <h3>${esc(s.headline)}</h3>
      <p>${deck(s.body)}</p>
    </article>`;
  })
  .join('');

const idx = index.map((line, i) => `<li><span class="n">${i + 1}</span>${esc(line)}</li>`).join('');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 1024px; height: 1024px; overflow: hidden; }
body { background: #f4efe4; color: #161412; font-family: Georgia, 'Times New Roman', serif; padding: 20px 28px 0; display: flex; flex-direction: column; }
.mast { display: flex; align-items: flex-end; justify-content: space-between; border-bottom: 4px double #161412; padding-bottom: 6px; }
.mast h1 { font-family: 'Old English Text MT', 'Times New Roman', serif; font-size: 66px; line-height: 0.95; letter-spacing: 0.5px; font-weight: normal; }
.mast .side { font-family: Bahnschrift, Arial, sans-serif; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase; text-align: right; line-height: 1.45; color: #4a443c; }
.dateline { display: flex; justify-content: space-between; font-family: Bahnschrift, Arial, sans-serif; font-size: 13px; letter-spacing: 2px; text-transform: uppercase; padding: 5px 0; border-bottom: 1px solid #161412; }
.dateline b { letter-spacing: 1px; }
.lead { display: grid; grid-template-columns: 1fr 320px; gap: 22px; padding: 16px 0 16px; border-bottom: 2px solid #161412; }
.lead .kick { font-family: Bahnschrift, Arial, sans-serif; font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color: #a3221a; font-weight: bold; }
.lead h2 { font-family: Bahnschrift, Arial, sans-serif; font-weight: bold; font-size: 68px; line-height: 0.98; letter-spacing: -0.5px; margin: 6px 0 10px; }
.lead .deck { font-size: 21px; line-height: 1.35; color: #2c2823; }
.lead .deck strong { color: #a3221a; }
.stats { display: flex; flex-direction: column; justify-content: space-between; border-left: 1px solid #161412; padding-left: 20px; }
.stat { display: flex; flex-direction: column; justify-content: center; flex: 1; gap: 0; border-bottom: 1px solid #cfc6b4; padding: 2px 0 6px; }
.stat:last-child { border-bottom: 0; }
.sv { font-family: Bahnschrift, Arial, sans-serif; font-weight: bold; font-size: 62px; line-height: 1; color: #a3221a; }
.sl { font-family: Bahnschrift, Arial, sans-serif; font-size: 15px; text-transform: uppercase; letter-spacing: 2px; color: #3a352f; }
.grid { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: 1fr 1fr; flex: 1; margin-bottom: 40px; }
.card, .index { padding: 12px 14px 10px; border-right: 1px solid #b9ae98; border-bottom: 1px solid #b9ae98; overflow: hidden; }
.card:nth-child(3n), .index { border-right: 0; }
.card:nth-child(3n+1) { padding-left: 0; }
.card:nth-child(n+4), .index { border-bottom: 0; }
.kick { font-family: Bahnschrift, Arial, sans-serif; font-size: 11px; letter-spacing: 1.3px; text-transform: uppercase; color: #4a443c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tag { background: var(--ink); color: #f4efe4; padding: 1px 5px; margin-right: 6px; font-weight: bold; }
.big { font-family: Bahnschrift, Arial, sans-serif; font-weight: bold; font-size: 56px; line-height: 1.05; color: var(--ink); margin: 8px 0 4px; white-space: nowrap; }
.big.long { font-size: 38px; line-height: 1.55; }
.card h3 { font-family: Bahnschrift, Arial, sans-serif; font-size: 23px; line-height: 1.1; margin-bottom: 7px; }
.card p { font-size: 17px; line-height: 1.38; color: #2c2823; }
.card p strong { color: var(--ink); }
.index { background: #161412; color: #f4efe4; margin: 12px 0 0 14px; padding: 14px 16px; display: flex; flex-direction: column; justify-content: space-between; }
.index h4 { font-family: Bahnschrift, Arial, sans-serif; font-size: 13px; letter-spacing: 3px; text-transform: uppercase; color: #e0b64a; border-bottom: 1px solid #5a534a; padding-bottom: 6px; margin-bottom: 4px; }
.index ol { list-style: none; }
.index li { display: flex; gap: 10px; font-size: 16px; line-height: 1.25; padding: 7px 0; border-bottom: 1px dotted #5a534a; }
.index li:last-child { border-bottom: 0; }
.index .n { font-family: Bahnschrift, Arial, sans-serif; font-weight: bold; color: #e0b64a; min-width: 12px; }
footer { position: absolute; left: 28px; right: 28px; bottom: 0; height: 34px; border-top: 4px double #161412; display: flex; align-items: center; justify-content: space-between; font-family: Bahnschrift, Arial, sans-serif; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #3a352f; }
</style></head><body>
<header class="mast">
  <h1>The World Today</h1>
  <div class="side">Global edition<br>Six stories · one day</div>
</header>
<div class="dateline"><span>Vol. CCXXVIII · No. 333</span><b>${esc(news.dateLong)}</b><span>World news in brief</span></div>
<section class="lead">
  <div>
    <div class="kick">${esc(lead.kicker)}</div>
    <h2>${esc(lead.headline)}</h2>
    <p class="deck">${deck(lead.deck)}</p>
  </div>
  <div class="stats">${stats}</div>
</section>
<section class="grid">
  ${cards}
  <aside class="index"><h4>Index · The day at a glance</h4><ol>${idx}</ol></aside>
</section>
<footer><span>${esc(news.footerRegions)}</span><span>The World Today · ${esc(news.dateLong)}</span></footer>
</body></html>`;

const htmlPath = join(here, 'out', 'page.html');
const pngPath = join(here, 'entry.png');
execFileSync(process.platform === 'win32' ? 'cmd' : 'mkdir', process.platform === 'win32' ? ['/c', 'if not exist out mkdir out'] : ['-p', 'out'], { cwd: here });
writeFileSync(htmlPath, html);

const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!edge) throw new Error('Microsoft Edge not found');
execFileSync(edge, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1024,1024', `--screenshot=${pngPath}`, pathToFileURL(htmlPath).href,
], { stdio: 'ignore', timeout: 60000 });

console.log(`entry.png: ${statSync(pngPath).size} bytes`);
