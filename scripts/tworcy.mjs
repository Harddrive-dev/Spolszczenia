// (30.12) Strony twórców /tworca/<klucz>/: dane/tworcy.json (wpisane przez nas) + dane/tworcy-strony.json (to, co twórca sam zapisał w Panelu twórcy → „Edytuj stronę”,
// tabela tworca_strony w Supabase; SQL: repo bota pulpit/strona-tworcy.sql). Wersja twórcy zastępuje naszą w całości: linki, ekipę, opis i logo.
import fs from "node:fs";
export const PLIK_STRON="dane/tworcy-strony.json";
const czytaj=(p,d)=>{try{return JSON.parse(fs.readFileSync(p,"utf8"))}catch(e){return d}};
const slug=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const OK_URL=/^https:\/\/[^\s"'<>\\]+$/i,OK_LOGO=k=>new RegExp("^https://cdn\\.grypopolsku\\.pl/tworcy/"+k+"-[0-9a-f]{8}\\.(webp|png|jpg)$");
// ikonka i nazwa linku po adresie
export const twIk=u=>/discord\.(gg|com)/i.test(u)?"dc":/youtube\.com|youtu\.be/i.test(u)?"yt":/buycoffee|buymeacoffee|ko-fi|patronite|zrzutka|tipply|paypal|suppi\.pl/i.test(u)?"kawa":/facebook\.com|fb\.com/i.test(u)?"fb":/instagram\.com/i.test(u)?"ig":/twitch\.tv/i.test(u)?"tw":/tiktok\.com/i.test(u)?"tt":/^https:\/\/(www\.)?(x|twitter)\.com\//i.test(u)?"x":"www";
const NAZWY={dc:"💬 Discord",yt:"▶️ Kanał YouTube",kawa:"☕ Postaw kawę",fb:"Facebook",ig:"Instagram",tw:"Twitch",tt:"TikTok",x:"X",www:"🔗 Strona twórcy"};
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return u}};
// pobiera zapisane strony z bazy do pliku; błąd bazy albo brak tabeli = zostaje poprzedni plik
export async function pobierzStrony(url,key){
  try{const r=await fetch(url+"/rest/v1/tworca_strony?select=klucz,opis,logo,linki,ekipa,zmieniono&order=klucz.asc&limit=1000",{headers:{apikey:key,Authorization:"Bearer "+key},signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw new Error("HTTP "+r.status);const w=await r.json();if(!Array.isArray(w))throw new Error("zły format");
    const m={};for(const {klucz,...s} of w)m[klucz]=s;
    const t=JSON.stringify(m,null,1)+"\n";if(!fs.existsSync(PLIK_STRON)||fs.readFileSync(PLIK_STRON,"utf8")!==t)fs.writeFileSync(PLIK_STRON,t);
    console.log("Strony twórców zapisane przez nich:",w.length)}
  catch(e){console.log("::warning::Strony twórców z bazy niepobrane (zostaje poprzednia wersja):",String(e&&e.message||e))}}
export function wczytajTworcow(){const T=czytaj("dane/tworcy.json",{}),S=czytaj(PLIK_STRON,{});
  for(const [k,s] of Object.entries(S)){if(!s||typeof s!=="object")continue;const b=T[k]||{},bl=Array.isArray(b.linki)?b.linki:[],be=Array.isArray(b.ekipa)?b.ekipa:[];let www=0;
    const linki=(Array.isArray(s.linki)?s.linki:[]).filter(u=>typeof u==="string"&&OK_URL.test(u)).map(u=>{const i=twIk(u),st=bl.find(x=>x&&x.u===u);if(i==="www"&&www++&&!st)return {t:host(u),u};return {t:st?st.t:NAZWY[i],u}});
    const ekipa=(Array.isArray(s.ekipa)?s.ekipa:[]).filter(o=>o&&String(o.n||"").trim()).map(o=>{const st=be.find(x=>x&&slug(x.n)===slug(o.n));   // „w” = pisownia nicku w katalogu, z naszego pliku
      return {n:String(o.n).trim(),...(o.r?{r:String(o.r)}:{}),...(st&&st.w?{w:st.w}:{}),k:OK_URL.test(o.k||"")?o.k:""}});
    const n={...b,linki,ekipa,opis:String(s.opis||"").trim(),logo:OK_LOGO(k).test(s.logo||"")?s.logo:"",zapis:s.zmieniono||"1"};
    if(!ekipa.length)delete n.ekipa;   // grupa z polem „domena” robi wtedy ekipę sama (gry.mjs)
    T[k]=n}
  return T}
