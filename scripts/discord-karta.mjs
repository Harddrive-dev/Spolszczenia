// Karta do ogłoszeń na Discordzie (#nowe-spolszczenia): obrazek 1024×512 w stylu strony
// (okładka, nazwa gry, autor, zakres, platforma, status, wersja). Rysuje go Chrome bez okna (na GitHubie jest od razu).
// await karta(g, typ, {okladka, pola}) → Buffer z PNG albo null (brak Chrome / błąd – wtedy ogłoszenie idzie w starej formie, z małą okładką).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LOGO = "data:image/png;base64," + fs.readFileSync(path.join(DIR, "karta", "logo-gpp.png")).toString("base64");
const LK = { LoreSpeak: "lorespeak.png", GameReader: "gamereader.png" };
for (const k in LK) { try { LK[k] = "data:image/png;base64," + fs.readFileSync(path.join(DIR, "..", "img", LK[k])).toString("base64"); } catch { delete LK[k]; } }
const CHROME = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(p => p && fs.existsSync(p));

const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ETYK = { nowa: "NOWE W KATALOGU", sp: "NOWE SPOLSZCZENIE", dub: "NOWY DUBBING", zapowiedz: "ZAPOWIEDŹ", aktualizacja: "AKTUALIZACJA", test: "TEST OGŁOSZEŃ" };
const KOLOR = { nowa: "#a95dfb", sp: "#a95dfb", dub: "#e8905f", zapowiedz: "#6fa8dc", aktualizacja: "#4fb3ff", test: "#e8905f" };

// (30.12) nowa pozycja, której nie da się jeszcze pobrać = „Zapowiedź” – ta sama zasada co plakietka na stronie (nieGot w index.html i gry.mjs)
export const nieGot = s => /^(W trakcie|Korekta|Testy|Zapowiedź|Premiera)$/.test(s.status || "") && !/^https:\/\/(cdn|pliki)\.grypopolsku\.pl\//.test(s.link || "");
// gra z kilkoma spolszczeniami jest zapowiedzią tylko wtedy, gdy żadnego nie da się pobrać
export const zapowiedz = g => [g, ...(g.spolszczenia || []).filter(Boolean)].every(nieGot);

export function kartaHtml(g, typ, o = {}) {
  const pola = (o.pola || []).filter(p => p.value && p.value !== "—").slice(0, 6);
  // 12.12: wszystko większe – na telefonie Discord pokazuje kartę ok. 3× mniejszą (najmniejszy tekst ≥ 22 px)
  const okl = o.okladka || "";
  const nazwa = String(g.game || "");
  const fs1 = nazwa.length > 46 ? 42 : nazwa.length > 18 ? 52 : 74;   // 2 linijki nazwy + 2 rzędy kafelków muszą się zmieścić
  const linie = 2; // dużo kafelków = tytuł najwyżej w 2 linijkach, żeby nic na siebie nie wjechało
  const kol = KOLOR[typ] || "#a95dfb";
  const gatunek = g.genre ? `<span class=gat>${esc(g.genre)}</span>` : "";
  // kafelek „Lektor” = logo LoreSpeak / GameReader zamiast samego napisu (gdy logo się nie wczyta – napis)
  const lkB = v => { const n = String(v).split(" + "); return n.every(x => LK[x]) ? `<b class="lk${n.length > 1 ? " dw" : ""}">${n.map(x => `<img src="${LK[x]}" alt="${esc(x)}">`).join("")}</b>` : `<b>${esc(String(v).slice(0, 60))}</b>`; };
  const kafle = pola.map(p => `<div class="k${p.name === "Lektor" ? " kl" : ""}"><i>${esc(p.name)}</i>${p.name === "Lektor" ? lkB(p.value) : `<b>${esc(String(p.value).slice(0, 60))}</b>`}</div>`).join("");
  return `<!doctype html><html><head><meta charset=utf-8>
<link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;800&display=block">
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1024px;height:512px;overflow:hidden;background:#15141c}
body{font-family:Inter,"Inter Display",sans-serif;color:#f4efe6;position:relative}
.tlo{position:absolute;inset:-40px;background:${okl ? `url("${esc(okl)}") center/cover` : "none"};filter:blur(28px) saturate(1.2);opacity:.35}
.cien{position:absolute;inset:0;background:
 linear-gradient(90deg,rgba(21,20,28,.55) 0%,rgba(21,20,28,.88) 38%,rgba(21,20,28,.96) 100%),
 radial-gradient(520px 430px at 100% 0%,rgba(37,70,128,.85),rgba(37,70,128,0) 72%),
 radial-gradient(420px 340px at 0% 100%,rgba(70,40,108,.9),rgba(70,40,108,0) 75%)}
.ramka{position:absolute;inset:14px;border:2px solid ${kol}73;border-radius:22px}
.okl{position:absolute;left:48px;top:56px;width:267px;height:400px;border-radius:14px;background:#1d1b26 ${okl ? `url("${esc(okl)}") center/cover` : ""};
 box-shadow:0 0 0 3px ${kol}cc,0 18px 50px rgba(0,0,0,.6),0 0 60px ${kol}55}
.okl.brak{display:flex;align-items:center;justify-content:center;font-size:90px;font-weight:800;color:${kol}}
.prawa{position:absolute;left:350px;right:40px;top:40px;bottom:42px;display:flex;flex-direction:column}
.logo{width:310px;height:70px;background:url(${LOGO}) no-repeat;transform:scale(.72);transform-origin:0 0;mix-blend-mode:lighten;margin-bottom:-18px;flex:none}
.gora{display:flex;align-items:center;gap:12px;margin-top:6px;flex:none}
.ety{background:${kol};color:#1d0e33;font-weight:800;letter-spacing:2px;border-radius:10px;padding:7px 16px;font-size:26px}
h1{font-weight:800;letter-spacing:-1px;line-height:1.04;margin-top:12px;font-size:${fs1}px;display:-webkit-box;-webkit-line-clamp:${linie};flex:none;padding-bottom:5px;-webkit-box-orient:vertical;overflow:hidden}
.gat{color:#b781ff;font-weight:800;font-size:26px;letter-spacing:1.8px;text-transform:uppercase;border:2px solid #b781ff99;border-radius:10px;padding:5px 14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px}
.kafle{display:flex;flex-wrap:wrap;gap:10px;margin-top:auto;padding-top:12px;flex:none}
.k{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:7px 16px;max-width:100%}
.k i{display:block;font-style:normal;font-size:20px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#b781ff;margin-bottom:3px}
.k b{display:block;font-size:35px;font-weight:800;color:#f4efe6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:600px}
.k.kl{border-color:#8e5cd9;background:rgba(142,92,217,.16)}
.k b.lk{display:flex;align-items:center;gap:14px;height:42px}
.k b.lk img{height:34px;width:auto;display:block}
.k b.lk.dw{gap:10px}.k b.lk.dw img{height:26px}
.kafle.du{gap:8px}.kafle.du .k{padding:6px 13px}.kafle.du .k b{font-size:30px}.kafle.du .k b.lk{height:36px}
</style></head><body><div class=tlo></div><div class=cien></div><div class=ramka></div>
<div class="okl${okl ? "" : " brak"}">${okl ? "" : esc(nazwa.slice(0, 1).toUpperCase())}</div>
<div class=prawa><div class=logo></div><div class=gora><div class=ety>${esc(ETYK[typ] || "NOWOŚĆ")}</div>${gatunek}</div><h1>${esc(nazwa)}</h1><div class="kafle${pola.length > 4 ? " du" : ""}">${kafle}</div></div>
<script>
// 14.12: nazwa w 2 linijkach + 2 rzędy kafelków nie mieściły się (Wuthering Waves – etykieta wjechała na logo) → zmniejszamy nazwę, aż wszystko się zmieści
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  const p = document.querySelector(".prawa"), h = document.querySelector("h1");
  let r = parseFloat(getComputedStyle(h).fontSize);
  while (p.scrollHeight > p.clientHeight + 1 && r > 34) { r -= 2; h.style.fontSize = r + "px"; }
});
</script></body></html>`;
}

// okładka pobierana wcześniej i wklejana do karty (gdy się nie pobierze – zamiast niej pierwsza litera nazwy, nie pusta ramka)
async function okladkaData(u) {
  if (!u) return "";
  if (!/^https?:/i.test(u)) return u;
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(15000) });
    if (!r.ok) return "";
    const typ = r.headers.get("content-type") || "image/webp";
    if (!/^image\//.test(typ)) return "";
    return `data:${typ};base64,` + Buffer.from(await r.arrayBuffer()).toString("base64");
  } catch { return ""; }
}

export async function karta(g, typ, o = {}) {
  if (!CHROME || process.env.DISCORD_KARTY === "0") return null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karta-"));
  try {
    const html = path.join(tmp, "k.html"), png = path.join(tmp, "k.png");
    fs.writeFileSync(html, kartaHtml(g, typ, { ...o, okladka: await okladkaData(o.okladka) }));
    execFileSync(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
      "--window-size=1024,512", "--virtual-time-budget=8000", "--screenshot=" + png, "file://" + html], { stdio: "ignore", timeout: 45000 });
    const b = fs.readFileSync(png);
    return b.length > 5000 ? b : null;
  } catch (e) {
    console.log("Karta Discord – nie udało się narysować:", g.game, String(e.message || e).slice(0, 120));
    return null;
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
