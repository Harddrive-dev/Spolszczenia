// (6.12.2026) Zwiastuny gier do Aktualności: automat (sync.yml) co 30 min czyta kanały YouTube z zwiastuny-kanaly.json
// (darmowa lista nowych filmów kanału – feeds/videos.xml, bez klucza i limitów), zostawia same zwiastuny gier
// i dopisuje je do aktualnosci/zwiastuny.json (ostatnie 30 dni, najwyżej 150). Filmów nie pobieramy – na stronie są osadzane z YouTube.
// Błąd jednego kanału nie psuje reszty; plik zmienia się tylko, gdy są nowe zwiastuny (albo dochodzą gatunki – pole gat z IGDB).
import fs from "node:fs";
import {uzupelnijGatunki} from "./igdb-gatunek.mjs";
const OUT="aktualnosci/zwiastuny.json",DNI=30,MAX=150;
const KAN=JSON.parse(fs.readFileSync("dane/zwiastuny-kanaly.json","utf8")).kanaly||[];
let stare=[];try{stare=JSON.parse(fs.readFileSync(OUT,"utf8"))}catch(e){}
const ent=s=>String(s).replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n));
// zwiastun gry: „trailer / teaser / reveal / gameplay / zwiastun”; bez filmów, seriali, transmisji, recenzji
const TAK=/\b(trailer|teaser|reveal|gameplay|zwiastun)\b/i;
const NIE=/\b(movie|film|season|(?<!xbox )series|episode|netflix|hbo|disney\+?|prime video|paramount|official clip|tv spot|podcast|livestream|live stream|reaction|review|recap|explained|interview|unboxing|shorts?)\b|#shorts/i;
// (6.12) tylko zwiastuny GIER (zapowiedź, premiera, rozgrywka) – bez aktualizacji, sezonów, dodatków, nowych postaci, wydarzeń itp. (decyzja właściciela)
const DODATEK=/\b(update|updates|season|dlc|add-?ons?|expansions?|hero|patch|event|collab(?:oration)?|packs?|battle ?pass|saga|anniversary|years of|highlights|pro features|christmas|holiday|free weekend|sale|roadmap|new mode|new map|characters?|skins?|crossover|esports|tournament|championship|showcase)\b/i;
const gry_tylko=t=>TAK.test(t)&&!NIE.test(t)&&!DODATEK.test(t);
// (6.12 wieczorem) IGN wrzuca też zwiastuny seriali i filmów z samym tytułem („Vought Rising - Official Trailer”) – przy kanałach
// z „mieszany”: true sprawdzamy jeszcze opis filmu z listy kanału (media:description); „Xbox Series X|S” to nie serial
const SERIAL=/\b(prime original|prime video|amazon original|netflix|hbo|max original|apple tv\+?|disney\+|peacock|hulu|paramount\+|crunchyroll|tv series|tv show|(?:original|limited|prequel|spinoff|spin-off|live-action|animated|streaming) series|series premiere|season \d+|episodes?|in theaters|in cinemas|starring|box office|feature film|the movie)\b/i;
const serial=o=>SERIAL.test(String(o||"").replace(/xbox series [xs](?:\s*[|/&]\s*[xs])?|xbox series/gi,""));
// (6.12 wieczorem) zwiastuny usunięte ręcznie: zwiastuny-pomin.json {"filmy":["<id filmu>", …]} – nie wracają przy kolejnych przebiegach
let POMIN=new Set();try{POMIN=new Set((JSON.parse(fs.readFileSync("dane/zwiastuny-pomin.json","utf8")).filmy||[]).map(String))}catch(e){}
const gra=t=>t.split(/\s+[-–—|]\s+|:\s+(?=official|launch|gameplay|reveal|announce|teaser|trailer)/i)[0].replace(/\s*\((?:official|trailer)[^)]*\)\s*$/i,"").trim();
const norm=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g,"");
async function kanal(k){
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),20000);
  try{
    // (6.12) kanał podany „uchwytem” (@nazwa) – numer kanału ze strony kanału (link canonical / channelId)
    if(!k.id&&k.uchwyt){const r0=await fetch("https://www.youtube.com/"+encodeURIComponent(k.uchwyt.replace(/^@?/,"@")).replace("%40","@"),{signal:ac.signal,headers:{"User-Agent":"Mozilla/5.0 (GryPoPolsku.pl zwiastuny)","Accept-Language":"en"}});
      const h=await r0.text(),m=/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(h)||/"channelId":"(UC[\w-]{22})"/.exec(h)||/"externalId":"(UC[\w-]{22})"/.exec(h);
      if(!m)throw new Error("nie znaleziono numeru kanału dla "+k.uchwyt);k.id=m[1];console.log("  ",k.uchwyt,"→",k.id)}
    const r=await fetch("https://www.youtube.com/feeds/videos.xml?channel_id="+encodeURIComponent(k.id),{signal:ac.signal,headers:{"User-Agent":"Mozilla/5.0 (GryPoPolsku.pl zwiastuny)"}});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const x=await r.text(),wyn=[];
    for(const m of x.matchAll(/<entry>([\s\S]*?)<\/entry>/g)){
      const e=m[1],id=(/<yt:videoId>([^<]+)</.exec(e)||[])[1],t=ent((/<title>([^<]*)<\/title>/.exec(e)||[])[1]||""),d=(/<published>([^<]+)</.exec(e)||[])[1],l=(/<link rel="alternate" href="([^"]+)"/.exec(e)||[])[1]||"";
      if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id)||!t||!d||/\/shorts\//.test(l))continue;
      if(!gry_tylko(t)||POMIN.has(id))continue;
      if(k.mieszany&&serial(ent((/<media:description>([\s\S]*?)<\/media:description>/.exec(e)||[])[1]||""))){console.log("   pominięty (serial/film):",t);continue}
      wyn.push({id,t:t.slice(0,160),g:gra(t).slice(0,90),k:k.nazwa,d});
    }
    console.log("✓",k.nazwa,"– zwiastunów:",wyn.length);return wyn;
  }catch(e){console.log("⚠",k.nazwa,"–",e.message);return []}finally{clearTimeout(tm)}
}
const nowe=(await Promise.all(KAN.map(kanal))).flat();
// (6.12) zwiastuny dodane ręcznie (zwiastuny-reczne.json) – bez filtra, zawsze na liście przez 30 dni od daty dodania;
// tytuł i kanał z YouTube (oEmbed), gdy nie są wpisane
let RECZ=[];try{RECZ=JSON.parse(fs.readFileSync("dane/zwiastuny-reczne.json","utf8")).filmy||[]}catch(e){}
const reczne=[];
for(const r of RECZ){if(!r||!/^[A-Za-z0-9_-]{11}$/.test(r.id||""))continue;const by=stare.find(z=>z.id===r.id);
  let t=r.t||(by&&by.t),k=r.k||(by&&by.k);
  if(!t||!k){try{const o=await (await fetch("https://www.youtube.com/oembed?format=json&url="+encodeURIComponent("https://www.youtube.com/watch?v="+r.id))).json();t=t||o.title;k=k||o.author_name}catch(e){console.log("⚠ ręczny",r.id,"–",e.message)}}
  if(!t)continue;const d=/^\d{4}-\d{2}-\d{2}$/.test(r.d||"")?r.d+"T12:00:00+00:00":(by&&by.d)||new Date().toISOString();
  reczne.push({id:r.id,t:String(t).slice(0,160),g:String(r.g||gra(t)).slice(0,90),k:String(k||"YouTube").slice(0,60),d,r:1,...(by&&by.gat!==undefined?{gat:by.gat}:{}),...(by&&by.h?{h:by.h}:{})})}
if(RECZ.length)console.log("✓ ręczne – zwiastunów:",reczne.length);
const granica=Date.now()-DNI*864e5,byId=new Map();
for(const z of reczne)if(Date.parse(z.d)>granica)byId.set(z.id,z);
for(const z of [...stare,...nowe])if(!z.r&&!POMIN.has(z.id)&&Date.parse(z.d)>granica&&gry_tylko(z.t)&&!byId.has(z.id))byId.set(z.id,z);
// ten sam zwiastun na kilku kanałach (ta sama gra, ten sam rodzaj, w ciągu doby) – zostaje kanał wyżej na liście
const rodz=t=>norm((/(launch|release|story|gameplay|reveal|announce\w*|teaser|official)?\s*(trailer|teaser|gameplay)/i.exec(t)||[""])[0]);
const kol=n=>{const i=KAN.findIndex(k=>k.nazwa===n);return i<0?99:i};   // ręczne nie mają kanału z listy, ale nie łączą się z innymi (r)
let lista=[...byId.values()].sort((a,b)=>kol(a.k)-kol(b.k)||Date.parse(b.d)-Date.parse(a.d)),juz=[],wynik=[];
for(const z of lista){const kk=norm(z.g)+"|"+rodz(z.t),t=Date.parse(z.d);if(z.r){wynik.push(z);continue}if(juz.some(j=>j.k===kk&&Math.abs(j.t-t)<864e5))continue;juz.push({k:kk,t});wynik.push(z)}
wynik=wynik.sort((a,b)=>Date.parse(b.d)-Date.parse(a.d)).slice(0,MAX);
const byloJson=JSON.stringify(stare);   // przed gatunkami, bo wpisy to te same obiekty
await uzupelnijGatunki(wynik);   // (29.12) pola gat (gatunek po polsku z IGDB, „” = nie znaleziono) i h (ile osób czeka na grę; bot na Discordzie poznaje po tym głośne gry)
const s=JSON.stringify(wynik);
if(s!==byloJson){fs.writeFileSync(OUT,s);console.log("Zapisano",wynik.length,"zwiastunów (nowych w tym przebiegu:",nowe.filter(z=>!stare.some(o=>o.id===z.id)).length+")")}
else console.log("Bez zmian (",wynik.length,"zwiastunów)");
