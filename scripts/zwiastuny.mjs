// (6.12.2026) Zwiastuny gier do Aktualności: automat (sync.yml) co 30 min czyta kanały YouTube z zwiastuny-kanaly.json
// (darmowa lista nowych filmów kanału – feeds/videos.xml, bez klucza i limitów), zostawia same zwiastuny gier
// i dopisuje je do aktualnosci/zwiastuny.json (ostatnie 30 dni, najwyżej 150). Filmów nie pobieramy – na stronie są osadzane z YouTube.
// Błąd jednego kanału nie psuje reszty; plik zmienia się tylko, gdy są nowe zwiastuny.
import fs from "node:fs";
const OUT="aktualnosci/zwiastuny.json",DNI=30,MAX=150;
const KAN=JSON.parse(fs.readFileSync("zwiastuny-kanaly.json","utf8")).kanaly||[];
let stare=[];try{stare=JSON.parse(fs.readFileSync(OUT,"utf8"))}catch(e){}
const ent=s=>String(s).replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n));
// zwiastun gry: „trailer / teaser / reveal / gameplay / zwiastun”; bez filmów, seriali, transmisji, recenzji
const TAK=/\b(trailer|teaser|reveal|gameplay|zwiastun)\b/i;
const NIE=/\b(movie|film|season|series|episode|netflix|hbo|disney\+?|prime video|paramount|official clip|tv spot|podcast|livestream|live stream|reaction|review|recap|explained|interview|unboxing|shorts?)\b|#shorts/i;
// (6.12) tylko zwiastuny GIER (zapowiedź, premiera, rozgrywka) – bez aktualizacji, sezonów, dodatków, nowych postaci, wydarzeń itp. (decyzja właściciela)
const DODATEK=/\b(update|updates|season|dlc|add-?ons?|expansions?|hero|patch|event|collab(?:oration)?|packs?|battle ?pass|saga|anniversary|years of|highlights|pro features|christmas|holiday|free weekend|sale|roadmap|new mode|new map|characters?|skins?|crossover|esports|tournament|championship|showcase)\b/i;
const gry_tylko=t=>TAK.test(t)&&!NIE.test(t)&&!DODATEK.test(t);
const gra=t=>t.split(/\s+[-–—|]\s+|:\s+(?=official|launch|gameplay|reveal|announce|teaser|trailer)/i)[0].replace(/\s*\((?:official|trailer)[^)]*\)\s*$/i,"").trim();
const norm=t=>String(t).toLowerCase().replace(/[^a-z0-9]+/g,"");
async function kanal(k){
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),20000);
  try{
    const r=await fetch("https://www.youtube.com/feeds/videos.xml?channel_id="+encodeURIComponent(k.id),{signal:ac.signal,headers:{"User-Agent":"Mozilla/5.0 (GryPoPolsku.pl zwiastuny)"}});
    if(!r.ok)throw new Error("HTTP "+r.status);
    const x=await r.text(),wyn=[];
    for(const m of x.matchAll(/<entry>([\s\S]*?)<\/entry>/g)){
      const e=m[1],id=(/<yt:videoId>([^<]+)</.exec(e)||[])[1],t=ent((/<title>([^<]*)<\/title>/.exec(e)||[])[1]||""),d=(/<published>([^<]+)</.exec(e)||[])[1],l=(/<link rel="alternate" href="([^"]+)"/.exec(e)||[])[1]||"";
      if(!id||!/^[A-Za-z0-9_-]{11}$/.test(id)||!t||!d||/\/shorts\//.test(l))continue;
      if(!gry_tylko(t))continue;
      wyn.push({id,t:t.slice(0,160),g:gra(t).slice(0,90),k:k.nazwa,d});
    }
    console.log("✓",k.nazwa,"– zwiastunów:",wyn.length);return wyn;
  }catch(e){console.log("⚠",k.nazwa,"–",e.message);return []}finally{clearTimeout(tm)}
}
const nowe=(await Promise.all(KAN.map(kanal))).flat();
const granica=Date.now()-DNI*864e5,byId=new Map();
for(const z of [...stare,...nowe])if(Date.parse(z.d)>granica&&gry_tylko(z.t)&&!byId.has(z.id))byId.set(z.id,z);
// ten sam zwiastun na kilku kanałach (ta sama gra, ten sam rodzaj, w ciągu doby) – zostaje kanał wyżej na liście
const rodz=t=>norm((/(launch|release|story|gameplay|reveal|announce\w*|teaser|official)?\s*(trailer|teaser|gameplay)/i.exec(t)||[""])[0]);
const kol=n=>{const i=KAN.findIndex(k=>k.nazwa===n);return i<0?99:i};
let lista=[...byId.values()].sort((a,b)=>kol(a.k)-kol(b.k)||Date.parse(b.d)-Date.parse(a.d)),juz=[],wynik=[];
for(const z of lista){const kk=norm(z.g)+"|"+rodz(z.t),t=Date.parse(z.d);if(juz.some(j=>j.k===kk&&Math.abs(j.t-t)<864e5))continue;juz.push({k:kk,t});wynik.push(z)}
wynik=wynik.sort((a,b)=>Date.parse(b.d)-Date.parse(a.d)).slice(0,MAX);
const s=JSON.stringify(wynik);
if(s!==JSON.stringify(stare)){fs.writeFileSync(OUT,s);console.log("Zapisano",wynik.length,"zwiastunów (nowych w tym przebiegu:",nowe.filter(z=>!stare.some(o=>o.id===z.id)).length+")")}
else console.log("Bez zmian (",wynik.length,"zwiastunów)");
