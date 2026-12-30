// (30.12.2026) Zwiastuny: polska wersja (pole pl: "dub|nap|brak") i brakujący gatunek (gat) ze sklepu Steam.
// Gra tylko o DOKŁADNIE tej samej nazwie; gdy nie ma pewności (dwie takie gry, stara gra o jednowyrazowej nazwie) – nic nie wpisujemy.
// Pamięć: scripts/premiery-steam.json (ten sam plik co premiery.mjs, klucze „n:<nazwa>”). Znana gra sprawdzana co 7 dni, nieznaleziona co 2 dni.
import fs from "node:fs";
const STEAMC="scripts/premiery-steam.json",PREM="aktualnosci/premiery.json";
export const norm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[™®©]/g,"").replace(/[^a-z0-9]+/g,"");
const GATS=[["RPG","RPG"],["Racing","Wyścigi"],["Sports","Sportowa"],["Strategy","Strategia"],["Simulation","Symulacja"],["Action","Akcja"],["Adventure","Przygodowa"]];
export const gatunekSteam=d=>{const m=new Set((d.genres||[]).map(x=>x&&x.description)),w=GATS.find(x=>m.has(x[0]));return w?w[1]:""};
export const jezykSteam=d=>{const s=String(d.supported_languages||""),m=/Polish(<strong>\*<\/strong>)?/i.exec(s);return !s?"?":!m?"brak":m[1]?"dub":"nap"};
// Wyniki szukania w sklepie → numer gry albo null (musi być dokładnie jedna o tej nazwie)
export const wybierz=(nazwa,l)=>{const k=norm(nazwa),w=[...new Set((l||[]).filter(x=>x&&x.type==="app"&&k&&norm(x.name)===k).map(x=>x.id))];return w.length===1?w[0]:null};
// Stara gra (ponad 400 dni od premiery) o jednowyrazowej nazwie to często imienniczka nowej – pomijamy
export function pewna(nazwa,d,teraz=Date.now()){if(!d||d.type!=="game")return false;const r=d.release_date||{};if(r.coming_soon)return true;
  const t=Date.parse(r.date||"");return !(t&&t<teraz-400*864e5&&!/\S\s+\S/.test(String(nazwa).trim()))}
// „Company of Heroes - Definitive Edition -- Trailer”: nazwa gry z tytułu to stara gra, a zwiastun jest nowego wydania – nie bierzemy danych starej
export const inneWydanie=z=>/\b(definitive|remaster(ed)?|remake|anniversary|enhanced|redux)\b/i.test(String(z.t||"").replace(z.g,""));
const jpobierz=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(15000),headers:{"User-Agent":"GryPoPolsku.pl"}});if(!r.ok)throw new Error("Steam "+r.status);return r.json()};
export async function uzupelnijJezyki(lista,ile=45,przerwa=900,pobierz=jpobierz){
  let sc={};try{sc=JSON.parse(fs.readFileSync(STEAMC,"utf8"))}catch(e){}
  const pr=new Map();try{for(const g of JSON.parse(fs.readFileSync(PREM,"utf8")).gry||[])pr.set(norm(g.n),g)}catch(e){}
  const spij=()=>new Promise(r=>setTimeout(r,przerwa)),gry=new Map();
  for(const z of lista)if(!z.film&&norm(z.g)&&!inneWydanie(z))gry.set(norm(z.g),z.g);
  let n=0;
  try{for(const [k,nazwa] of gry){const c=sc["n:"+k];if(c&&Date.now()-c.t<(c.pl&&c.pl!=="?"?7:2)*864e5)continue;
      if(n>=ile)break;n++;let pl="",gat="";
      const app=wybierz(nazwa,(await pobierz("https://store.steampowered.com/api/storesearch/?l=english&cc=PL&term="+encodeURIComponent(nazwa))).items);await spij();
      if(app){const j=await pobierz("https://store.steampowered.com/api/appdetails?l=english&cc=PL&appids="+app),d=j&&j[app]&&j[app].success&&j[app].data;await spij();
        if(d&&pewna(nazwa,d)){pl=jezykSteam(d);gat=gatunekSteam(d)}}
      sc["n:"+k]={pl,gat,t:Date.now()}}
  }catch(e){console.log("⚠ Język zwiastunów:",e.message)}   // np. limit Steama – reszta w następnym przebiegu
  if(n){for(const k of Object.keys(sc))if(k.startsWith("n:")&&!gry.has(k.slice(2)))delete sc[k];fs.writeFileSync(STEAMC,JSON.stringify(sc))}
  for(const z of lista){if(z.film||inneWydanie(z))continue;const k=norm(z.g),c=sc["n:"+k]||{},p=pr.get(k);
    const pl=[p&&p.pl,c.pl].find(x=>x&&x!=="?");if(pl)z.pl=pl;
    if(z.gat===""&&((p&&p.gat)||c.gat))z.gat=(p&&p.gat)||c.gat}
  console.log("Język zwiastunów: sprawdzone teraz",n+", znany",lista.filter(z=>z.pl).length,"z",lista.length+", z gatunkiem",lista.filter(z=>z.gat).length);return n}
