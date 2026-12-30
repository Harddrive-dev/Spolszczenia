// (6.12.2026) Kalendarz premier do Aktualności: dane z IGDB (Twitch; sekrety IGDB_CLIENT_ID / IGDB_CLIENT_SECRET),
// polska wersja ze Steama (lista języków; dubbing = „Polish” z gwiazdką pełnego audio) albo z IGDB (language_supports).
// Wynik: aktualnosci/premiery.json {t, gry:[{n, d:"RRRR-MM-DD", p:"PC · PS5", pl:"dub|nap|brak|?", gat:"RPG" (gatunek z IGDB, może być pusty), img, id, h (ile osób czeka), y (zwiastun na YouTube, gdy jest w IGDB), tlo+kol (szeroki obrazek IGDB i kolor – tylko najgłośniejsze)}]} – następne 90 dni.
// Tylko DOKŁADNE daty (dzień), bez „Q1 2027” / „2027”. Tylko gry z zainteresowaniem (hypes) – bez tysięcy drobnych wydań.
// Uruchamiany przez sync.yml co 30 min, ale pobiera dane najwyżej co 6 godzin (albo PREMIERY_TERAZ=1; albo gdy zmienił się zapis – pole „w”). Bez sekretów – nic nie robi.
import fs from "node:fs";
import {szerokie,kolor} from "./premiery-tlo.mjs";
import {gatunek} from "./igdb-gatunek.mjs";
import {zwiastuny} from "./premiery-wideo.mjs";
const OUT="aktualnosci/premiery.json",STEAMC="scripts/premiery-steam.json",DNI=90,MIN_HYPE=+(process.env.PREMIERY_HYPE||3);
const ID=process.env.IGDB_CLIENT_ID,SEC=process.env.IGDB_CLIENT_SECRET;
if(!ID||!SEC){console.log("Premiery: brak sekretów IGDB_CLIENT_ID / IGDB_CLIENT_SECRET – pomijam.");process.exit(0)}
let stare=null;try{stare=JSON.parse(fs.readFileSync(OUT,"utf8"))}catch(e){}
if(stare&&stare.t&&Date.now()-Date.parse(stare.t)<6*36e5&&!process.env.PREMIERY_TERAZ&&stare.w===5){console.log("Premiery: dane świeże (",stare.t,") – pomijam.");process.exit(0)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function igdb(tok,ep,q){
  const r=await fetch("https://api.igdb.com/v4/"+ep,{method:"POST",headers:{"Client-ID":ID,Authorization:"Bearer "+tok,Accept:"application/json"},body:q});
  const t=await r.text();if(!r.ok)throw new Error("IGDB "+ep+" "+r.status+": "+t.slice(0,300));return JSON.parse(t)}
try{
  const tr=await fetch("https://id.twitch.tv/oauth2/token?client_id="+encodeURIComponent(ID)+"&client_secret="+encodeURIComponent(SEC)+"&grant_type=client_credentials",{method:"POST"});
  if(!tr.ok)throw new Error("Twitch token "+tr.status+": "+(await tr.text()).slice(0,200));
  const tok=(await tr.json()).access_token;
  const od=Math.floor(Date.now()/1000)-86400,doo=od+DNI*86400;
  const F="fields date,human,platform.abbreviation,platform.name,game.id,game.name,game.hypes,game.cover.image_id,game.external_games.url,game.external_games.uid,game.genres.name,game.themes.name,game.videos.name,game.videos.video_id,"+
    "game.language_supports.language.locale,game.language_supports.language_support_type.name;";
  let rd=[];
  for(let off=0;off<2000;off+=500){
    const part=await igdb(tok,"release_dates",F+" where date >= "+od+" & date < "+doo+" & game.hypes >= "+MIN_HYPE+" & game.version_parent = null & game.parent_game = null; sort date asc; limit 500; offset "+off+";");
    rd=rd.concat(part);if(part.length<500)break;await sleep(300)}
  console.log("IGDB: wpisów z datą:",rd.length);
  const MOB=/^(android|ios|web browser|browser)$/i,AB={"PC (Microsoft Windows)":"PC","Xbox Series X|S":"Xbox Series","Xbox One":"Xbox One","PlayStation 5":"PS5","PlayStation 4":"PS4","Nintendo Switch":"Switch","Nintendo Switch 2":"Switch 2"};
  const gry=new Map();
  for(const r of rd){const g=r.game;if(!g||!g.name||!r.date)continue;
    if(!/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(String(r.human||"")))continue;     // tylko dokładny dzień
    const d=new Date(r.date*1000).toISOString().slice(0,10),pn=r.platform?(AB[r.platform.name]||r.platform.abbreviation||r.platform.name):"";
    let x=gry.get(g.id);if(!x){x={g,d,pl:new Set()};gry.set(g.id,x)}
    if(d<x.d)x.d=d;if(pn)x.pl.add(pn)}
  // Steam: lista języków (pamięć w scripts/premiery-steam.json, odświeżana co 7 dni)
  let sc={};try{sc=JSON.parse(fs.readFileSync(STEAMC,"utf8"))}catch(e){}
  const steamId=g=>{for(const e of g.external_games||[]){const m=/store\.steampowered\.com\/app\/(\d+)/.exec(e.url||"");if(m)return m[1]}return null};
  async function steamPl(app){const c=sc[app];if(c&&Date.now()-c.t<7*864e5)return c.pl;
    try{const r=await fetch("https://store.steampowered.com/api/appdetails?appids="+app+"&l=english&filters=basic",{headers:{"User-Agent":"GryPoPolsku.pl"}});const j=await r.json(),d=j&&j[app]&&j[app].success&&j[app].data;
      if(!d){return null}const s=String(d.supported_languages||""),m=/Polish(<strong>\*<\/strong>)?/i.exec(s);const pl=!s?"?":!m?"brak":m[1]?"dub":"nap";sc[app]={pl,t:Date.now()};await sleep(1600);return pl}catch(e){return null}}
  const igdbPl=g=>{const L=(g.language_supports||[]).filter(x=>x.language&&x.language.locale);if(!L.length)return "?";const p=L.filter(x=>/^pl/i.test(x.language.locale)).map(x=>(x.language_support_type&&x.language_support_type.name||"").toLowerCase());
    return !p.length?"brak":p.includes("audio")?"dub":"nap"};
  // (29.12) szeroki obrazek dla najgłośniejszych gier (#premiery: „Najbliższa głośna premiera” i kafelki): grafika z IGDB bez logo, a gdy jej nie ma – zrzut ekranu;
  // kolor do dużej ramki liczony z małej miniatury (PNG). Ręcznie wybrane obrazki (dane/premiery-tla.json) mają pierwszeństwo – tych tu nie pobieramy.
  const TLA=new Map();try{let recz={};try{recz=JSON.parse(fs.readFileSync("dane/premiery-tla.json","utf8"))}catch(e){}
    const top=[...gry.values()].map(x=>x.g).sort((a,b)=>(b.hypes||0)-(a.hypes||0)).slice(0,14).filter(g=>!recz[g.id]).map(g=>g.id);
    if(top.length){const od="artworks.image_id,artworks.width,artworks.height,artworks.alpha_channel,artworks.animated,screenshots.image_id,screenshots.width,screenshots.height",kon=" where id=("+top.join(",")+"); limit 50;";
      let w=null;for(const t of ["artworks.image_type.name","artworks.artwork_type.name",""]){try{w=await igdb(tok,"games","fields "+od+(t?","+t:"")+";"+kon);break}catch(e){console.log("IGDB obrazki:",e.message.slice(0,160));await sleep(300)}}
      for(const g of w||[])for(const b of szerokie(g)){const k=await kolor(b.id);if(k===null)continue;TLA.set(g.id,{tlo:b.id,kol:k,rodz:b.r});break}
      console.log("Szerokie obrazki:",[...TLA].map(([id,o])=>(gry.get(id)?gry.get(id).g.name:id)+" → "+o.tlo+" ("+o.rodz+", "+o.kol+")").join("; ")||"brak")}
  }catch(e){console.log("Szerokie obrazki – pominięte:",e.message)}
  const WID=await zwiastuny([...gry.values()].map(x=>x.g)).catch(()=>new Map());
  // (30.12) daty poprawione ręcznie: dane/premiery-daty.json {"<id IGDB>":{n,d}} – np. gdy IGDB podaje dzień wcześniejszego dostępu zamiast premiery
  let DATY={};try{DATY=JSON.parse(fs.readFileSync("dane/premiery-daty.json","utf8"))}catch(e){}
  const data=(g,d)=>{const r=DATY[g.id];return r&&/^\d{4}-\d{2}-\d{2}$/.test(r.d||"")?r.d:d};
  const wynik=[];
  for(const x of gry.values()){const plat=[...x.pl];if(plat.length&&plat.every(p=>MOB.test(p)))continue;
    const app=steamId(x.g);let pl=app?await steamPl(app):null;if(!pl||pl==="?")pl=igdbPl(x.g);
    wynik.push({n:x.g.name.slice(0,100),d:data(x.g,x.d),p:plat.filter(p=>!MOB.test(p)).join(" · "),pl,gat:gatunek(x.g),img:x.g.cover&&x.g.cover.image_id?"https://images.igdb.com/igdb/image/upload/t_cover_small/"+x.g.cover.image_id+".jpg":"",id:x.g.id,h:x.g.hypes||0,...(WID.has(x.g.id)?{y:WID.get(x.g.id)}:{}),...(TLA.has(x.g.id)?{tlo:TLA.get(x.g.id).tlo,kol:TLA.get(x.g.id).kol}:{})})}
  wynik.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:b.h-a.h);
  fs.writeFileSync(STEAMC,JSON.stringify(sc));
  fs.writeFileSync(OUT,JSON.stringify({t:new Date().toISOString(),w:5,gry:wynik}));
  console.log("Premiery: zapisano",wynik.length,"gier (po polsku:",wynik.filter(g=>g.pl==="dub"||g.pl==="nap").length+", bez polskiego:",wynik.filter(g=>g.pl==="brak").length+", ze zwiastunem:",wynik.filter(g=>g.y).length+")");
}catch(e){console.log("⚠ Premiery – błąd (zostają poprzednie dane):",e.message)}
