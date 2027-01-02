// (2.01.2027) „Tydzień z twórcą”: co niedzielę o 18:00 zmienia się bohater tygodnia. Kolejka: dane/event.json (od, do, typ, kto), najwcześniejszy pierwszy.
//   typ „tworca” – kto = nick albo lista nicków; „lektor” – kto = LoreSpeak albo GameReader; „gatunek” – kto = gatunek z katalogu (np. Horror).
//   Można dopisać: nazwa (napis na znaczku), napis (mała linijka nad nazwą), logo (https), link (dokąd prowadzi znaczek).
// Używa tego cf-buduj.mjs: gry trafiają do index.html (ściana okładek i znaczek za „Szukaj”) i do dane/event-gry.json (bot na Discordzie). Start i koniec liczy przeglądarka, nie automat.
import fs from "node:fs";
import { PLIK_STRON } from "./tworcy.mjs";
const czytaj = (p, d) => { try { return JSON.parse(fs.readFileSync(p, "utf8")) } catch { return d } };
const slug = (t) => String(t).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const adres = (g) => (g.osobna && g.id ? g.id : slug(g.game));   // jak pslug() w gry.mjs
const osoby = (g) => [g.author, ...(g.tworcy || [])].flatMap((t) => String(t || "").split(/\s*[,/&+]\s*|\s+i\s+/)).map(slug);
const PASUJE = {
  tworca: (g, k) => osoby(g).some((o) => o && k.includes(o)),
  lektor: (g, k) => (k.includes("lorespeak") && !!g.lore) || (k.includes("gamereader") && !!g.gamereader),
  gatunek: (g, k) => String(g.genre || "").split(/[,/]/).some((x) => k.includes(slug(x))),
};
const NAPIS = { tworca: "Trwa tydzień z", lektor: "Trwa tydzień z lektorem", gatunek: "Gatunek tygodnia" };

// Bieżący event i następny, jeśli zaczyna się za mniej niż 2 dni. Zły wpis = ostrzeżenie i pominięcie, strona buduje się dalej.
export function eventy(teraz = Date.now(), lista = czytaj("dane/event.json", []), gry = czytaj("spolszczenia.json", [])) {
  const S = czytaj(PLIK_STRON, {}), w = [];
  for (const e of Array.isArray(lista) ? lista : []) {
    const od = Date.parse(e?.od), koniec = Date.parse(e?.do), kto = [e?.kto].flat().filter(Boolean), k = kto.map(slug), f = PASUJE[e?.typ];
    const zle = (t) => console.log(`::warning title=Tydzień z twórcą::${kto.join(", ") || "?"} (${e?.od}): ${t}`);
    if (!(od < koniec) || !f || !k.length) { zle("zły wpis w dane/event.json"); continue }
    if (koniec <= teraz) continue;
    // bez gier, których spolszczenia jeszcze nie ma, i bez gry dla dorosłych – tak samo jak na ścianie okładek
    const g = gry.filter((x) => x?.game && /^https:/.test(x.img || "") && x.status !== "W trakcie" && x.status !== "Zapowiedź" && !/^The Yakyuuken Special/.test(x.game) && f(x, k)).map((x) => [adres(x), x.img]);
    if (!g.length) { zle("brak gier w katalogu"); continue }
    const jeden = e.typ === "tworca" && k.length === 1;
    w.push({ od, do: koniec, typ: e.typ, nazwa: e.nazwa || kto.join(" i "), napis: e.napis || NAPIS[e.typ], logo: e.logo || (jeden && S[k[0]]?.logo) || "",
      link: e.link || (jeden && fs.existsSync(`tworca/${k[0]}/index.html`) ? `/tworca/${k[0]}/` : ""), gry: g });
  }
  w.sort((a, b) => a.od - b.od);
  return w.filter((e, i) => !i || e.od - teraz < 2 * 864e5).slice(0, 2);
}
