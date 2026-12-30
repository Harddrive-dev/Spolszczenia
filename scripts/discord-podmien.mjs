// Ręcznie (workflow discord-podmien.yml): stare ogłoszenia automatu na #nowe-spolszczenia dostają AKTUALNĄ kartę (discord-karta.mjs).
// Edytuje tylko wiadomości naszego webhooka (edycja nikogo nie powiadamia).
// 11.12: pierwsza podmiana (pola → karty, 176/176). 12.12: karty z większymi napisami (czytelne na telefonie).
// Dane: z katalogu (spolszczenia.json) po adresie gry z linku; przy „Nowe spolszczenie / dubbing” autor ze starego opisu ogłoszenia,
// przy „Aktualizacja” wersja ze starego opisu („a → b”). Gry, której już nie ma w katalogu, nie ruszamy.
// Podmienia wszystkie ogłoszenia z rozpoznanym typem (także te z kartą z 11.12). Obrazek o nazwie z WERSJA (np. k2-karta0.png) = już nowa karta → pomijany (można puścić drugi raz).
// Potrzebne: DISCORD_WEBHOOK i DISCORD_BOT_TOKEN (bot musi widzieć kanał – czytanie historii).
// DRY=1 (domyślnie) – nic nie zmienia, tylko liczy i rysuje 3 pierwsze karty do folderu KARTY_DIR (jeśli podany).
import fs from "node:fs";
import { karta } from "./discord-karta.mjs";

const HOOK = (process.env.DISCORD_WEBHOOK || "").replace(/\?.*$/, "");
const BOT = process.env.DISCORD_BOT_TOKEN || "";
const DRY = process.env.DRY !== "0";
const API = process.env.DISCORD_API || "https://discord.com/api/v10";
const COLORS = { nowa: 0xa95dfb, sp: 0xa95dfb, dub: 0xe8905f, aktualizacja: 0x4fb3ff, test: 0xe8905f };
const TYPY = [["🆕 Nowe w katalogu:", "nowa"], ["🆕 Nowe spolszczenie:", "sp"], ["🎭 Nowy dubbing:", "dub"], ["🔄 Aktualizacja:", "aktualizacja"], ["🧪 Test ogłoszeń:", "test"]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const slug = t => String(t).toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const SITE = "https://grypopolsku.pl";
const img = u => (/^https?:\/\//i.test(u || "") ? u : /^img\//.test(u || "") ? SITE + "/" + u : "");
// te same pola co gameEmbed() w discord.mjs
const authors = g => [g.author, ...(g.spolszczenia || []).map(x => x && x.author)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
const kind = g => (g.pl === "of" ? "Oficjalna PL" : g.type || "Napisy");
function pola(g) {
  const f = [];
  const au = authors(g);
  if (au.length) f.push({ name: "Autor", value: au.join(", ").slice(0, 200) });
  f.push({ name: "Zakres", value: kind(g) });
  const lk = [/^https?:\/\//.test(g.lore || "") ? "LoreSpeak" : "", /^https?:\/\//.test(g.gamereader || "") ? "GameReader" : ""].filter(Boolean);
  if (lk.length) f.push({ name: "Lektor", value: lk.join(" + ") });
  if (g.status && g.pl !== "of") f.push({ name: "Status", value: g.status + ((g.status === "W trakcie" || g.status === "Korekta") && g.prog ? ` (${g.prog}%)` : "") });
  if (g.ver && g.ver !== "—") f.push({ name: "Wersja", value: String(g.ver).slice(0, 40) });
  if (g.platform) f.push({ name: "Platforma", value: String(g.platform).slice(0, 80) });
  return f;
}

if (!HOOK) { console.log("Brak sekretu DISCORD_WEBHOOK."); process.exit(1); }
if (!BOT) { console.log("Brak sekretu DISCORD_BOT_TOKEN – bez bota nie da się odczytać starych wiadomości z kanału."); process.exit(1); }

async function api(url, opt = {}, proby = 5) {
  for (let i = 0; i < proby; i++) {
    const r = await fetch(url, opt);
    if (r.status === 429) { const j = await r.json().catch(() => ({})); await sleep(((j.retry_after || 2) + 0.5) * 1000); continue; }
    return r;
  }
  throw new Error("Discord: ciągle limit 429");
}

const wh = await (await api(HOOK)).json();
if (!wh.channel_id) { console.log("Nie udało się odczytać webhooka:", JSON.stringify(wh).slice(0, 200)); process.exit(1); }
console.log(`Kanał ${wh.channel_id}, webhook ${wh.id}`);

const katalog = JSON.parse(fs.readFileSync("spolszczenia.json", "utf8"));
const poAdresie = new Map(katalog.map(g => [g.osobna && g.id ? g.id : slug(g.game || ""), g]));

// cała historia kanału, od najnowszych
const wiad = [];
for (let before = ""; ;) {
  const r = await api(`${API}/channels/${wh.channel_id}/messages?limit=100${before ? "&before=" + before : ""}`, { headers: { Authorization: "Bot " + BOT } });
  if (!r.ok) { console.log("Czytanie kanału:", r.status, (await r.text()).slice(0, 200)); process.exit(1); }
  const j = await r.json();
  if (!j.length) break;
  wiad.push(...j);
  before = j[j.length - 1].id;
  await sleep(400);
}
console.log(`Wiadomości na kanale: ${wiad.length}`);

// Bot bez uprawnienia „Message Content” widzi puste ramki – pełną treść naszych ogłoszeń czytamy przez webhook.
for (const m of wiad) {
  if (m.webhook_id !== wh.id || (m.embeds || []).length) continue;
  const r = await api(`${HOOK}/messages/${m.id}`);
  if (r.ok) { const pel = await r.json(); m.embeds = pel.embeds || []; m.content = pel.content; }
  await sleep(250);
}
const WERSJA = "k5";   // zmienić przy następnej zmianie wyglądu karty
const juzNowa = e => e.image && new RegExp(WERSJA + "-karta\\d+\\.png").test(e.image.url || "");
// GRY="adres1,adres2" (adresy z /gra/<adres>/) = podmień tylko ogłoszenia tych gier (18.12: Talos Principle 2 – kafelek Lektor)
const TYLKO = new Set(String(process.env.GRY || "").split(",").map(x => x.trim()).filter(Boolean));
const adrE = e => (/\/gra\/([^/]+)\//.exec(e.url || "") || [])[1];
const doPodmiany = wiad.filter(m => m.webhook_id === wh.id && (m.embeds || []).some(e => TYPY.some(([p]) => (e.title || "").startsWith(p)) && !juzNowa(e) && (!TYLKO.size || TYLKO.has(adrE(e)))));
// USUN=1 (tylko razem z GRY) – zamiast podmieniać, usuwa ogłoszenia tych gier (30.12: Submerged – zapowiedź ogłoszona jako „Nowe w katalogu”).
// Tylko wiadomości z jedną grą i typu „Nowe w katalogu”; aktualizacje i ogłoszenia gotowych spolszczeń zostają.
if (process.env.USUN === "1") {
  if (!TYLKO.size) { console.log("USUN wymaga podania gier (GRY)."); process.exit(1); }
  const lista = wiad.filter(m => m.webhook_id === wh.id && (m.embeds || []).length === 1 && (m.embeds[0].title || "").startsWith("🆕 Nowe w katalogu:") && TYLKO.has(adrE(m.embeds[0])));
  for (const m of lista) {
    console.log(`${DRY ? "PRÓBA – do usunięcia" : "Usuwam"}: ${m.id} ${m.timestamp} ${m.embeds[0].title}`);
    if (DRY) continue;
    const r = await api(`${HOOK}/messages/${m.id}`, { method: "DELETE" });
    console.log(r.ok ? "  usunięte" : `  błąd ${r.status}`);
    await sleep(1200);
  }
  console.log(`Ogłoszeń do usunięcia: ${lista.length}`);
  process.exit(0);
}
console.log(`Ogłoszeń do podmiany: ${doPodmiany.length}`);

let ok = 0, bez = 0, bl = 0, rys = 0, brakGry = 0;
for (const m of doPodmiany.reverse()) {   // od najstarszych
  const files = [];
  const embeds = [];
  let zmiana = false;
  for (const [i, e] of (m.embeds || []).entries()) {
    const typ = (TYPY.find(([p]) => (e.title || "").startsWith(p)) || [])[1];
    const r = { title: e.title, url: e.url, color: e.color, description: e.description, footer: e.footer && { text: e.footer.text } };
    if (e.image) r.image = { url: e.image.url };
    if (e.thumbnail) r.thumbnail = { url: e.thumbnail.url };
    if (e.fields) r.fields = e.fields.map(f => ({ name: f.name, value: f.value, inline: f.inline }));
    const adr = (/\/gra\/([^/]+)\//.exec(e.url || "") || [])[1];
    const g0 = adr && poAdresie.get(adr);
    if (!typ || juzNowa(e) || !g0) { if (typ && !g0) brakGry++; embeds.push(r); continue; }
    // opis ogłoszenia (np. „Nowa wersja: **1.0 → 1.1**”) zostaje bez zmian
    const extra = String(e.description || "").split("\n\n")[0].trim();
    let g = { ...g0, game: (e.title || "").replace(/^[^:]*:\s*/, "") || g0.game };
    if (typ === "sp" || typ === "dub") {
      const au = (/od \*\*(.+?)\*\*/.exec(extra) || [])[1];
      const s = (g0.spolszczenia || []).find(x => x && au && x.author === au);
      if (au) g = { ...g, author: au, spolszczenia: [], type: s ? s.type : typ === "dub" ? "Dubbing" : g.type, status: s ? s.status : g.status, ver: s ? s.ver : "", prog: s ? s.prog : undefined, pl: undefined };
    }
    if (typ === "aktualizacja") { const w = (/→\s*([^*\s]+)\*\*/.exec(extra) || [])[1]; if (w) g.ver = w; }
    const p = pola(g);
    const b = DRY && rys >= 3 ? Buffer.alloc(6000) : await karta(g, typ, { okladka: img(g0.img) || (e.thumbnail && e.thumbnail.url) || "", pola: p });
    if (DRY && rys < 3 && b && process.env.KARTY_DIR) fs.writeFileSync(`${process.env.KARTY_DIR}/${m.id}-${i}.png`, b);
    rys++;
    if (!b) { bez++; embeds.push(r); continue; }
    const n = `${WERSJA}-karta${i}.png`;
    files.push([n, b]);
    r.image = { url: "attachment://" + n };
    r.color = COLORS[typ] ?? r.color;
    if (extra) r.description = extra; else delete r.description;
    delete r.fields; delete r.thumbnail;
    embeds.push(r);
    zmiana = true;
  }
  if (!zmiana) continue;
  if (DRY) { ok++; if (ok <= 3) console.log("Przykład:", JSON.stringify(embeds).slice(0, 600)); continue; }
  const fd = new FormData();
  fd.append("payload_json", JSON.stringify({ embeds, attachments: files.map(([n], i) => ({ id: i, filename: n })) }));
  files.forEach(([n, b], i) => fd.append(`files[${i}]`, new Blob([b], { type: "image/png" }), n));
  const r = await api(`${HOOK}/messages/${m.id}`, { method: "PATCH", body: fd });
  if (r.ok) ok++; else { bl++; console.log("Edycja", m.id, r.status, (await r.text()).slice(0, 200)); }
  await sleep(1200);
}
console.log(`${DRY ? "PRÓBA (nic nie zmienione) – " : ""}podmienione wiadomości: ${ok}, karty nienarysowane: ${bez}, gry spoza katalogu (bez zmian): ${brakGry}, błędy: ${bl}`);
