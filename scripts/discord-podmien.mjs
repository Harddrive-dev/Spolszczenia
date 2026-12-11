// Jednorazowo: stare ogłoszenia automatu na kanale z katalogiem (#nowe-spolszczenia) dostają kartę (discord-karta.mjs)
// zamiast pól i małej okładki. Edytuje tylko wiadomości wysłane przez nasz webhook (edycja nikogo nie powiadamia).
// Pola na karcie = pola ze starego ogłoszenia (dane z chwili ogłoszenia); opis i gatunek – z katalogu.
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

if (!HOOK) { console.log("Brak sekretu DISCORD_WEBHOOK."); process.exit(1); }
if (!BOT) { console.log("Brak sekretu DISCORD_BOT_TOKEN – bez bota nie da się odczytać starych wiadomości z kanału."); process.exit(1); }

async function api(url, opt = {}, proby = 5) {
  for (let i = 0; i < proby; i++) {
    const r = await fetch(url, opt.body instanceof FormData ? opt : { ...opt });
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

// Bot bez uprawnienia „Message Content” dostaje wiadomości z pustymi ramkami – pełną treść naszych ogłoszeń
// czytamy więc przez sam webhook (on widzi swoje wiadomości w całości).
const ileWh = {};
for (const m of wiad) ileWh[m.webhook_id || (m.author && m.author.bot ? "bot" : "ludzie")] = (ileWh[m.webhook_id || (m.author && m.author.bot ? "bot" : "ludzie")] || 0) + 1;
console.log("Nadawcy:", JSON.stringify(ileWh));
for (const m of wiad) {
  if (m.webhook_id !== wh.id || (m.embeds || []).length) continue;
  const r = await api(`${HOOK}/messages/${m.id}`);
  if (r.ok) { const pel = await r.json(); m.embeds = pel.embeds || []; m.content = pel.content; }
  await sleep(250);
}
const doPodmiany = wiad.filter(m => m.webhook_id === wh.id && (m.embeds || []).some(e => TYPY.some(([p]) => (e.title || "").startsWith(p)) && !(e.image && /karta\d+\.png/.test(e.image.url || ""))));
console.log(`Ogłoszeń do podmiany: ${doPodmiany.length}`);
if (!doPodmiany.length) console.log("Przykładowe tytuły:", wiad.filter(m => m.webhook_id === wh.id).slice(0, 5).map(m => (m.embeds || []).map(e => e.title).join(" | ") || "(bez ramek)").join(" ; "));

let ok = 0, bez = 0, bl = 0, rys = 0;
for (const m of doPodmiany.reverse()) {   // od najstarszych
  const files = [];
  const embeds = [];
  for (const [i, e] of (m.embeds || []).entries()) {
    const typ = (TYPY.find(([p]) => (e.title || "").startsWith(p)) || [])[1];
    const r = { title: e.title, url: e.url, color: e.color, description: e.description, footer: e.footer && { text: e.footer.text } };
    if (e.image) r.image = { url: e.image.url };
    if (e.thumbnail) r.thumbnail = { url: e.thumbnail.url };
    if (e.fields) r.fields = e.fields.map(f => ({ name: f.name, value: f.value, inline: f.inline }));
    if (!typ) { embeds.push(r); continue; }
    const adr = (/\/gra\/([^/]+)\//.exec(e.url || "") || [])[1];
    const g = poAdresie.get(adr) || {};
    const nazwa = (e.title || "").replace(/^[^:]*:\s*/, "");
    const b = DRY && rys >= 3 ? Buffer.alloc(6000) : await karta({ ...g, game: nazwa || g.game }, typ, { okladka: (e.thumbnail && e.thumbnail.url) || g.img || "", pola: (e.fields || []).map(f => ({ name: f.name, value: f.value })) });
    if (DRY && rys < 3 && b && process.env.KARTY_DIR) fs.writeFileSync(`${process.env.KARTY_DIR}/${m.id}-${i}.png`, b);
    rys++;
    if (!b) { bez++; embeds.push(r); continue; }
    const n = `karta${i}.png`;
    files.push([n, b]);
    r.image = { url: "attachment://" + n };
    r.color = COLORS[typ] ?? r.color;
    delete r.fields; delete r.thumbnail;
    embeds.push(r);
  }
  if (!files.length) continue;
  if (DRY) { ok++; continue; }
  const fd = new FormData();
  fd.append("payload_json", JSON.stringify({ embeds, attachments: files.map(([n], i) => ({ id: i, filename: n })) }));
  files.forEach(([n, b], i) => fd.append(`files[${i}]`, new Blob([b], { type: "image/png" }), n));
  const r = await api(`${HOOK}/messages/${m.id}`, { method: "PATCH", body: fd });
  if (r.ok) ok++; else { bl++; console.log("Edycja", m.id, r.status, (await r.text()).slice(0, 200)); }
  await sleep(1200);
}
console.log(`${DRY ? "PRÓBA (nic nie zmienione) – " : ""}podmienione wiadomości: ${ok}, karty nienarysowane: ${bez}, błędy: ${bl}`);
