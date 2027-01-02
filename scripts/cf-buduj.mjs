// (30.12) Składa gotową stronę dla Cloudflare Pages w folderze _site/ (uruchamia .github/workflows/cloudflare.yml).
// Bierze to samo, co dziś podaje GitHub Pages, bez plików automatu, i dokłada dwa pliki Cloudflare: _headers i _redirects.
// Lokalnie: node scripts/cf-buduj.mjs && npx wrangler pages dev _site
import fs from "node:fs";
import path from "node:path";
import { eventy } from "./event.mjs";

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

// ---- (30.12) Prawdziwe adresy widoków: /oceny/ zamiast /#/oceny ----
// Kod strony (gpTR w index.html) umie oba sposoby. Tu włączamy nowe adresy: na podglądach (gałąź podglad/…) zawsze, na żywo dopiero, gdy NA_ZYWO = true.
// Powrót do starych: NA_ZYWO = false (nowe adresy zapisane przez ludzi dalej działają, 404.html kieruje je na /#/…).
const NA_ZYWO = true;
const TRASY = NA_ZYWO || process.argv.includes("--trasy") || /^podglad\//.test(process.env.GITHUB_REF_NAME || "");
const DOM = "https://grypopolsku.pl";
// Publiczne = do Google (tytuł taki sam jak w enterView w index.html). Reszta: konta, profile graczy, panele – działa z linku, ale nie dla wyszukiwarek.
const PUBLICZNE = {
  glosowanie: ["Głosowanie na grę tygodnia – GryPoPolsku.pl", "Która gra ze spolszczeniem zasługuje na tytuł gry tygodnia? Zobacz aktualny ranking i oddaj głos, nowe głosowanie rusza w każdy poniedziałek."],
  oceny: ["Oceny spolszczeń – GryPoPolsku.pl", "Oceny spolszczeń gier od graczy: które tłumaczenia są najlepsze, co ostatnio oceniono i które przekłady czekają na pierwszą ocenę."],
  nowosci: ["Nowości i aktualizacje – GryPoPolsku.pl", "Najnowsze spolszczenia gier i aktualizacje tłumaczeń, ułożone według daty dodania."],
  dodaj: ["Dodaj spolszczenie – GryPoPolsku.pl", "Znasz spolszczenie, którego brakuje w katalogu? Zgłoś grę albo poprawkę, sprawdzimy ją i dodamy do GryPoPolsku.pl."],
};
const UKRYTE = ["ranking", "lektor", "ulubione", "steam", "konto", "profil", "panel", "pulpit", "zgloszenia", "moderacja", "moderatorzy", "linki", "newsy", "wpisy", "stan-konta", "polacz", "statystyki"];
const WIDOKI = [...Object.keys(PUBLICZNE), ...UKRYTE];
const blad = (t) => { console.error("Adresy widoków: " + t); process.exit(1) };
const raz = (s, a, b) => { const c = s.split(a); if (c.length !== 2) blad(`„${String(a).slice(0, 80)}” jest w index.html ${c.length - 1} razy, ma być 1`); return c.join(b) };
const esc = (t) => t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const ustaw = (s, re, w) => { if (!re.test(s)) blad("w index.html nie ma " + re); return s.replace(re, (_, p, k) => p + w + k) };
// (2.01.2027) „Tydzień z twórcą”: gry i znaczek wpisane od razu w stronę główną, żeby były od pierwszej klatki
{
  let E = [];
  try { E = eventy() } catch (e) { console.log("::warning title=Tydzień z twórcą::" + (e?.message || e)) }
  const G = path.join(OUT, "index.html");
  fs.writeFileSync(G, raz(fs.readFileSync(G, "utf8"), "var EVN=[];", "var EVN=" + JSON.stringify(E).replace(/</g, "\\u003c") + ";"));
  fs.writeFileSync(path.join(OUT, "dane", "event-gry.json"), JSON.stringify(E));
  console.log("Tydzień z twórcą: " + (E.map((e) => `${e.nazwa}, ${e.gry.length} gier, od ${new Date(e.od).toISOString()}`).join(" | ") || "nic w kolejce"));
}
if (TRASY) {
  const LISTA = [...WIDOKI, "dyskusje", "ostatnie-komentarze"].join("|");
  // linki w gotowych stronach i skryptach: /#/oceny → /oceny/ (w plikach w repo zostają po staremu, bo działają na obu hostingach)
  const link = (s) => s.replace(new RegExp(`/#/(${LISTA})(["'?/])`, "g"), (_, w, z) => `/${w}/${z === "/" ? "" : z}`);
  let zmienione = 0;
  (function idz(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== "lib") idz(p); continue }
      if (!/\.(html|js|css)$/.test(e.name)) continue;   // css: nowy.css rozpoznaje „Dodaj spolszczenie” po adresie
      const s = fs.readFileSync(p, "utf8"), n = link(s);
      if (n !== s) { fs.writeFileSync(p, n); zmienione++ }
    }
  })(OUT);
  const G = path.join(OUT, "index.html");
  let glowna = fs.readFileSync(G, "utf8").replace(new RegExp(`href="#/(${LISTA})(["?/])`, "g"), (_, w, z) => `href="/${w}/${z === "/" ? "" : z}`);
  glowna = raz(glowna, "window.gpTR=0;", "window.gpTR=1;");
  const W = /W=\/\^\\\/\(([a-z|-]+)\)/.exec(glowna);
  if (!W || W[1].split("|").sort().join() !== LISTA.split("|").sort().join()) blad("lista widoków w index.html (W) różni się od WIDOKI tutaj");
  fs.writeFileSync(G, glowna);
  const tytul = /<title>([^<]*)<\/title>/.exec(glowna)[1];
  const wspolna = raz(glowna, "homeTitle=document.title", "homeTitle=" + JSON.stringify(tytul));   // po powrocie na główną tytuł karty jest z głównej
  const ukryta = ustaw(wspolna, /(<meta name="robots" content=")[^"]*(")/, "noindex,follow").replace(/<link rel="canonical"[^>]*>\n?/, "");
  for (const w of WIDOKI) {
    let s = ukryta;
    if (PUBLICZNE[w]) {
      const [t, o] = PUBLICZNE[w].map(esc), u = `${DOM}/${w}/`;
      if (!glowna.includes(`"${PUBLICZNE[w][0]}"`)) console.log(`::warning title=Adresy widoków::Tytuł „${PUBLICZNE[w][0]}” nie zgadza się z enterView w index.html – popraw PUBLICZNE w scripts/cf-buduj.mjs`);
      s = ustaw(wspolna, /(<title>)[^<]*(<\/title>)/, t);
      for (const [re, v] of [[/(<meta name="description" content=")[^"]*(")/, o], [/(<link rel="canonical" href=")[^"]*(")/, u], [/(<meta property="og:url" content=")[^"]*(")/, u],
        [/(<meta property="og:title" content=")[^"]*(")/, t], [/(<meta property="og:description" content=")[^"]*(")/, o], [/(<meta name="twitter:title" content=")[^"]*(")/, t], [/(<meta name="twitter:description" content=")[^"]*(")/, o]]) s = ustaw(s, re, v);
    }
    if (fs.existsSync(path.join(OUT, w))) blad(`w repo jest już folder ${w}/`);
    fs.mkdirSync(path.join(OUT, w));
    fs.writeFileSync(path.join(OUT, w, "index.html"), s);
  }
  // adresy z dalszym ciągiem (nick, numer rozmowy, zakładka) dostają tę samą stronę, resztę robi skrypt
  for (const w of ["profil", "moderacja", "panel", "polacz"]) przek.push(`/${w}/* /${w}/ 200`);
  przek.push("/dodaj/dev /dodaj/ 200", "/dodaj/dev/ /dodaj/ 200");
  for (const w of ["dyskusje", "ostatnie-komentarze"]) przek.push(`/${w} /tawerna/ 301`, `/${w}/ /tawerna/ 301`);
  const M = path.join(OUT, "sitemap.xml");
  fs.writeFileSync(M, raz(fs.readFileSync(M, "utf8"), "</urlset>", Object.keys(PUBLICZNE).map((w) => `<url><loc>${DOM}/${w}/</loc></url>\n`).join("") + "</urlset>"));
  console.log(`Prawdziwe adresy: ${WIDOKI.length} widoków, linki poprawione w ${zmienione} plikach`);
}
fs.writeFileSync(path.join(OUT, "_redirects"), przek.join("\n") + "\n");

// ---- (1.01.2027) Szybsze otwieranie stron: nagłówek Speculation-Rules ----
// Przeglądarka pobiera samą stronę (HTML, ok. 15 KB) trochę wcześniej: gry i newsy po ok. 0,2 s z myszą na linku, resztę w chwili wciśnięcia. Sama decyduje, ile naraz, i nie robi tego przy oszczędzaniu danych lub baterii.
// Tylko „prefetch”: skrypty pobranej strony ruszają dopiero po wejściu, więc odwiedziny liczą się jak dotąd („prerender” liczyłby strony, na które nikt nie wszedł).
// Główna (ok. 300 KB) tylko przy wciśnięciu i tylko spoza niej: jej widoki i Tawerna przełączają się bez wczytywania. Wyłączenie: SZYBCIEJ = false.
const SZYBCIEJ = true;
let szybciej = "";
if (SZYBCIEJ) {
  const bez = [{ not: { selector_matches: "a[target=_blank], a[download]" } }], regula = (adresy, eagerness) => ({ where: { and: [{ href_matches: adresy }, ...bez] }, eagerness });
  const lekkie = regula(["/gra/*", "/aktualnosci/*", "/platforma/*", "/tworca/*"], "moderate"), tawerna = regula(["/tawerna/*", "/okazje/"], "conservative"), glowna = regula(["/", ...(TRASY ? WIDOKI.map((w) => `/${w}/*`) : [])], "conservative");
  const PLIKI = { glowna: [lekkie, tawerna], tawerna: [lekkie, glowna], strona: [lekkie, tawerna, glowna] };
  const GDZIE = { glowna: ["/", ...(TRASY ? WIDOKI.map((w) => `/${w}/*`) : [])], tawerna: ["/tawerna/*", "/okazje/*"], strona: ["/gra/*", "/aktualnosci/*", "/platforma/*", "/tworca/*", "/archiwum/*"] };
  for (const [n, r] of Object.entries(PLIKI)) {
    fs.writeFileSync(path.join(OUT, `szybciej-${n}.json`), JSON.stringify({ prefetch: r }));
    szybciej += `/szybciej-${n}.json\n  ! Content-Type\n  Content-Type: application/speculationrules+json\n  Cache-Control: public, max-age=3600\n`;
    for (const u of GDZIE[n]) szybciej += `${u}\n  Speculation-Rules: "/szybciej-${n}.json"\n`;
  }
}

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
${szybciej}`;
if (naglowki.split("\n").filter((l) => l && l[0] !== " ").length > 100) blad("_headers ma ponad 100 reguł (limit Cloudflare)");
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
