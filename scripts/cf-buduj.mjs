// (30.12) Składa gotową stronę dla Cloudflare Pages w folderze _site/ (uruchamia .github/workflows/cloudflare.yml).
// Bierze to samo, co dziś podaje GitHub Pages, bez plików automatu, i dokłada dwa pliki Cloudflare: _headers i _redirects.
// Lokalnie: node scripts/cf-buduj.mjs && npx wrangler pages dev _site
import fs from "node:fs";
import path from "node:path";

const OUT = "_site";
// dane/ zostaje: bot Discord na VPS czyta z żywej strony /dane/zwiastuny-kanaly.json
const POMIN = new Set([OUT, ".git", ".github", ".gitignore", ".wrangler", "node_modules", "scripts", "do-r2", "README.md", "CNAME"]);
const LIMIT_PLIKOW = 20000, LIMIT_MB = 25;   // plan darmowy Cloudflare Pages

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const n of fs.readdirSync(".")) if (!POMIN.has(n)) fs.cpSync(n, path.join(OUT, n), { recursive: true });

// Stare adresy gier: automat robi stronę z meta refresh, tu dostają prawdziwe przekierowanie 301
const przek = [];
for (const s of fs.readdirSync("gra")) {
  const p = path.join("gra", s, "index.html");
  if (!fs.existsSync(p)) continue;
  const m = fs.readFileSync(p, "utf8").slice(0, 1500).match(/http-equiv="refresh" content="0;url=https:\/\/grypopolsku\.pl(\/[^"]*)"/);
  if (m) przek.push(`/gra/${s}/ ${m[1]} 301`, `/gra/${s} ${m[1]} 301`);
}
fs.writeFileSync(path.join(OUT, "_redirects"), przek.join("\n") + "\n");

// HTML i dane: przeglądarka zawsze pyta o nową wersję (na GitHubie stara wisiała do 10 min).
// Skrypty i style: 10 min, jak dotąd. Biblioteki mają numer wersji w adresie, więc mogą leżeć rok.
const naglowki = `/*.js
  Cache-Control: public, max-age=600
/*.css
  Cache-Control: public, max-age=600
/lib/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
/czcionki/*
  Cache-Control: public, max-age=604800
/img/*
  Cache-Control: public, max-age=86400
https://:projekt.pages.dev/*
  X-Robots-Tag: noindex
https://:wersja.:projekt.pages.dev/*
  X-Robots-Tag: noindex
`;
fs.writeFileSync(path.join(OUT, "_headers"), naglowki);

let ile = 0, bajty = 0;
const zle = [];
(function licz(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { licz(p); continue }
    const b = fs.statSync(p).size;
    ile++; bajty += b;
    if (b > LIMIT_MB * 1048576) zle.push(p);
  }
})(OUT);
console.log(`Pliki: ${ile} z ${LIMIT_PLIKOW}, razem ${(bajty / 1048576).toFixed(0)} MB, przekierowania: ${przek.length}`);
if (!fs.existsSync(path.join(OUT, "index.html")) || !fs.existsSync(path.join(OUT, "404.html")) || ile < 1000) { console.error("Brakuje plików strony – nie wysyłam."); process.exit(1) }
if (ile > LIMIT_PLIKOW || zle.length) { console.error("Ponad limit Cloudflare:", ile, zle.join(", ")); process.exit(1) }
