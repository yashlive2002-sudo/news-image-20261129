// Renders entry.png (1024x1024) from news.json.
// Usage: node build.mjs
// Writes out/page.html, then asks headless Microsoft Edge for a screenshot of it.

import { readFileSync, writeFileSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const news = JSON.parse(readFileSync(join(here, "news.json"), "utf8"));

// ---- text helpers ---------------------------------------------------------

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// news.json may mark emphasis with <strong>; keep that one tag, escape the rest.
const rich = (s) => esc(s).replace(/&lt;(\/?)strong&gt;/g, "<$1b>");

// One colour per desk. The desk named in the kicker wins over the broader theme,
// so two stories sharing a theme (climate and health are both "sci") still read apart.
const deskInk = {
  climate: "#0f766e",
  health: "#7e22ce",
  war: "#1e3a8a",
  markets: "#166534",
  "middle east": "#9a3412",
};
const themeInk = { me: "#9a3412", dip: "#1e3a8a", mkt: "#166534", sci: "#7e22ce" };
const inkOf = (desk, theme) => deskInk[desk.toLowerCase()] ?? themeInk[theme] ?? "#262626";

// ---- pieces of the page ---------------------------------------------------

function masthead() {
  return `
  <header class="mast">
    <div class="ear">No. ${dayOfYear(news.dateLong)} · 2026</div>
    <h1>THE WORLD TODAY</h1>
    <div class="ear right">Six stories<br>one day</div>
  </header>
  <div class="dateline"><span>${esc(news.dateLong)}</span><span>The day's news in one page</span></div>`;
}

function lead() {
  const L = news.lead;
  const stats = L.stats
    .map((s) => `<div class="stat"><div class="num">${esc(s.value)}</div><div class="lab">${esc(s.label)}</div></div>`)
    .join("");
  return `
  <section class="lead">
    <div class="lead-text">
      <div class="kicker">${esc(L.kicker)}</div>
      <h2>${esc(L.headline)}</h2>
      <p>${rich(L.deck)}</p>
    </div>
    <div class="stats">${stats}</div>
  </section>`;
}

function story(s) {
  const [desk, place] = s.kicker.split("·").map((x) => x.trim());
  return `
    <article style="--ink:${inkOf(desk, s.theme)}">
      <div class="tag"><span class="desk">${esc(desk)}</span><span class="place">${esc(place ?? "")}</span></div>
      <div class="big">${esc(s.big)}</div>
      <h3>${esc(s.headline)}</h3>
      <p>${rich(s.body)}</p>
    </article>`;
}

function index() {
  const rows = news.index.map((line, i) => `<li><span class="n">${i + 1}</span>${esc(line)}</li>`).join("");
  return `
    <aside class="index">
      <div class="ix-head">Index</div>
      <ol>${rows}</ol>
    </aside>`;
}

function footer() {
  return `<footer><span>${esc(news.footerRegions)}</span><span>THE WORLD TODAY · ${esc(news.dateLong)}</span></footer>`;
}

function dayOfYear(long) {
  const t = Date.parse(long + " UTC");
  if (Number.isNaN(t)) return "";
  const start = Date.UTC(new Date(t).getUTCFullYear(), 0, 1);
  return Math.floor((t - start) / 86400000) + 1;
}

// ---- the page -------------------------------------------------------------

const css = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1024px; height: 1024px; overflow: hidden; }
  body { background: #f6f1e6; color: #171717; font-family: Georgia, "Times New Roman", serif; padding: 26px 32px 18px; display: flex; flex-direction: column; }

  .mast { display: grid; grid-template-columns: 130px 1fr 130px; align-items: center; border-bottom: 1px solid #171717; padding-bottom: 8px; }
  .mast h1 { font-family: Georgia, serif; font-weight: 700; font-size: 60px; letter-spacing: 2px; text-align: center; line-height: 1; white-space: nowrap; }
  .ear { font: 600 12px/1.35 Bahnschrift, Arial, sans-serif; letter-spacing: 1.5px; text-transform: uppercase; color: #525252; }
  .ear.right { text-align: right; }
  .dateline { display: flex; justify-content: space-between; border-bottom: 3px double #171717; padding: 6px 0 5px; font: 600 13px Bahnschrift, Arial, sans-serif; letter-spacing: 2px; text-transform: uppercase; }

  .lead { display: grid; grid-template-columns: 1fr 250px; gap: 26px; padding: 18px 0 16px; border-bottom: 2px solid #171717; }
  .kicker { font: 700 13px Bahnschrift, Arial, sans-serif; letter-spacing: 2.5px; text-transform: uppercase; color: #b91c1c; }
  .lead h2 { font: 700 76px/0.95 Bahnschrift, "Arial Narrow", Arial, sans-serif; letter-spacing: -1px; margin: 8px 0 14px; }
  .lead p { font-size: 21px; line-height: 1.4; }
  .lead p b { color: #b91c1c; }
  .stats { display: flex; flex-direction: column; justify-content: space-between; border-left: 2px solid #171717; padding-left: 20px; }
  .stat + .stat { border-top: 1px solid #a3a3a3; padding-top: 6px; }
  .stat .num { font: 700 58px/1 Bahnschrift, Arial, sans-serif; color: #b91c1c; }
  .stat .lab { font: 600 13px Bahnschrift, Arial, sans-serif; letter-spacing: 2px; text-transform: uppercase; color: #404040; margin-top: 2px; }

  .grid { flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: 1fr 1fr; min-height: 0; }
  article, .index { padding: 14px 18px 10px; border-right: 1px solid #a3a3a3; min-height: 0; overflow: hidden; }
  article:nth-child(3n) { border-right: 0; }
  article:nth-child(-n+3) { border-bottom: 1px solid #a3a3a3; }
  .grid > :nth-child(3n+1) { padding-left: 0; }
  .tag { display: flex; gap: 8px; align-items: center; font: 700 11px Bahnschrift, Arial, sans-serif; letter-spacing: 1.5px; text-transform: uppercase; }
  .tag .desk { background: var(--ink); color: #fff; padding: 2px 6px; }
  .tag .place { color: #525252; }
  .big { font: 700 42px/1.05 Bahnschrift, Arial, sans-serif; color: var(--ink); margin: 10px 0 6px; }
  article h3 { font: 700 21px/1.1 Bahnschrift, Arial, sans-serif; margin-bottom: 7px; }
  article p { font-size: 16px; line-height: 1.4; }
  article p b { color: var(--ink); }

  .index { background: #171717; color: #f6f1e6; border: 0; margin: 10px 0 8px; padding: 16px 20px; }
  .ix-head { font: 700 13px Bahnschrift, Arial, sans-serif; letter-spacing: 3px; text-transform: uppercase; color: #fbbf24; border-bottom: 1px solid #525252; padding-bottom: 8px; margin-bottom: 4px; }
  .index ol { list-style: none; }
  .index li { font-size: 15.5px; padding: 7px 0; border-bottom: 1px solid #3f3f46; display: flex; gap: 12px; }
  .index li:last-child { border-bottom: 0; }
  .index .n { font: 700 15px Bahnschrift, Arial, sans-serif; color: #fbbf24; width: 10px; }

  footer { display: flex; justify-content: space-between; border-top: 3px double #171717; padding-top: 7px; font: 600 12px Bahnschrift, Arial, sans-serif; letter-spacing: 2px; text-transform: uppercase; color: #404040; }
`;

const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>THE WORLD TODAY</title><style>${css}</style></head>
<body>
${masthead()}
${lead()}
<main class="grid">
${news.stories.map(story).join("")}
${index()}
</main>
${footer()}
</body></html>`;

// ---- render ---------------------------------------------------------------

const outDir = join(here, "out");
mkdirSync(outDir, { recursive: true });
const pagePath = join(outDir, "page.html");
writeFileSync(pagePath, html);

const edgeCandidates = [
  process.env.EDGE_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
].filter(Boolean);
const edge = edgeCandidates.find((p) => existsSync(p));
if (!edge) throw new Error("Microsoft Edge not found; set EDGE_PATH");

// Edge's launcher can return before the headless browser has written the file,
// so shoot into a scratch folder and wait until the PNG is complete before copying it.
const profile = mkdtempSync(join(tmpdir(), "wt-edge-"));
const shot = join(profile, "shot.png");
const target = resolve(here, "entry.png");
try {
  execFileSync(edge, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--force-device-scale-factor=1",
    `--user-data-dir=${profile}`,
    "--window-size=1024,1024",
    `--screenshot=${shot}`,
    pathToFileURL(pagePath).href,
  ], { stdio: "ignore" });
  await waitForPng(shot, 30000);
  copyFileSync(shot, target);
} finally {
  // the browser may still hold the profile for a moment; leftovers in tmp are harmless
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
}

// A PNG is complete once its last chunk, IEND, is on disk.
async function waitForPng(path, timeoutMs) {
  const iend = Buffer.from([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (existsSync(path)) {
      const buf = readFileSync(path);
      if (buf.length > 16 && buf.subarray(buf.length - 8).equals(iend)) return;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`screenshot not written within ${timeoutMs} ms`);
}

const size = statSync(target).size;
if (size > 1048576) throw new Error(`entry.png is ${size} bytes, over 1 MiB`);
console.log(`entry.png: ${size} bytes`);
