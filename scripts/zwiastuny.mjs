// (6.12.2026) Zwiastuny gier do Aktualności: automat (sync.yml) co 30 min czyta kanały YouTube z zwiastuny-kanaly.json
// (darmowa lista nowych filmów kanału – feeds/videos.xml, bez klucza i limitów), zostawia same zwiastuny gier
// i dopisuje je do aktualnosci/zwiastuny.json (ostatnie 30 dni, najwyżej 150). Filmów nie pobieramy – na stronie są osadzane z YouTube.
// (30.12) pole pl = polska wersja (dub/nap/brak, ze Steama – scripts/steam-gra.mjs).
// Błąd jednego kanału nie psuje reszty; plik zmienia się tylko, gdy są nowe zwiastuny (albo dochodzą gatunki – pole gat z IGDB).
import fs from "node:fs";
import {uzupelnijGatunki} from "./igdb-gatunek.mjs";
import {uzupelnijJezyki} from "./steam-gra.mjs";
import {WIKI,klucz,ocen,tytulOk,tytulyZWiki} from "./film-z-gry.mjs";
const OUT="aktualnosci/zwiastuny.json",DNI=30,MAX=150;
const KAN=JSON.parse(fs.readFileSync("dane/zwiastuny-kanaly.json","utf8")).kanaly||[];
let stare=[];try{stare=JSON.parse(fs.readFileSync(OUT,"utf8"))}catch(e){}
const ent=s=>String(s).replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n));
// (29.12) co pokazujemy: zwiastuny gier oraz filmów i seriali na podstawie gier – reguły i lista filmów w film-z-gry.mjs (te same w bocie na Discordzie)
const FILMY="aktualnosci/filmy-z-gier.json";let filmy={t:"",tytuly:[]},filmyZ=new Set();
const ustawFilmy=f=>{filmy=f;filmyZ=new Set(f.tytuly.map(klucz).filter(Boolean))};
try{const f=JSON.parse(fs.readFileSync(FILMY,"utf8"));if(Array.isArray(f.tytuly))ustawFilmy(f)}catch(e){}
async function odswiezFilmy(godziny){if(filmy.t&&Date.now()-Date.parse(filmy.t)<godziny*36e5)return;
  try{const o=[];for(const p of WIKI){const r=await fetch("https://en.wikipedia.org/w/index.php?action=raw&title="+p,{signal:AbortSignal.timeout(20000),headers:{"User-Agent":"game-trailer-list/1.0 (Node.js fetch)"}});
      if(!r.ok)throw new Error("HTTP "+r.status+" "+p);const l=tytulyZWiki(await r.text());if(l.length<150)throw new Error("za mało tytułów ("+l.length+") – "+p);o.push(...l)}
    ustawFilmy({t:new Date().toISOString(),tytuly:[...new Set(o)].sort()});fs.writeFileSync(FILMY,JSON.stringify(filmy));console.log("✓ filmy i seriale z gier (Wikipedia):",filmy.tytuly.length)
  }catch(e){console.log("⚠ filmy z gier – zostaje poprzednia lista (",filmy.tytuly.length,"):",e.message)}}
await odswiezFilmy(168);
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
      if(POMIN.has(id))continue;
      wyn.push({id,t:t.slice(0,160),g:gra(t).slice(0,90),k:k.nazwa,d,o:ent((/<media:description>([\s\S]*?)<\/media:description>/.exec(e)||[])[1]||""),m:!!k.mieszany});
    }
    return wyn;
  }catch(e){console.log("⚠",k.nazwa,"–",e.message);return []}finally{clearTimeout(tm)}
}
const zKan=(await Promise.all(KAN.map(kanal))).flat();
let oc=zKan.map(z=>ocen(z.t,z.g,z.o,z.m,filmyZ));
if(oc.includes("film-nie")){await odswiezFilmy(24);oc=zKan.map(z=>ocen(z.t,z.g,z.o,z.m,filmyZ))}   // nieznany film: najpierw świeża lista (najwyżej raz na dobę)
for(const k of KAN)console.log("✓",k.nazwa,"– zwiastunów:",zKan.filter((z,i)=>z.k===k.nazwa&&/^(gra|film)$/.test(oc[i])).length);
zKan.forEach((z,i)=>{if(oc[i]==="film")console.log("   film na podstawie gry:",z.t);if(oc[i]==="film-nie")console.log("   pominięty film/serial:",z.t)});
// bez listy filmów (Wikipedia nie odpowiedziała) nic nie zdejmujemy ze strony – nowe nieznane filmy tylko czekają
const nieFilm=new Set(zKan.filter((z,i)=>filmy.tytuly.length&&oc[i]==="film-nie").map(z=>z.id)),film=new Set(zKan.filter((z,i)=>oc[i]==="film").map(z=>z.id));
// film na podstawie gry: film:1 i „Film” w miejscu gatunku (bez szukania w IGDB, bo znalazłoby się tam grę o tej samej nazwie)
const jakoFilm=z=>{const {h,pl,...r}=z;return {...r,gat:"Film",film:1}};
const nowe=zKan.filter((z,i)=>/^(gra|film)$/.test(oc[i])).map(({o,m,...z})=>film.has(z.id)?jakoFilm(z):z);
// (6.12) zwiastuny dodane ręcznie (zwiastuny-reczne.json) – bez filtra, zawsze na liście przez 30 dni od daty dodania;
// tytuł i kanał z YouTube (oEmbed), gdy nie są wpisane
let RECZ=[];try{RECZ=JSON.parse(fs.readFileSync("dane/zwiastuny-reczne.json","utf8")).filmy||[]}catch(e){}
const reczne=[];
for(const r of RECZ){if(!r||!/^[A-Za-z0-9_-]{11}$/.test(r.id||""))continue;const by=stare.find(z=>z.id===r.id);
  let t=r.t||(by&&by.t),k=r.k||(by&&by.k);
  if(!t||!k){try{const o=await (await fetch("https://www.youtube.com/oembed?format=json&url="+encodeURIComponent("https://www.youtube.com/watch?v="+r.id))).json();t=t||o.title;k=k||o.author_name}catch(e){console.log("⚠ ręczny",r.id,"–",e.message)}}
  if(!t)continue;const d=/^\d{4}-\d{2}-\d{2}$/.test(r.d||"")?r.d+"T12:00:00+00:00":(by&&by.d)||new Date().toISOString();
  reczne.push({id:r.id,t:String(t).slice(0,160),g:String(r.g||gra(t)).slice(0,90),k:String(k||"YouTube").slice(0,60),d,r:1,...(by&&by.gat!==undefined?{gat:by.gat}:{}),...(by&&by.h?{h:by.h}:{}),...(by&&by.pl?{pl:by.pl}:{})})}
if(RECZ.length)console.log("✓ ręczne – zwiastunów:",reczne.length);
const granica=Date.now()-DNI*864e5,byId=new Map();
for(const z of reczne)if(Date.parse(z.d)>granica)byId.set(z.id,z);
for(const z of [...stare,...nowe])if(!z.r&&!POMIN.has(z.id)&&!nieFilm.has(z.id)&&Date.parse(z.d)>granica&&(z.film||film.has(z.id)||tytulOk(z.t))&&!byId.has(z.id))byId.set(z.id,film.has(z.id)&&!z.film?jakoFilm(z):z);
// ten sam zwiastun na kilku kanałach (ta sama gra, ten sam rodzaj, w ciągu doby) – zostaje kanał wyżej na liście
const rodz=t=>norm((/(launch|release|story|gameplay|reveal|announce\w*|teaser|official)?\s*(trailer|teaser|gameplay)/i.exec(t)||[""])[0]);
const kol=n=>{const i=KAN.findIndex(k=>k.nazwa===n);return i<0?99:i};   // ręczne nie mają kanału z listy, ale nie łączą się z innymi (r)
let lista=[...byId.values()].sort((a,b)=>kol(a.k)-kol(b.k)||Date.parse(b.d)-Date.parse(a.d)),juz=[],wynik=[];
for(const z of lista){const kk=norm(z.g)+"|"+rodz(z.t),t=Date.parse(z.d);if(z.r){wynik.push(z);continue}if(juz.some(j=>j.k===kk&&Math.abs(j.t-t)<864e5))continue;juz.push({k:kk,t});wynik.push(z)}
wynik=wynik.sort((a,b)=>Date.parse(b.d)-Date.parse(a.d)).slice(0,MAX);
const byloJson=JSON.stringify(stare);   // przed gatunkami, bo wpisy to te same obiekty
await uzupelnijGatunki(wynik);   // (29.12) pola gat (gatunek po polsku z IGDB, „” = nie znaleziono) i h (ile osób czeka na grę; bot na Discordzie poznaje po tym głośne gry)
await uzupelnijJezyki(wynik);   // (30.12) pole pl (polska wersja: dub|nap|brak, brak pola = nie wiadomo) i brakujące gatunki ze Steama
const s=JSON.stringify(wynik);
if(s!==byloJson){fs.writeFileSync(OUT,s);console.log("Zapisano",wynik.length,"zwiastunów (nowych w tym przebiegu:",nowe.filter(z=>!stare.some(o=>o.id===z.id)).length+")")}
else console.log("Bez zmian (",wynik.length,"zwiastunów)");
