// Tawerna: generuje tawerna/index.html (strona z wpisami – treść dociąga tawerna.js z Supabase, więc nowe wpisy widać od razu)
// oraz tawerna/<numer>-<adres>/index.html dla każdego wpisu (gotowa treść dla Google i podglądu linku na Discordzie),
// i dopisuje te adresy do sitemap.xml. Uruchamia go automat (sync.yml) razem z news.mjs i gry.mjs.
// Zmienna TAWERNA_FILE (test): czyta {wpisy:[…], odp:[…]} z pliku JSON zamiast z Supabase.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {stopkaPlatform} from "./platformy.mjs";
import {STOPKA} from "./stopka.mjs";
const FPL=stopkaPlatform();
const HDR_H='<script>(function(){try{var t=0;for(var i=0;i<localStorage.length;i++)if(/^sb-.*-auth-token$/.test(localStorage.key(i)))t=1;var s=t&&JSON.parse(localStorage.getItem("hdr.h")||"null"),c=document.getElementById("uchip");if(s&&s.h&&c&&!c.innerHTML)c.innerHTML=s.h}catch(e){}})()</script>'; // (2.12) pasek u góry od razu w ostatnim stanie (zapisuje news.js)
const SB="https://qbozpokxgtspwdxvbevv.supabase.co",KEY="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
const SITE="https://grypopolsku.pl",OUT=process.env.TAWERNA_OUT||"tawerna",SITEMAP=process.env.TAWERNA_SITEMAP||"sitemap.xml",NEWS="aktualnosci";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slug=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const wSlug=w=>{let s=slug(w.tytul||"");if(s.length>60){s=s.slice(0,61);s=s.slice(0,s.lastIndexOf("-"))||s.slice(0,60)}return w.id+(s?"-"+s:"")};   // tak samo jak wUrl() w tawerna.js
const RZ={pomoc:"Pomoc",blad:"Zgłoś problem",poradnik:"Poradnik",zrzuty:"Zrzuty",dyskusja:"Dyskusja",zapowiedzi:"Zapowiedzi",projekt:"📦 Projekt"};
const ver=f=>{try{return crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex").slice(0,8)}catch(e){return "0"}};
const V={css:ver(NEWS+"/news.css"),js:ver(NEWS+"/news.js"),theme:ver(NEWS+"/theme.js"),decor:ver(NEWS+"/decor.js"),tcss:ver(OUT+"/tawerna.css"),tjs:ver(OUT+"/tawerna.js"),licz:ver("licznik.js")};
const newsSrc=fs.readFileSync(path.join("scripts","news.mjs"),"utf8");
const THEMES_HTML=JSON.parse(newsSrc.match(/const THEMES_HTML=("(?:[^"\\]|\\.)*");/)[1]);
const DC=newsSrc.match(/<a class="btn dc"[\s\S]*?Discord<\/a>/)[0];

let wpisy=[],odp=[],dzialy=[],darmo=null;   // darmo = lista „Za darmo teraz” wpisana w stronę /okazje/ (29.12)
if(process.env.TAWERNA_FILE){const d=JSON.parse(fs.readFileSync(process.env.TAWERNA_FILE,"utf8"));wpisy=d.wpisy||[];odp=d.odp||[];dzialy=d.dzialy||[];darmo=d.darmo||null}
else{
  const get=async q=>{const r=await fetch(SB+"/rest/v1/"+q,{headers:{apikey:KEY,Authorization:"Bearer "+KEY}});const t=await r.text();
    if(!r.ok){if(r.status===404||/PGRST205|42P01|does not exist|schema cache/i.test(t)){console.log("Tawerna: brak tabel w Supabase – tylko strona główna Tawerny.");return null}throw new Error("Supabase "+r.status+" "+t.slice(0,200))}return JSON.parse(t)};
  const wq=pj=>get("tawerna_wpisy?select=id,user_id,author,avatar_url,rola,ranga,rodzaj,gra,tytul,bez_tytulu,tresc,yt,zdjecia,przypiety,przypiety_wszedzie,rozwiazanie_id,serca,odpowiedzi,ostatnia_akt,created_at,edited_at,trafne"+pj+"&order=created_at.desc&limit=5000");
  wpisy=await wq(",pj,pr")||await wq(",pj")||await wq("")||[];   // (2.01.2027) pr = prośba o spolszczenie {nazwa, plat}
    // (22.12) pj = dane projektu twórcy; brak kolumny w bazie nie może wyczyścić stron wpisów
  odp=wpisy.length?(await get("tawerna_odp?select=id,wpis_id,parent_id,user_id,author,rola,ranga,tresc,serca,created_at,typ,stan&order=created_at.asc&limit=20000")||[]):[];
  dzialy=await get("tawerna_dzialy?select=slug,nazwa,ikona,opis,kolejnosc&ukryty=eq.false&order=kolejnosc.asc,nazwa.asc").catch(e=>{console.log("Tawerna: działy niedostępne ("+e.message.slice(0,80)+")");return null})||[];
  darmo=await get("rpc/darmowe_gry_teraz").catch(e=>{console.log("Okazje: darmowe gry niedostępne ("+e.message.slice(0,80)+")");return null});
}
// (10.12) działy Tawerny (jak subreddity): wpis w dziale ma gra = „d:<adres>”, dział ma stronę /tawerna/d/<adres>/
dzialy=dzialy.filter(d=>d&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug||"")&&!/^projekty-(w-trakcie|ukonczone)$/.test(d.slug));   // (2.01.2027) wiersze działów projektów to tylko nazwa i opis z „Edytuj dział” – lista jest pod /tawerna/?projekty=…
const DZ={};for(const d of dzialy)DZ["d:"+d.slug]={n:d.nazwa||d.slug,ik:d.ikona||"💬",opis:d.opis||"",slug:d.slug};
// (30.12) dział „Poradniki” = wszystkie wpisy rodzaju „Poradnik”, także te przy grach (nie ma go w tabeli działów; to samo co PRK w tawerna.js)
const PRK="d:poradniki";DZ[PRK]=DZ[PRK]||{n:"Poradniki",ik:"📖",opis:"Instalacja spolszczeń, ustawienia i obejścia problemów krok po kroku. Trafia tu każdy wpis rodzaju „Poradnik”, także ten napisany przy grze.",slug:"poradniki"};
const wDziale=(w,k)=>k===PRK?w.rodzaj==="poradnik":w.gra===k;
const gaNazwa=k=>/^news:/.test(k)?"📰 Aktualności":DZ[k]?DZ[k].ik+" "+DZ[k].n:/^d:/.test(k)?"Tawerna":GRY[k]?GRY[k].n:k;
wpisy=wpisy.filter(w=>w&&Number.isInteger(+w.id)&&w.tytul);
const odpW={};for(const o of odp)(odpW[o.wpis_id]=odpW[o.wpis_id]||[]).push(o);

// gry z katalogu (nazwa przy wpisie, link do strony gry)
const GRY={};try{for(const g of JSON.parse(fs.readFileSync("spolszczenia.json","utf8"))){if(!g||!g.game)continue;const k=g.osobna&&g.id?g.id:slug(g.game);if(!GRY[k])GRY[k]={n:g.game,img:g.img||"",pl:g.platform||"",of:g.pl==="of",ver:g.ver&&g.ver!=="—"?g.ver:"",upd:g.upd||"",st:g.status||"",zm:g.zmiany||"",zmV:g.zmianyV||""}}}catch(e){}

const badge=x=>x.rola==="admin"?'<span class="modb">Admin</span>':x.rola==="mod"?'<span class="modb">Moderator</span>':(x.ranga==="DEV"||x.rola==="dev")?'<span class="devb">DEV</span>':x.ranga?'<span class="opb">'+esc(x.ranga)+'</span>':"";
const tx=s=>esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g,u=>'<a href="'+u+'" target="_blank" rel="noopener nofollow ugc">'+u+'</a>');
const dataPl=iso=>new Date(iso).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric"});
const dataKr=iso=>{const d=new Date(iso),r=new Date().getFullYear()===d.getFullYear();return d.toLocaleDateString("pl-PL",r?{timeZone:"Europe/Warsaw",day:"2-digit",month:"2-digit"}:{timeZone:"Europe/Warsaw"})};   // (20.12) krótka data przy autorze – mieści się w linijce jak „3 dni” w tawerna.js
const krotko=(s,n)=>{s=String(s||"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n-1).replace(/\s+\S*$/,"")+"…":s};
// (20.12) treść z formatowaniem od razu – tak samo jak fmt() / fmtPlain() w tawerna.js (**pogrubienie**, *kursywa*, „## nagłówek”, listy, [zwijane: …]).
// Było: Google, podgląd linku i pierwsza sekunda wczytywania pokazywały surowe „**”, „##” i „[zwijane]”.
const FMRE=/(^|\n)[ \t]*(#{2,3}[ \t]|[-*•][ \t]|\d{1,2}[.)][ \t]|\[\/?zwijane|\[zdj[eę]cie[ \t]+\d|```)|\*\*[^*\n]+\*\*|(^|[\s(])\*[^*\s][^*\n]*\*/i;
const fmtIn=h=>h.split(/(<[^>]+>)/).map((p,i)=>i%2?p:p.replace(/\*\*([^*\n]+?)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s).,!?:;]|$)/g,"$1<i>$2</i>")).join("");
// (24.12) okno do kopiowania („```”) – jak kodHtml() / kodOk() w tawerna.js
const KODROLE=new Set(["admin","mod","dev","opiekun"]),kodOk=x=>KODROLE.has(x.rola);
const kodHtml=(l,ok)=>{const t=l.join("\n").replace(/^\n+|\s+$/g,"");return t?'<div class="twkod"><code>'+esc(t)+'</code>'+(ok?'<button type="button" data-act="kodkop">Kopiuj</button>':'')+'</div>':""};
// (30.12) zdjęcia w środku tekstu („[zdjęcie 2]”) – jak zdjOk() / zdjW() / zdjHtml() w tawerna.js
const ZDRE=/^\s*\[zdj[eę]cie\s+(\d{1,2})\]\s*$/i;
const zdjW=(s,z)=>{const w=new Set();let kod=false;for(const l of String(s||"").split("\n")){if(/^\s*```\s*$/.test(l)){kod=!kod;continue}const m=!kod&&ZDRE.exec(l);if(m&&z[m[1]-1])w.add(m[1]-1)}return w};
const zdjHtml=(z,n,t)=>{const u=z&&z[n-1];return u?'<div class="twgal n1 twzt"><button type="button" class="twgi" data-gal="0" aria-label="Powiększ zdjęcie '+n+'"><img src="'+esc(u)+'" alt="Zrzut ekranu '+n+' – '+esc(t)+'" loading="lazy"></button></div>':""};
function fmt(s,kop,z,tyt){s=String(s==null?"":s);if(!FMRE.test(s))return tx(s);
  let out="",par=[],lst=null,zw=0,kod=null;
  const fp=()=>{if(par.length){out+='<p>'+par.map(x=>fmtIn(tx(x))).join("<br>")+'</p>';par=[]}},fl=()=>{if(lst){out+='</'+lst+'>';lst=null}};
  for(const l of s.replace(/\r/g,"").split("\n")){let m;
    if(/^\s*```\s*$/.test(l)){if(kod){out+=kodHtml(kod,kop);kod=null}else{fp();fl();kod=[]}continue}
    if(kod){kod.push(l);continue}
    if((m=ZDRE.exec(l))){fp();fl();out+=zdjHtml(z,+m[1],tyt);continue}
    if((m=l.match(/^\s*\[zwijane:?\s*([^\]]*)\]\s*$/i))){fp();fl();out+='<details class="twzw"><summary>'+fmtIn(tx(m[1].trim()||"Więcej"))+'</summary>';zw++;continue}
    if(/^\s*\[\/zwijane\]\s*$/i.test(l)){fp();fl();if(zw){zw--;out+='</details>'}continue}
    if((m=l.match(/^\s*#{2,3}\s+(.+)$/))){fp();fl();out+='<h3>'+fmtIn(tx(m[1]))+'</h3>';continue}
    if((m=l.match(/^\s*[-*•]\s+(.+)$/))){fp();if(lst!=="ul"){fl();out+='<ul>';lst="ul"}out+='<li>'+fmtIn(tx(m[1]))+'</li>';continue}
    if((m=l.match(/^\s*(\d{1,2})[.)]\s+(.+)$/))){fp();if(lst!=="ol"){fl();out+='<ol'+(+m[1]>1?' start="'+(+m[1])+'"':'')+'>';lst="ol"}out+='<li>'+fmtIn(tx(m[2]))+'</li>';continue}
    if(!l.trim()){fp();fl();continue}
    fl();par.push(l)}
  if(kod)out+=kodHtml(kod,kop);
  fp();fl();while(zw-->0)out+='</details>';
  return '<div class="twf">'+out+'</div>'}
const fmtPlain=s=>String(s==null?"":s).replace(/^[ \t]*```[ \t]*$/gm,"").replace(/^[ \t]*\[(\/?zwijane|zdj[eę]cie[ \t]+\d)[^\]\n]*\][ \t]*$/gim,"").replace(/^[ \t]*#{2,3}[ \t]+/gm,"").replace(/\*\*([^*\n]+?)\*\*/g,"$1").replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s).,!?:;]|$)/g,"$1$2").replace(/\n{3,}/g,"\n\n").trim();
// (20.12) nagłówek nad wpisem (karta projektu / gra / dział / artykuł) od razu w gotowej stronie – tawerna.js rysuje ten sam w tym samym miejscu (bez skoku po wczytaniu)
const hue=n=>{let h=0;for(const c of String(n||"?"))h=(h*31+c.charCodeAt(0))%360;return h};
const avS=(url,name)=>'<span class="cav" style="background:hsl('+hue(name)+',70%,70%)">'+(/^https:\/\//i.test(url||"")?'<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(url)+'">':esc(String(name||"?").charAt(0).toUpperCase()))+'</span>';
const imgU=u=>/^https:\/\//.test(u||"")?u:u?"/"+String(u).replace(/^\/+/,""):"";
const hashtag=n=>"#"+String(n||"").replace(/\[[^\]]*\]/g," ").replace(/['’`]/g,"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l").replace(/Ł/g,"L").split(/[^A-Za-z0-9]+/).filter(Boolean).map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join("");
const obsS=(k,t)=>'<button type="button" class="twsmall twobs" data-act="obs" data-g="'+esc(k)+'">'+t+'</button>';
const wszS=(href,k,t)=>'<a class="twsmall" href="'+href+'" data-nav="g:'+esc(k)+'">'+t+'</a>';
const IC_PIN='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l-1 6 4 3H6l4-3z"/><path d="M12 13v8"/></svg>';
function pjCardS(w,od){const k=w.gra,g=GRY[k]||{},ver=g.ver||"",upd=g.upd&&!isNaN(new Date(g.upd))?new Date(g.upd).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw"}):"",u="/gra/"+encodeURIComponent(k)+"/";
  let o=0,n=0;for(const x of od)if(x.typ==="blad"){if(x.stan==="otwarty")o++;else n++}
  return '<section class="pjc">'+(g.img?'<a class="pjim" href="'+u+'"><img src="'+esc(imgU(g.img))+'" alt=""></a>':'')+'<div class="pjci">'+
    '<div class="pjh">📦 Temat projektu <span class="n"><i class="pjdot">·</i> prowadzi <b>'+esc(w.author||"twórca")+'</b>'+badge(w)+'</span></div>'+
    '<h2><a href="'+u+'">'+esc(g.n||k)+'</a></h2>'+
    '<div class="pjr">'+(ver?'<span class="pjp">Wersja <b>'+esc(ver)+'</b>'+(upd?' · '+upd:'')+'</span>':'')+(g.st?'<span class="pjp">'+esc(g.st)+'</span>':'')+
      '<button type="button" class="pjp bug" data-pjf="otw">🐞 Otwarte błędy: '+o+'</button><button type="button" class="pjp ok" data-pjf="nap">✅ Naprawione: '+n+'</button></div>'+
    '<div class="pjb"><a class="pob" href="'+u+'">⬇ Pobierz'+(ver?" "+esc(ver):"")+'</a>'+obsS(k,"Obserwuj grę")+'<a class="twsmall pjall" href="/tawerna/gra/'+encodeURIComponent(k)+'/" data-nav="g:'+esc(k)+'">Wszystkie wpisy o grze</a></div></div>'+
    (g.zm&&g.zmV&&g.zmV===ver?'<details class="pjzm"><summary>📝 Co nowego w wersji '+esc(ver)+'</summary><p>'+esc(g.zm).replace(/\n/g,"<br>")+'</p></details>':'')+'</section>'}
// (22.12) karta projektu twórcy (dane z w.pj, nie z katalogu) – ten sam układ co pjCardT() w tawerna.js
const PJE={trakcie:"W trakcie",testy:"Testy",gotowe:"Gotowe"},PJCO={napisy:"Napisy",dubbing:"Dubbing",grafiki:"Grafiki"};
const mies=m=>m===1?"miesiąca":"miesięcy";
function pjCardP(w,od){const p=w.pj,k=w.gra,g=k&&GRY[k]||null,n=g?g.n:p.nazwa||w.tytul,u=k?"/gra/"+encodeURIComponent(k)+"/":"",h=hue(n),proc=Math.max(0,Math.min(100,+p.proc||0));
  let host="";try{const x=new URL(p.link);if(x.protocol==="https:")host=x.hostname.replace(/^www\./,"")}catch(e){}
  const pob=host&&p.etap!=="trakcie";let o=0,na=0;for(const x of od)if(x.typ==="blad"){if(x.stan==="otwarty")o++;else na++}
  const ost=Math.max(...od.filter(x=>x.typ==="wydanie"||x.typ==="nowosc").map(x=>+new Date(x.created_at)),+new Date(p.zm)||0,+new Date(w.created_at)||0),dni=(Date.now()-ost)/864e5,m=Math.floor(dni/30.4);
  const stoi=p.etap!=="gotowe"&&dni>=90?"Bez zmian od "+(m<12?m+" "+mies(m):"ponad roku"):"";
  return '<section class="pjc">'+(g&&g.img?'<a class="pjim" href="'+u+'"><img src="'+esc(imgU(g.img))+'" alt=""></a>':'<span class="pjim"><span class="pjkf duzy'+(String(n).length>28?" dl":"")+'" style="background:linear-gradient(135deg,hsl('+h+',45%,20%),hsl('+((h+35)%360)+',50%,38%) 60%,hsl('+((h+75)%360)+',60%,58%))" aria-hidden="true">'+esc(n)+'</span></span>')+'<div class="pjci">'+
    '<div class="pjh">📦 Temat projektu <span class="n"><i class="pjdot">·</i> prowadzi <b>'+esc(w.author||"twórca")+'</b><span class="pjtw">TWÓRCA</span></span></div>'+
    '<h2>'+(u?'<a href="'+u+'">'+esc(n)+'</a>':esc(n))+'</h2>'+
    '<div class="pjr">'+(p.etap!=="trakcie"&&p.wer?'<span class="pjp">Wersja <b>'+esc(p.wer)+'</b></span>':'')+(PJE[p.etap]&&p.etap!=="trakcie"?'<span class="pjet '+p.etap+'">'+PJE[p.etap]+'</span>':'')+'<span class="pjp">'+esc(p.plat||"PC")+'</span><span class="pjp">'+(Array.isArray(p.co)?p.co:[]).map(x=>PJCO[x]||"").filter(Boolean).join(", ")+'</span>'+
      '<button type="button" class="pjp bug" data-pjf="otw">🐞 Otwarte błędy: '+o+'</button>'+(na?'<button type="button" class="pjp ok" data-pjf="nap">✅ Naprawione: '+na+'</button>':'')+(stoi?'<span class="pjp pjst">'+stoi+'</span>':'')+'</div>'+
    (p.etap==="trakcie"?'<div class="pjpt"><div><span>Postęp tłumaczenia</span><b>'+proc+'%</b></div><i class="pjbar"><i style="width:'+proc+'%"></i></i></div>':'')+
    '<div class="pjb">'+(pob?'<a class="pob" href="'+esc(p.link)+'" target="_blank" rel="nofollow ugc noopener noreferrer">⬇ Pobierz'+(p.wer?" "+esc(p.wer):"")+' ↗</a>':'')+obsS("p:"+w.id,"Obserwuj projekt")+(k?'<a class="twsmall pjall" href="/tawerna/gra/'+encodeURIComponent(k)+'/" data-nav="g:'+esc(k)+'">Wszystkie wpisy o grze</a>':'')+'</div></div></section>'}
// (2.01.2027) dział „Prośby o spolszczenia”: karta prośby – ten sam układ co proCard() w tawerna.js
const PRO="d:prosby",jestPro=w=>w.gra===PRO&&!!w.pr&&!!w.pr.nazwa,PROSN={mamy:"✓ Mamy spolszczenie",of:"✓ Jest polska wersja",tlum:"🛠️ W trakcie tłumaczenia"};
const IC_KC='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>';
const proIle=n=>n===1?"Czeka 1 osoba":n%10>1&&n%10<5&&(n%100<12||n%100>14)?"Czekają "+n+" osoby":"Czeka "+n+" osób";
function proKat(n,p){const q=slug(n),W={mamy:3,of:2,tlum:1};let o=null;if(!q)return null;
  for(const k in GRY){const g=GRY[k];if(slug(g.n)!==q||!String(g.pl).split(",").some(x=>{x=x.trim();return x===p||x==="PC Steam"&&p==="PC"}))continue;const s=g.of?"of":/^(W trakcie|Zapowiedź)$/.test(g.st)?"tlum":"mamy";if(!o||W[s]>W[o.s])o={k,s,img:g.img}}return o}
function proCardS(w){const n=w.pr.nazwa,c=proKat(n,w.pr.plat),u=c?"/gra/"+encodeURIComponent(c.k)+"/":"",h=hue(n);
  return '<section class="pjc prokar">'+(c&&c.img?'<a class="pjim" href="'+u+'"><img src="'+esc(imgU(c.img))+'" alt=""></a>':'<span class="pjim"><span class="pjkf duzy'+(String(n).length>28?" dl":"")+'" style="background:linear-gradient(135deg,hsl('+h+',45%,20%),hsl('+((h+35)%360)+',50%,38%) 60%,hsl('+((h+75)%360)+',60%,58%))" aria-hidden="true">'+esc(n)+'</span></span>')+'<div class="pjci">'+
    '<div class="pjh">🙏 Prośba o spolszczenie</div><h2>'+(u?'<a href="'+u+'">'+esc(n)+'</a>':esc(n))+'</h2>'+
    '<div class="pjr"><span class="pjp">'+esc(w.pr.plat||"")+'</span><span class="pjp">'+proIle(1+(+w.serca||0))+'</span>'+(c?'<span class="prst '+c.s+'">'+PROSN[c.s]+'</span>':'')+'</div>'+
    '<div class="pjb">'+(c&&c.s!=="tlum"?'<a class="prob jest" href="'+u+'">Zobacz grę →</a>':'<button type="button" class="prob" data-act="proczekam" data-id="'+w.id+'">'+IC_KC+'<span>Też czekam</span></button>')+'<a class="twsmall pjall" href="/tawerna/d/prosby/" data-nav="g:'+PRO+'">Wszystkie prośby</a></div></div></section>'}
function headS(w,od){const k=w.gra;if(w.rodzaj==="projekt"&&w.pj)return pjCardP(w,od);if(!k)return "";if(jestPro(w))return proCardS(w);
  const m=/^news:(.+)$/.exec(k);
  if(m){const a=ARTN0[m[1]]||{},d=a.d&&!isNaN(new Date(a.d))?new Date(a.d).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric"}):"";
    return '<div class="twgame twgh twnh twhg">'+(a.i?'<img src="'+esc(imgU(a.i))+'" alt="">':'<span class="twini">📰</span>')+'<div class="twgt"><span class="d">Wpis o artykule · 📰 Aktualności'+(d?' · '+esc(d):'')+'</span><h2>'+esc(a.t||"Artykuł "+m[1].replace(/-/g," "))+'</h2>'+(a.c?'<span class="d">'+esc(a.c)+'</span>':'')+'</div>'+
      '<div class="twgb"><a class="twsmall" href="/aktualnosci/'+encodeURIComponent(m[1])+'/">Czytaj artykuł</a>'+obsS(k,"Obserwuj")+wszS("/tawerna/artykul/"+encodeURIComponent(m[1])+"/",k,"Wszystkie wpisy o artykule")+'</div></div>'}
  const dz=DZ[k];
  if(dz)return '<div class="twgame twgh twdzh" id="twdzh"><span class="twini twdzik" aria-hidden="true">'+esc(dz.ik)+'</span><div class="twgt"><span class="d">Wpis w dziale</span><h2>'+esc(dz.n)+'</h2></div>'+
    '<div class="twgb">'+obsS(k,"Obserwuj dział")+wszS("/tawerna/d/"+encodeURIComponent(dz.slug)+"/",k,"Wszystkie wpisy w dziale")+'</div></div>';
  const g=GRY[k]||{n:k};   // gry nie ma w katalogu – tawerna.js też pokazuje nagłówek (z adresem jako nazwą)
  if(w.rodzaj==="projekt"&&GRY[k])return pjCardS(w,od);
  const ini=String(g.n).replace(/[^\p{L}\p{N} ]/gu,"").split(/\s+/).slice(0,2).map(x=>x.charAt(0)).join("").toUpperCase();
  return '<div class="twgame twgh twhg">'+(g.img?'<img src="'+esc(imgU(g.img))+'" alt="">':'<span class="twini">'+esc(ini)+'</span>')+
    '<div class="twgt"><span class="d">Wpis o grze'+(g.pl?' · '+esc(g.pl):'')+'</span><h2>'+esc(g.n)+'</h2><span class="d">'+esc(hashtag(g.n))+'</span></div>'+
    '<div class="twgb"><a class="twsmall" href="/gra/'+encodeURIComponent(k)+'/">Strona gry i spolszczenie</a>'+obsS(k,"Obserwuj grę")+wszS("/tawerna/gra/"+encodeURIComponent(k)+"/",k,"Wszystkie wpisy o grze")+'</div></div>'}
// (16.12, właściciel) jeden przycisk „🔥 Okazje” na pasku (za Tawerną): Super okazje + Darmowe gry (zakładki na stronie) – tam podświetlony on, nie Tawerna
const FLAMA='<svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true" style="vertical-align:-.28em;margin-right:2px;flex:none"><path d="M12 1.8c.9 3.4 4.3 5.6 5.6 8.9 1.4 3.6-.2 8-4 9.3-3.6 1.3-7.8-.8-8.6-4.6-.5-2.4.3-4.6 1.8-6.2.2 1.5 1 2.6 2.2 3C8.6 8.3 10 4.6 12 1.8z" fill="#f0431f" stroke="rgba(0,0,0,.3)" stroke-width=".8"/><path d="M12.4 11.2c.5 1.7 2.6 3 2.6 5.3 0 1.9-1.4 3.4-3.2 3.4s-3.1-1.3-3.1-3.1c0-1.4.8-2.4 1.6-3.1.1 1 .6 1.7 1.3 1.9-.2-1.6.2-3.2.8-4.4z" fill="#ffd23f"/></svg>';   // (17.12) płomień rysowany (emoji 🔥 słabo widać na czerwonym przycisku)
const HX=[["/okazje/",FLAMA+"Okazje"]];   // (16.12) Okazje = osobna strona /okazje/ (stare /tawerna/d/okazje/ i /tawerna/d/darmowe-gry/ przekierowują)
const btns=(u)=>{const ak=/\/okazje\/$/.test(String(u||""))?HX[0]:null;return '<div class="btns"><a class="btn" href="/#katalog">Katalog gier</a><a class="btn" href="/aktualnosci/">Aktualności</a><a class="btn'+(ak?'':' pri on')+'" href="/tawerna/">Tawerna</a>'+HX.map(x=>'<a class="btn hx'+(x===ak?' pri on':'')+'" href="'+x[0]+'">'+x[1]+'</a>').join("")+'<a class="btn" href="/#/glosowanie">Głosowanie</a><a class="btn" href="/#/oceny">Oceny</a><a class="btn" href="/#/dodaj">Dodaj spolszczenie</a>'+DC+'</div>'};

function page({title,desc,url,main,image,ld,w,robots,mcls}){
  return '<!DOCTYPE html>\n<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'+
  '<title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(url)+'"><meta name="robots" content="'+(robots||"index,follow,max-image-preview:large")+'"><meta name="theme-color" content="#14120f">\n'+
  '<meta property="og:site_name" content="GryPoPolsku.pl"><meta property="og:locale" content="pl_PL"><meta property="og:type" content="'+(w?"article":"website")+'"><meta property="og:title" content="'+esc(title.replace(/ – GryPoPolsku\.pl$/,""))+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:image" content="'+esc(image)+'">\n'+
  '<meta name="twitter:card" content="summary"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(desc)+'">\n'+
  (ld?'<script type="application/ld+json">'+JSON.stringify(ld).replace(/</g,"\\u003c")+'</script>\n':'')+
  '<link rel="stylesheet" href="/aktualnosci/news.css?v='+V.css+'"><link rel="stylesheet" href="/tawerna/tawerna.css?v='+V.tcss+'"><script src="/aktualnosci/theme.js?v='+V.theme+'"></script></head>\n'+
  '<body data-page="tawerna"'+(w?' data-w="'+w+'"':'')+'>\n<div class="wrap">\n'+
  '<header class="hbar"><div class="hlogo"><div class="lh"><a href="/" class="logo" aria-label="GryPoPolsku – strona główna">GryPoPolsku<span>.pl</span></a></div><p class="tag">Katalog fanowskich polskich wersji językowych gier</p></div>\n'+btns(url)+'<div class="hright"><div class="uchip" id="uchip"></div>'+HDR_H+THEMES_HTML+'</div></header>\n'+
  '<main class="main tw'+(mcls?' '+mcls:'')+'" id="tw">'+main+'</main>\n'+
  '<footer>'+FPL+STOPKA+'</footer>\n</div>\n'+
  '<script src="/lib/supabase-js-2.58.0/supabase.js"></script><script src="/aktualnosci/news.js?v='+V.js+'"></script><script src="/tawerna/tawerna.js?v='+V.tjs+'"></script><script src="/aktualnosci/decor.js?v='+V.decor+'"></script><script src="/licznik.js?v='+V.licz+'" defer></script><script defer src="https://statystyki.grypopolsku.pl/licznik.js" data-website-id="6a87bf5d-7914-402e-b88f-2857f499931e" data-domains="grypopolsku.pl"></script>\n</body></html>\n'}

const kolumny=srodek=>'<aside class="twl" id="twl"></aside><section class="twc" id="twc">'+srodek+'</section><aside class="twr" id="twra"><div class="twrc" id="twr"></div></aside>';
fs.mkdirSync(OUT,{recursive:true});

// strona główna Tawerny – lista dla Google: ostatnie wpisy jako zwykłe linki (tawerna.js zamienia je na pełną listę)
const naLiscie=wpisy.slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,40);
const listaHtml='<h1 class="pt" style="margin:0">Tawerna – pytania, pomoc i rozmowy o spolszczeniach</h1><div id="twlist" class="twc">'+(naLiscie.length?naLiscie.map(w=>
  '<article class="twp"><div class="twbody"><div class="twmeta">'+(jestPro(w)?'':'<span class="twrz r-'+esc(w.rodzaj)+'">'+esc(RZ[w.rodzaj]||"Wpis")+'</span>')+(w.gra?'<span class="twga">'+esc(gaNazwa(w.gra))+'</span>':'')+(w.rozwiazanie_id?'<span class="twok">✓ Rozwiązane</span>':'')+'</div>'+
  '<h2><a href="/tawerna/'+wSlug(w)+'/">'+esc(w.tytul)+'</a></h2>'+(w.tresc?'<p class="twtx twcut">'+esc(krotko(fmtPlain(w.tresc),220))+'</p>':'')+'</div></article>').join(""):'<div class="twsk"></div><div class="twsk"></div>')+'</div>';
const listDesc="Tawerna GryPoPolsku.pl: zadaj pytanie o spolszczenie, zgłoś problem ze spolszczeniem, pokaż zrzuty i poradniki. Odpowiadają gracze i twórcy spolszczeń.";
fs.writeFileSync(path.join(OUT,"index.html"),page({title:"Tawerna – pytania i pomoc ze spolszczeniami – GryPoPolsku.pl",desc:listDesc,url:SITE+"/tawerna/",main:kolumny(listaHtml),image:SITE+"/icon-192.png",
  ld:{"@context":"https://schema.org","@type":"CollectionPage",name:"Tawerna – GryPoPolsku.pl",url:SITE+"/tawerna/",inLanguage:"pl"}}));

// (10.12) strony list z ładnym adresem – nagłówek i ostatnie wpisy jako zwykłe linki (tawerna.js rysuje pełną listę):
//   działy /tawerna/d/<adres>/, gry z wpisami /tawerna/gra/<adres gry>/, artykuły z wpisami /tawerna/artykul/<adres>/ (stary „?gra=” przekierowuje tawerna.js / 404.html)
const ARTN={},ARTN0={};try{for(const n of JSON.parse(fs.readFileSync(path.join("aktualnosci","spis.json"),"utf8")))if(n&&n.s){ARTN[n.s]=n.t||n.s;ARTN0[n.s]=n}}catch(e){}
function listaStrona({dir,url,h1,opis,title,desc,wd,robots}){
  const main='<h1 class="pt" style="margin:0">'+esc(h1)+'</h1>'+(opis?'<p class="twtx">'+esc(opis)+'</p>':'')+'<div id="twlist" class="twc">'+(wd.length?wd.map(w=>
    '<article class="twp"><div class="twbody"><div class="twmeta">'+(jestPro(w)?'<span class="twrz">'+esc(w.pr.plat||"PC")+' · '+proIle(1+(+w.serca||0))+'</span>':'<span class="twrz r-'+esc(w.rodzaj)+'">'+esc(RZ[w.rodzaj]||"Wpis")+'</span>')+(w.rozwiazanie_id?'<span class="twok">✓ Rozwiązane</span>':'')+'</div>'+
    '<h2><a href="/tawerna/'+wSlug(w)+'/">'+esc(w.tytul)+'</a></h2>'+(w.tresc?'<p class="twtx twcut">'+esc(krotko(fmtPlain(w.tresc),220))+'</p>':'')+'</div></article>').join(""):'<div class="twsk"></div><div class="twsk"></div>')+'</div>';
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,"index.html"),page({title,desc,url,main:kolumny(main),image:SITE+"/icon-192.png",
    ld:{"@context":"https://schema.org","@type":"CollectionPage",name:title,url,inLanguage:"pl"},robots:robots||(wd.length?null:"noindex,follow")}))}
const wpisyO=k=>wpisy.filter(w=>wDziale(w,k)).sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))).slice(0,40);
const sprzataj=(d,zostaw)=>{if(fs.existsSync(d))for(const e of fs.readdirSync(d,{withFileTypes:true}))if(e.isDirectory()&&!zostaw.has(e.name))fs.rmSync(path.join(d,e.name),{recursive:true,force:true})};
const DZDIR=path.join(OUT,"d"),GRDIR=path.join(OUT,"gra"),ARDIR=path.join(OUT,"artykul");
const OKZ={okazje:"",["darmowe-gry"]:"#za-darmo"};   // (16.12) te działy mają osobną stronę /okazje/
const przekieruj=(dir,cel)=>{fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,"index.html"),'<!DOCTYPE html>\n<html lang="pl"><head><meta charset="utf-8"><title>Okazje – GryPoPolsku.pl</title><link rel="canonical" href="'+SITE+'/okazje/">'+
  '<script>location.replace("/okazje/"+location.search+(location.hash||'+JSON.stringify(cel)+'))</script><meta http-equiv="refresh" content="0;url=/okazje/'+cel+'"></head><body><p><a href="/okazje/'+cel+'">Okazje – GryPoPolsku.pl</a></p></body></html>\n')};
for(const sl of Object.keys(OKZ))przekieruj(path.join(DZDIR,sl),OKZ[sl]);
{const OKDESC="Darmowe gry do odebrania (Epic, Steam, GOG…) i promocje na gry z naszego katalogu spolszczeń – tylko oficjalne sklepy, ceny w złotówkach, odświeżane co 30 minut.";
  fs.mkdirSync("okazje",{recursive:true});
  // (29.12) gość bez pamięci przeglądarki widział 3 puste ramki, a po sekundzie np. 4 gry w dwóch rzędach – strona zjeżdżała (alert strażnika). Lista jest więc od razu w stronie
  const D0=Array.isArray(darmo)?'<script id="okdr0" type="application/json">'+JSON.stringify(darmo).replace(/</g,"\\u003c")+'</script>':"";
  fs.writeFileSync(path.join("okazje","index.html"),page({title:"Okazje – darmowe gry i promocje – GryPoPolsku.pl",desc:OKDESC,url:SITE+"/okazje/",mcls:"okp",image:SITE+"/icon-192.png",
    main:'<section class="twc" id="twc"><div class="okph"><h1><svg viewBox="0 0 24 24" width="1.25em" height="1.25em" aria-hidden="true" style="vertical-align:-.22em;margin-right:6px;flex:none"><path d="M12 1.8c.9 3.4 4.3 5.6 5.6 8.9 1.4 3.6-.2 8-4 9.3-3.6 1.3-7.8-.8-8.6-4.6-.5-2.4.3-4.6 1.8-6.2.2 1.5 1 2.6 2.2 3C8.6 8.3 10 4.6 12 1.8z" fill="#f0431f" stroke="rgba(0,0,0,.3)" stroke-width=".8"/><path d="M12.4 11.2c.5 1.7 2.6 3 2.6 5.3 0 1.9-1.4 3.4-3.2 3.4s-3.1-1.3-3.1-3.1c0-1.4.8-2.4 1.6-3.1.1 1 .6 1.7 1.3 1.9-.2-1.6.2-3.2.8-4.4z" fill="#ffd23f"/></svg>Okazje</h1><p>Darmowe gry do odebrania i promocje na gry z naszego katalogu – tylko oficjalne sklepy.</p></div></section>'+D0,
    ld:{"@context":"https://schema.org","@type":"CollectionPage",name:"Okazje – darmowe gry i promocje",url:SITE+"/okazje/",inLanguage:"pl"}}))}
for(const k of Object.keys(DZ)){const d=DZ[k],url=SITE+"/tawerna/d/"+d.slug+"/";if(d.slug in OKZ)continue;
  listaStrona({dir:path.join(DZDIR,d.slug),url,h1:d.ik+" "+d.n+" – dział Tawerny",opis:d.opis,title:d.n+" – dział Tawerny – GryPoPolsku.pl",desc:d.opis||("Dział „"+d.n+"” w Tawernie GryPoPolsku.pl – rozmowy graczy."),wd:wpisyO(k)})}
sprzataj(DZDIR,new Set(Object.values(DZ).map(d=>d.slug).concat(Object.keys(OKZ))));   // schowany / usunięty dział
const kluczeZ=[...new Set(wpisy.map(w=>w.gra).filter(Boolean))];
const GRYZ=kluczeZ.filter(k=>GRY[k]&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k)),ARTZ=kluczeZ.map(k=>/^news:([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(k)).filter(Boolean).map(m=>m[1]);
for(const k of GRYZ){const g=GRY[k],url=SITE+"/tawerna/gra/"+k+"/";
  listaStrona({dir:path.join(GRDIR,k),url,h1:"Rozmowy o grze "+g.n,opis:"",title:g.n+" – rozmowy i pomoc w Tawernie – GryPoPolsku.pl",desc:"Pytania, pomoc i rozmowy graczy o spolszczeniu "+g.n+" w Tawernie GryPoPolsku.pl.",wd:wpisyO(k)})}
sprzataj(GRDIR,new Set(GRYZ));
for(const sl of ARTZ){const t=ARTN[sl]||sl.replace(/-/g," "),url=SITE+"/tawerna/artykul/"+sl+"/";   // rozmowa jest też pod artykułem – ta lista tylko dla ludzi (noindex)
  listaStrona({dir:path.join(ARDIR,sl),url,h1:"Rozmowy o wpisie: "+t,opis:"",title:t+" – rozmowy w Tawernie – GryPoPolsku.pl",desc:"Rozmowy graczy o wpisie „"+t+"” z Aktualności GryPoPolsku.pl.",wd:wpisyO("news:"+sl),robots:"noindex,follow"})}
sprzataj(ARDIR,new Set(ARTZ));

// strony wpisów
const zrobione=new Set();
for(const w of wpisy){
  const s=wSlug(w),url=SITE+"/tawerna/"+s+"/",od=odpW[w.id]||[],g=w.gra&&GRY[w.gra],dz=w.gra&&DZ[w.gra];zrobione.add(s);
  const pro=jestPro(w),desc=krotko((pro?"Gracze proszą o spolszczenie gry "+w.pr.nazwa+" ("+w.pr.plat+"). Też na nie czekasz? Dopisz się w Tawernie. ":"")+fmtPlain(w.tresc)||(RZ[w.rodzaj]+(g?" – "+g.n:"")+": "+w.tytul),155)||w.tytul;
  const sol=w.rozwiazanie_id&&od.find(o=>o.id===w.rozwiazanie_id);
  const zdj=(Array.isArray(w.zdjecia)?w.zdjecia:[]).filter(u=>/^https:\/\/cdn\.grypopolsku\.pl\/tawerna\//.test(u)).slice(0,8),wTek=zdjW(w.tresc,zdj);
  const siatka=z=>'<div class="twgal n'+z.length+'">'+z.map((x,i)=>'<button type="button" class="twgi" data-gal="'+i+'" aria-label="Powiększ zdjęcie '+(i+1)+'"><img src="'+esc(x.u)+'" alt="Zrzut ekranu '+x.n+' – '+esc(w.tytul)+'" loading="lazy"></button>').join("")+'</div>';
  const pod=zdj.map((u,i)=>({u,n:i+1})).filter((x,i)=>!wTek.has(i)),galeria=(pod.length?siatka(pod.slice(0,4)):"")+(pod.length>4?siatka(pod.slice(4)):"");
  // (30.12) karty jak w tawerna.js (drawThread: one / grp): odpowiedź = .twog, odpowiedzi na nią w .twod, rozwiązanie na górze
  const poId=new Map(od.map(o=>[o.id,o])),dzieci=new Map(),gora=[];
  for(const o of od){let p=o.parent_id,n=0;while(p&&poId.get(p)&&poId.get(p).parent_id&&n++<20)p=poId.get(p).parent_id;
    if(p&&poId.has(p)){if(!dzieci.has(p))dzieci.set(p,[]);dzieci.get(p).push(o)}else gora.push(o)}
  const jedna=(o,rep)=>'<div class="twa'+(rep?" rep":"")+(o.typ==="wydanie"||o.typ==="nowosc"?" pjrel":"")+'" id="odp-'+o.id+'"><div class="twam">'+
    '<div class="twau"><b>'+esc(o.author||"Gracz")+'</b>'+badge(o)+'<span class="d">· '+dataPl(o.created_at)+'</span></div><div class="twtx">'+fmt(o.tresc,kodOk(o))+'</div></div></div>';
  const grupa=o=>'<div class="twog'+(o.typ==="wydanie"||o.typ==="nowosc"?" rel":"")+'">'+jedna(o,false)+(dzieci.has(o.id)?'<div class="twod">'+dzieci.get(o.id).map(k=>jedna(k,true)).join("")+'</div>':'')+'</div>';
  const solG=sol||null,reszta=gora.filter(o=>o!==solG),odpH='<h3>Odpowiedzi ('+od.length+')</h3>',samo=!!solG&&w.rodzaj!=="projekt"&&!reszta.length;
  const odpHtml=(samo?'<div class="twbox twans" id="odpowiedzi">'+odpH+'</div>':'')+(solG?'<div class="twbox twsolbox" id="rozwiazanie"><div class="twsolh">✓ Rozwiązanie · ta odpowiedź pomogła</div>'+grupa(solG)+'</div>':'')+
    (samo?'':'<div class="twbox twans" id="odpowiedzi">'+odpH+reszta.map(grupa).join("")+'</div>');
  const nw=/^news:(.+)$/.exec(w.gra||""),nwT=nw?(ARTN[nw[1]]||"Artykuł "+nw[1].replace(/-/g," ")):"";
  const art='<a class="twback" href="/tawerna/">← Tawerna</a><div id="twth" data-pre="1">'+headS(w,od)+'<article class="twp'+(w.przypiety?" pin":"")+'" id="wpis"><div class="twbody">'+
    '<div class="twmeta">'+(w.przypiety?'<span class="twpinl">'+IC_PIN+(w.gra&&!w.przypiety_wszedzie?' Przypięte przy '+(/^news:/.test(w.gra)?"artykule":"grze"):' Przypięte')+'</span>':'')+(pro?'':'<span class="twrz r-'+esc(w.rodzaj)+'">'+esc(RZ[w.rodzaj]||"Wpis")+'</span>')+(g?'<a class="twga" href="/tawerna/gra/'+esc(w.gra)+'/">'+esc(g.n)+'</a>':dz?'<a class="twga twgadz" href="/tawerna/d/'+esc(dz.slug)+'/">'+esc(dz.ik+" "+dz.n)+'</a>':nw?'<a class="twga" href="/tawerna/artykul/'+esc(nw[1])+'/">📰 '+esc(nwT.length>42?nwT.slice(0,40)+"…":nwT)+'</a>':w.gra?'<a class="twga" href="/tawerna/gra/'+esc(w.gra)+'/">'+esc(w.gra)+'</a>':'')+(w.rozwiazanie_id?'<span class="twok">✓ Rozwiązane</span>':'')+(w.trafne?'<span class="twtraf">🏅 Trafne zgłoszenie</span>':'')+'</div>'+
    '<div class="twau">'+avS(w.avatar_url,w.author)+'<b>'+esc(w.author||"Gracz")+'</b>'+badge(w)+'<span class="d">· '+dataKr(w.created_at)+'</span>'+(w.edited_at?'<span class="twed">(edytowano)</span>':'')+'</div>'+(w.bez_tytulu||pro?'<h1 class="twsr">':'<h1>')+esc(w.tytul)+'</h1>'+(w.tresc?'<div class="twtx">'+fmt(w.tresc,kodOk(w),zdj,w.tytul)+'</div>':'')+galeria+
    '</div></article>'+odpHtml+'</div>';
  // (2.12) Google (Search Console): autor wpisu/odpowiedzi musi mieć „url” – link do jego profilu w Tawernie
  const autorLd=x=>{const o={"@type":"Person",name:x.author||"Gracz"};if(/^[0-9a-f-]{36}$/i.test(x.user_id||""))o.url=SITE+"/tawerna/?profil="+x.user_id;return o};
  const ld={"@context":"https://schema.org","@type":"DiscussionForumPosting",headline:w.tytul,text:fmtPlain(w.tresc)||w.tytul,url,datePublished:w.created_at,dateModified:w.edited_at||w.ostatnia_akt||w.created_at,author:autorLd(w),inLanguage:"pl",
    interactionStatistic:[{"@type":"InteractionCounter",interactionType:"https://schema.org/CommentAction",userInteractionCount:od.length},{"@type":"InteractionCounter",interactionType:"https://schema.org/LikeAction",userInteractionCount:+w.serca||0}],
    comment:od.slice(0,50).map(o=>({"@type":"Comment",text:fmtPlain(o.tresc),datePublished:o.created_at,author:autorLd(o)}))};
  if(g)ld.about={"@type":"VideoGame",name:g.n,url:SITE+"/gra/"+w.gra+"/"};
  const dir=path.join(OUT,s);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,"index.html"),page({title:w.tytul+" – Tawerna – GryPoPolsku.pl",desc,url,main:kolumny(art),image:zdj[0]||g&&g.img||SITE+"/icon-192.png",ld:zdj.length?Object.assign(ld,{image:zdj}):ld,w:w.id,
    robots:(w.tresc||"").length<20&&!od.length?"noindex,follow":null}));   // pusty wpis bez odpowiedzi – Google go nie pokazuje (jest w Tawernie dla ludzi)
}
// sprzątanie: usunięte wpisy i stare adresy po zmianie tytułu (stary link i tak trafi do wpisu – 404.html przekierowuje po numerze)
for(const e of fs.readdirSync(OUT,{withFileTypes:true}))if(e.isDirectory()&&/^\d+(-|$)/.test(e.name)&&!zrobione.has(e.name))fs.rmSync(path.join(OUT,e.name),{recursive:true,force:true});

// sitemap
let sm=fs.existsSync(SITEMAP)?fs.readFileSync(SITEMAP,"utf8"):'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n';
sm=sm.replace(/<url>\s*<loc>[^<]*\/(tawerna|okazje)\/[^<]*<\/loc>[\s\S]*?<\/url>\s*/g,"");
const lm=iso=>String(iso||new Date().toISOString()).slice(0,10);
sm=sm.replace("</urlset>",'<url><loc>'+SITE+'/tawerna/</loc><lastmod>'+lm(wpisy.map(w=>w.ostatnia_akt||w.created_at).sort().pop())+'</lastmod><changefreq>hourly</changefreq><priority>0.8</priority></url>\n'+
  '<url><loc>'+SITE+'/okazje/</loc><lastmod>'+lm()+'</lastmod><changefreq>hourly</changefreq><priority>0.7</priority></url>\n'+
  Object.keys(DZ).filter(k=>!(DZ[k].slug in OKZ)&&wpisy.some(w=>wDziale(w,k))).concat(GRYZ).map(k=>'<url><loc>'+SITE+'/tawerna/'+(DZ[k]?'d/'+DZ[k].slug:'gra/'+k)+'/</loc><lastmod>'+lm(wpisy.filter(w=>wDziale(w,k)).map(w=>w.ostatnia_akt||w.created_at).sort().pop())+'</lastmod><changefreq>daily</changefreq><priority>0.6</priority></url>\n').join("")+
  wpisy.filter(w=>(w.tresc||"").length>=20||(odpW[w.id]||[]).length).map(w=>'<url><loc>'+SITE+'/tawerna/'+wSlug(w)+'/</loc><lastmod>'+lm(w.ostatnia_akt||w.edited_at||w.created_at)+'</lastmod><changefreq>weekly</changefreq><priority>0.6</priority></url>\n').join("")+"</urlset>");
fs.writeFileSync(SITEMAP,sm);
console.log("Tawerna: "+wpisy.length+" wpisów, "+odp.length+" odpowiedzi");
