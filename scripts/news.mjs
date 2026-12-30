// Generuje strony Aktualności z tabeli `news` w Supabase:
//   aktualnosci/index.html (lista) i aktualnosci/<adres>/index.html (wpisy), oraz uzupełnia sitemap.xml.
// Uruchamiany przez GitHub Action razem z sync.mjs. Zmienna NEWS_FILE (test): czyta wpisy z pliku JSON zamiast z Supabase.
import fs from "node:fs";
import path from "node:path";
import {gryWTytule} from "./powiazania.mjs";
import {stopkaPlatform} from "./platformy.mjs";
import {premieryHtml} from "./premiery-widok.mjs";
const FPL=stopkaPlatform(process.env.NEWS_DATA||"spolszczenia.json");
const SB="https://qbozpokxgtspwdxvbevv.supabase.co",KEY="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
const SITE="https://grypopolsku.pl",OUT=process.env.NEWS_OUT||"aktualnosci",SITEMAP=process.env.NEWS_SITEMAP||"sitemap.xml";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SLUG=/^[a-z0-9]+(-[a-z0-9]+)*$/;
const CATS={"Premiera":"c-premiera","Nowe spolszczenie":"c-nowe","Aktualizacja":"c-akt","Podsumowanie":"c-pods","Strona":"c-strona","Ogłoszenie":"c-ogl","Newsy":"c-newsy","Plotka":"c-plotka","Zapowiedź":"c-zapow","Zwiastun":"c-zwiast","Wydarzenie":"c-wydarz","Za darmo":"c-darmo"};   // (8.12) Newsy = newsy z raportu (wątek Aktualności)

let rows;
if(process.env.NEWS_FILE){rows=JSON.parse(fs.readFileSync(process.env.NEWS_FILE,"utf8"))}
else{
  // (9.12) wszystkie opublikowane wpisy, po 1000 naraz (wcześniej limit 500 – przy 501. wpisie najstarszy znikał razem ze swoją stroną)
  rows=[];for(let off=0;;off+=1000){
  const res=await fetch(SB+"/rest/v1/news?select=*&published=eq.true&order=created_at.desc,id.desc&limit=1000&offset="+off,{headers:{apikey:KEY,Authorization:"Bearer "+KEY}});
  if(!res.ok){const t=await res.text();
    if(res.status===404||/PGRST205|42P01|does not exist|schema cache/i.test(t)){console.log("Tabela news jeszcze nie istnieje (uruchom aktualnosci.sql w Supabase). Generuję pustą listę.");rows=[];break}
    else{console.error("Błąd Supabase",res.status,t);process.exit(1)}}
  const part=await res.json();rows=rows.concat(part);if(part.length<1000)break}
}
rows=rows.filter(r=>r&&SLUG.test(r.slug||"")&&r.title&&r.body&&r.published!==false);

// (6.12) #premiery / #zwiastuny bez migania: widok wybrany ZANIM strona się narysuje (znacznik na <html> + CSS w news.css),
// przyciski filtrów poprawione zaraz po ich wczytaniu; news.js po starcie zdejmuje znacznik i dalej działa jak zwykle
// (29.12) data-prem = otwarty kalendarz premier (cała szerokość, bez bocznej kolumny), data-prw="k" = wybrany widok „Kalendarz” (pamięć pr.w)
// (11.12) + kategorie: /aktualnosci/#zapowiedz, #za-darmo… – wybrana kategoria od pierwszej klatki (data-akk + styl chowający resztę wpisów)
function kslug(c){return String(c).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function akvHead(){const m={};cats.forEach(c=>{m[kslug(c)]=c});
  return '<script>(function(){var d=document.documentElement,h=location.hash.slice(1),m='+JSON.stringify(m).replace(/</g,"\\u003c")+';try{if(h==="premiery-kalendarz"||localStorage.getItem("pr.w")==="k")d.setAttribute("data-prw","k")}catch(e){}if(/^premiery(-kalendarz)?$/.test(h)){d.setAttribute("data-akv","premiery");d.setAttribute("data-prem","")}else if(h==="zwiastuny")d.setAttribute("data-akv",h);else if(m.hasOwnProperty(h)){d.setAttribute("data-akk",h);var s=document.createElement("style");s.id="akkst";s.textContent="[data-t][data-c]:not([data-v]):not([data-c=\\""+m[h]+"\\"]),.akpg{display:none!important}";document.head.appendChild(s)}})()</script>'}
// przyciski paska poprawione zaraz po jego wczytaniu (przed resztą strony); news.js po starcie zdejmuje znaczniki i dalej działa sam
const AKV_CHIPS='<script>(function(){var d=document.documentElement,v=d.getAttribute("data-akv"),k=d.getAttribute("data-akk");if(!v&&!k)return;var q=function(s){return [].slice.call(document.querySelectorAll(s))},w=v==="premiery"?"Premiery":v==="zwiastuny"?"Zwiastuny":"";'+
  'q(".akseg [data-w]").forEach(function(b){var o=b.getAttribute("data-w")===w;b.classList.toggle("on",o);b.setAttribute("aria-pressed",o)});'+
  'if(k)q(".akbar [data-k]").forEach(function(b){var o=b.getAttribute("data-k")===k;b.classList.toggle("on",o);if(b.classList.contains("akt"))b.setAttribute("aria-pressed",o);if(o&&b.classList.contains("akpi")&&window.__akMore)__akMore(b)})})()</script>';
// (11.12) pasek jak w dużych serwisach: u góry widok (Wiadomości / Premiery / Wideo) + szukajka, pod spodem zakładki głównych kategorii,
// rzadsze kategorie w menu „Więcej” (popover; na telefonie wysuwane od dołu). Etykieta przy wpisie zostaje w liczbie pojedynczej (Zapowiedź), zakładka w mnogiej (Zapowiedzi).
const KAT_GL=[["Newsy","Newsy"],["Zapowiedź","Zapowiedzi"],["Zwiastun","Zwiastuny"],["Wydarzenie","Wydarzenia"],["Za darmo","Za darmo"],["Plotka","Plotki"]];
const KAT_WIEC=[["Ze świata gier",[["Premiera","Premiery","daty wydania gier"]]],
  ["Na GryPoPolsku",[["Nowe spolszczenie","Nowe spolszczenia","nowe gry w katalogu"],["Aktualizacja","Aktualizacje","nowe wersje spolszczeń"],["Podsumowanie","Podsumowania","tydzień w skrócie"],["Ogłoszenie","Ogłoszenia","konkursy, zmiany"],["Strona","Strona","co nowego na stronie"]]]];
const CHEV='<svg class="chv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function navHtml(p1){const jest=new Set(cats),cc=c=>CATS[c]||"c-ogl",wiec=new Set(KAT_WIEC.flatMap(s=>s[1].map(k=>k[0])));
  const gl=KAT_GL.filter(k=>jest.has(k[0])).concat(cats.filter(c=>!KAT_GL.some(k=>k[0]===c)&&!wiec.has(c)).map(c=>[c,c]));
  const sek=KAT_WIEC.map(s=>[s[0],s[1].filter(k=>jest.has(k[0]))]).filter(s=>s[1].length);
  const seg=(w,inner)=>w===""?'<button type="button" class="on" data-w="" aria-pressed="true">'+inner+'</button>':p1?'<button type="button" data-w="'+w+'" aria-pressed="false">'+inner+'</button>':'<a href="/aktualnosci/#'+(w==="Premiery"?"premiery":"zwiastuny")+'">'+inner+'</a>';
  return '<nav class="akbar" aria-label="Aktualności"><div class="akr1"><div class="akseg" role="group" aria-label="Widok">'+seg("",'<i class=ik-news></i>Wiadomości')+
    (PW&&PW.jestPr?seg("Premiery",'<i class=ik-cal></i>Premiery'):'')+(PW&&PW.jestZw?seg("Zwiastuny",'<i class=ik-film></i>Wideo'):'')+'</div>'+
    '<label class="aks"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="Szukaj w aktualnościach…" aria-label="Szukaj w aktualnościach" autocomplete="off"></label></div>'+
    '<div class="aktabs" role="group" aria-label="Kategorie"><button type="button" class="akt on" data-c="" aria-pressed="true">Wszystko</button>'+
    gl.map(k=>'<button type="button" class="akt '+cc(k[0])+'" data-c="'+esc(k[0])+'" data-k="'+kslug(k[0])+'" aria-pressed="false"><i></i>'+esc(k[1])+'</button>').join("")+
    (sek.length?'<span class="aksep"></span><button type="button" class="akt akmore" popovertarget="akpop" aria-haspopup="true" aria-expanded="false"><span>Więcej</span>'+CHEV+'</button>':'')+'</div>'+
    (sek.length?'<div class="akpop" id="akpop" popover>'+sek.map(s=>'<b>'+esc(s[0])+'</b>'+s[1].map(k=>'<button type="button" class="akpi '+cc(k[0])+'" data-c="'+esc(k[0])+'" data-k="'+kslug(k[0])+'" data-l="'+esc(k[1])+'"><i></i><span>'+esc(k[1])+'</span><em>'+esc(k[2])+'</em></button>').join("")).join("")+'</div>':'')+
    '<script>window.__akMore=function(b){var m=document.querySelector(".akmore");if(!m)return;m.className="akt akmore on "+(b.className.match(/c-[a-z]+/)||[""])[0];m.firstChild.textContent=b.getAttribute("data-l")}</script></nav>'}
const MONTHS=["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"];
function parts(iso){const d=new Date(iso);const f=new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"numeric",year:"numeric"}).formatToParts(d);const g=t=>+f.find(x=>x.type===t).value;return{d:g("day"),m:g("month"),y:g("year")}}
// (8.12) lektor AI do wpisu: aktualnosci-lektor.json { "<slug>": {plik, czas (s)} } – plik MP3 na R2 (do-r2/aktualnosci/audio/), odtwarzacz z prędkością
const LEKTOR=(()=>{try{return JSON.parse(fs.readFileSync(process.env.NEWS_LEKTOR||"aktualnosci-lektor.json","utf8"))}catch(e){return {}}})();
const LEK_V=[1,1.25,1.5];   // (8.12) wolniejsze usunięte – źle brzmiały
const mmss=s=>Math.floor(s/60)+":"+String(Math.round(s%60)).padStart(2,"0");
// (12.12, prośba właściciela) przycisk ▶ przy każdym wpisie na liście Aktualności – odtwarza lektora bez wchodzenia we wpis (news.js: lkb)
const lekOk=a=>!!(a&&/^https:\/\/cdn\.grypopolsku\.pl\/aktualnosci\/audio\/[a-z0-9-]+\.mp3$/.test(a.plik));
const LKB_SVG='<span class="lki"><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></span>';
const lekBtn=s=>{const a=LEKTOR[s];if(!lekOk(a))return"";const c=mmss(a.czas||0);
  return '<button type="button" class="lkb" data-a="'+esc(a.plik)+'" data-s="'+esc(s)+'" aria-label="Posłuchaj wpisu ('+c+')" title="Posłuchaj wpisu">'+LKB_SVG+'<span class="lkt">Posłuchaj</span><span class="lkc" data-c="'+c+'">'+c+'</span></button>'};
const lekHtml=a=>!a||!/^https:\/\/cdn\.grypopolsku\.pl\/aktualnosci\/audio\/[a-z0-9-]+\.mp3$/.test(a.plik)?"":
  '<div class="lek" id="lek"><button type="button" class="lek-p" aria-label="Posłuchaj wpisu"><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button>'+
  '<div class="lek-m"><div class="lek-t"><b>🎧 Posłuchaj wpisu</b><span class="lek-c"><span class="lek-n">0:00</span> / '+mmss(a.czas||0)+'</span></div>'+
  '<div class="lek-bar" role="slider" tabindex="0" aria-label="Przewiń nagranie" aria-valuemin="0" aria-valuemax="'+(a.czas||0)+'" aria-valuenow="0"><div class="lek-f"></div></div>'+
  '</div><div class="lek-d"><div class="lek-s" role="group" aria-label="Prędkość czytania">'+LEK_V.map(v=>'<button type="button" data-v="'+v+'"'+(v===1?' class="on"':'')+'>'+String(v).replace(".",",")+'×</button>').join("")+'</div></div>'+
  '<audio preload="none" src="'+esc(a.plik)+'"></audio></div>'+
  '<script>(function(){var b=document.getElementById("lek");if(!b)return;var au=b.querySelector("audio"),p=b.querySelector(".lek-p"),f=b.querySelector(".lek-f"),n=b.querySelector(".lek-n"),bar=b.querySelector(".lek-bar"),sb=b.querySelectorAll(".lek-s button"),v=1;'+
  'try{v=parseFloat(localStorage.getItem("lek.v"))||1}catch(e){}if(['+LEK_V.join(",")+'].indexOf(v)<0)v=1;'+
  // (11.12) Pulpit: ile osób klika „Posłuchaj” (funkcja „zdarzenie”): lk_pok = otwarty wpis z lektorem, lk_klik = włączone nagranie, lk_kon = dosłuchane (naprawdę odsłuchane ≥ 80% nagrania – przewinięcie się nie liczy).
  // Każde raz na wpis na przeglądarkę na dzień (pamięć `lek.z`), bez robotów i bez admina (gp.ja).
  'var Z={p:"lk_pok",k:"lk_klik",e:"lk_kon"};function zd(c){try{var D=new Date().toLocaleDateString("sv"),z={};try{z=JSON.parse(localStorage.getItem("lek.z")||"{}")}catch(e){}if(!z||z.d!==D||!z.k)z={d:D,k:{}};'+
  'var k=location.pathname,s=z.k[k]||"";if(s.indexOf(c)>=0)return;z.k[k]=s+c;localStorage.setItem("lek.z",JSON.stringify(z));'+
  'if(navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(navigator.userAgent)||localStorage.getItem("gp.ja")==="1")return;'+
  'if(window.gpZd&&gpZd(Z[c]))return;fetch("https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/zdarzenie",{method:"POST",keepalive:true,headers:{apikey:"sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV",Authorization:"Bearer sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV","Content-Type":"application/json"},body:JSON.stringify({p_nazwa:Z[c]})}).catch(function(){})}catch(e){}}zd("p");'+
  'function zaz(){for(var i=0;i<sb.length;i++)sb[i].classList.toggle("on",parseFloat(sb[i].getAttribute("data-v"))===v)}zaz();'+
  'function t(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+("0"+s%60).slice(-2)}'+
  'p.onclick=function(){if(au.paused){au.playbackRate=v;au.play()}else au.pause()};'+
  'au.onplay=function(){b.classList.add("gra");au.playbackRate=v;zd("k")};au.onpause=function(){b.classList.remove("gra")};au.onended=function(){b.classList.remove("gra")};'+
  'var gr=0,ost=0;au.ontimeupdate=function(){var d=au.duration||'+(a.czas||1)+',dt=au.currentTime-ost;ost=au.currentTime;if(dt>0&&dt<2)gr+=dt;if(gr>=d*.8)zd("e");f.style.width=(au.currentTime/d*100)+"%";n.textContent=t(au.currentTime);bar.setAttribute("aria-valuenow",Math.floor(au.currentTime))};'+
  'function idz(x){var r=bar.getBoundingClientRect(),d=au.duration||'+(a.czas||1)+';au.currentTime=Math.min(d,Math.max(0,(x-r.left)/r.width*d));if(au.paused){au.playbackRate=v;au.play()}}'+
  'bar.onclick=function(e){idz(e.clientX)};bar.onkeydown=function(e){if(e.key==="ArrowRight")au.currentTime+=5;else if(e.key==="ArrowLeft")au.currentTime-=5;else return;e.preventDefault()};'+
  'for(var i=0;i<sb.length;i++)sb[i].onclick=function(){v=parseFloat(this.getAttribute("data-v"));au.playbackRate=v;zaz();try{localStorage.setItem("lek.v",String(v))}catch(e){}}})()</script>';
const dateLong=iso=>{const p=parts(iso);return p.d+" "+MONTHS[p.m-1]+" "+p.y};
const cover=r=>!r.cover?"":/^img\//.test(r.cover)?"/"+r.cover:/^https:\/\//.test(r.cover)?r.cover:"";
const imgOf=r=>!r.image?"":/^img\//.test(r.image)?"/"+r.image:/^https:\/\//.test(r.image)?r.image:"";
const initials=t=>String(t).replace(/[^\p{L}\p{N} ]/gu,"").trim().split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"G.";
// (9.12) ♡ „zapisz na później” przy newsie (lista i artykuł) → Ulubione → Aktualności (ulub.js, tabela ulub_newsy)
const NHS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
const nHeart=r=>{const c=cover(r)||imgOf(r);return '<span class="ulh nul" role="button" tabindex="0" aria-pressed="false" aria-label="Zapisz na później" title="Zapisz na później (Moje ulubione → Aktualności)" data-ul="n" data-j="'+esc(JSON.stringify({slug:r.slug,t:String(r.title).slice(0,200),k:String(r.category||"").slice(0,40),img:/^(https:\/\/cdn\.grypopolsku\.pl\/|\/img\/)/.test(c)?c:"",d:String(r.created_at||"").slice(0,10)}))+'">'+NHS+'</span>'};
const coverBox=(r,u)=>{const c=cover(r);return '<a class="cov" href="'+u+'" aria-label="'+esc(r.title)+'">'+(c?'<img src="'+esc(c)+'" alt="" loading="lazy">':esc(initials(r.title)))+'</a>'};

// prosty format: pusty wiersz = akapit, "## " = nagłówek, "- " = lista, **pogrubienie**, [tekst](https://adres)
function inline(s){let t=esc(s);
  t=t.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,(m,a,u)=>'<a href="'+u+'" target="_blank" rel="noopener">'+a+'</a>');
  t=t.replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>");return t}
// (8.12) film z YouTube: akapit z samym linkiem (albo [podpis](link)) = odtwarzacz jak na stronach gier – YouTube ładuje się dopiero po kliknięciu
const YTJS='<script>function ytGo(b){if(!b||b.classList.contains("on"))return;var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+b.getAttribute("data-yt")+"?autoplay=1&rel=0";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.setAttribute("allowfullscreen","");f.title="Film z YouTube";b.innerHTML="";b.appendChild(f);b.style.cursor="default";b.removeAttribute("role");b.classList.add("on")}document.addEventListener("click",function(e){ytGo(e.target.closest&&e.target.closest(".yt"))});document.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){var b=e.target.closest&&e.target.closest(".yt");if(b&&b===e.target){e.preventDefault();ytGo(b)}}});</script>';
function ytId(u){const m=/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?:[?&#][^\s]*)?$/.exec(u);return m?m[1]:""}
function ytBlock(b,img){let txt="",u=b;const m=/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(b);if(m){txt=m[1];u=m[2]}
  const id=ytId(u);if(!id)return"";
  return '<figure class="ytf"><div role="button" tabindex="0" class="yt" data-yt="'+id+'" aria-label="Odtwórz film'+(txt?': '+esc(txt):'')+'"'+(img?' style="background-image:url(\''+esc(img)+'\')"':'')+'><span class="pl"></span></div>'+
    '<figcaption>'+(txt?'<b>'+esc(txt)+'</b> · ':'')+'<a href="https://www.youtube.com/watch?v='+id+'" target="_blank" rel="noopener">Obejrzyj na YouTube</a></figcaption></figure>'}
// (9.12) powiększenie zrzutów jak na stronach gier (ZRJS w gry.mjs): okienko nad newsem, strzałki / Esc, bez JS link otwiera sam obrazek
const GALJS='<script>(function(){document.querySelectorAll(".gal").forEach(function(g){var a=[].slice.call(g.querySelectorAll("a")),i=0,o=null,im,c;function show(){im.src=a[i].href;im.alt=a[i].querySelector("img").alt;c.textContent=(a.length>1?(i+1)+" / "+a.length+" · ":"")+im.alt}function close(){if(o){o.remove();o=null;document.removeEventListener("keydown",key)}}function key(e){if(e.key==="Escape")close();else if(e.key==="ArrowRight"){i=(i+1)%a.length;show()}else if(e.key==="ArrowLeft"){i=(i+a.length-1)%a.length;show()}}g.addEventListener("click",function(e){var t=e.target.closest("a");if(!t||a.indexOf(t)<0||e.ctrlKey||e.metaKey)return;e.preventDefault();i=a.indexOf(t);o=document.createElement("div");o.className="zlb";o.setAttribute("role","dialog");o.innerHTML=\'<img alt=""><button class="zx" type="button" aria-label="Zamknij">✕</button>\'+(a.length>1?\'<button class="zp" type="button" aria-label="Poprzedni">‹</button><button class="zn" type="button" aria-label="Następny">›</button>\':"")+\'<div class="zc"></div>\';document.body.appendChild(o);im=o.querySelector("img");c=o.querySelector(".zc");show();document.addEventListener("keydown",key);o.addEventListener("click",function(ev){var b=ev.target.closest("button");if(b&&b.classList.contains("zp")){i=(i+a.length-1)%a.length;show()}else if(b&&b.classList.contains("zn")){i=(i+1)%a.length;show()}else if(ev.target!==im)close()})})})})();</script>';
// (9.12) zrzuty / obrazki w treści: akapit z samych linii ![opis](https://cdn.grypopolsku.pl/...) (+ ew. ostatnia linia = podpis) = galeria; klik = pełny rozmiar
// (24.12) kilka obrazków w jednej linii (rozdzielonych spacją) też jest galerią – wcześniej w newsie pokazywał się surowy tekst ![](…)
function galeria(b){const ls=b.replace(/\)[ \t]+(?=!\[)/g,")\n").split("\n").map(l=>l.trim()),re=/^!\[([^\]\n]*)\]\((https:\/\/cdn\.grypopolsku\.pl\/[^\s)]+)\)$/;
  let pod="";if(ls.length>1&&!re.test(ls[ls.length-1]))pod=ls.pop();
  if(!ls.length||!ls.every(l=>re.test(l)))return"";
  return '<figure class="gal'+(ls.length%2?' nep':'')+(ls.length===1?' jed':'')+'">'+ls.map(l=>{const m=re.exec(l);return '<a href="'+esc(m[2])+'" aria-label="Powiększ zrzut"><img src="'+esc(m[2])+'" alt="'+esc(m[1])+'" loading="lazy" decoding="async" width="1600" height="900"></a>'}).join("")+
    (pod?'<figcaption>'+inline(pod)+'</figcaption>':'')+'</figure>'}
function fmt(body,img){let yt=false,gal=false;
  const h=String(body).replace(/\r/g,"").split(/\n{2,}/).map(b=>{b=b.trim();if(!b)return"";
    if(/^## /.test(b)&&!b.includes("\n"))return"<h2>"+inline(b.slice(3))+"</h2>";
    if(!b.includes("\n")){const y=ytBlock(b,img);if(y){yt=true;return y}}
    {const g=galeria(b);if(g){gal=true;return g}}
    const ls=b.split("\n");
    if(ls.every(l=>/^- /.test(l)))return"<ul>"+ls.map(l=>"<li>"+inline(l.slice(2))+"</li>").join("")+"</ul>";
    return(/^Źródł[oa]:/.test(b)?'<p class="zr">':"<p>")+ls.map(inline).join("<br>")+"</p>"}).join("\n");
  return h+(yt?YTJS:"")+(gal?GALJS:"")}

const THEMES_HTML="<div class=\"themes\" role=\"group\" aria-label=\"Motyw strony\">\n  <button type=\"button\" class=\"tb\" data-t=\"light\" aria-label=\"Motyw jasny\" title=\"Jasny\"><svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#c97a00\" stroke-width=\"2\" stroke-linecap=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"4.5\" fill=\"#f5b83d\"/><path d=\"M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8\"/></svg></button>\n  <button type=\"button\" class=\"tb\" data-t=\"dark\" aria-label=\"Motyw ciemny (brązowy)\" title=\"Ciemny\"><svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z\" fill=\"#d9b88a\"/></svg></button>\n  <button type=\"button\" class=\"tb tb-hw\" data-t=\"halloween\" aria-label=\"Motyw Halloween\" title=\"Halloween\"><svg width=\"24\" height=\"22\" viewBox=\"0 0 72 64\" aria-hidden=\"true\"><path d=\"M36 14c-3-6-1-10 4-12\" stroke=\"#7cc14a\" stroke-width=\"6\" fill=\"none\" stroke-linecap=\"round\"/><ellipse cx=\"22\" cy=\"38\" rx=\"18\" ry=\"22\" fill=\"#e8730c\"/><ellipse cx=\"50\" cy=\"38\" rx=\"18\" ry=\"22\" fill=\"#e8730c\"/><ellipse cx=\"36\" cy=\"38\" rx=\"16\" ry=\"24\" fill=\"#ff8a1f\"/><path d=\"M24 34l6 6-9 1zM48 34l-6 6 9 1z\" fill=\"#ffe27a\"/></svg></button>\n  <button type=\"button\" class=\"tb\" data-t=\"autumn\" aria-label=\"Motyw jesienny\" title=\"Jesień\"><svg width=\"22\" height=\"22\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 2c-4.5 4.2-7 8.8-3.6 14.2.9 1.4 2 2.5 3.6 3.8 1.6-1.3 2.7-2.4 3.6-3.8C18.9 10.8 16.5 6.2 12 2z\" fill=\"#e8742a\"/><path d=\"M12 7v15M12 12.5l-3-2.5M12 15.5l3.2-2.6\" stroke=\"#7a2e10\" stroke-width=\"1.3\" fill=\"none\" stroke-linecap=\"round\"/></svg></button>\n  <button type=\"button\" class=\"tb\" data-t=\"xmas\" aria-label=\"Motyw świąteczny\" title=\"Święta\"><svg width=\"24\" height=\"20\" viewBox=\"0 0 60 44\" aria-hidden=\"true\"><defs><linearGradient id=\"swr\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f04650\"/><stop offset=\".55\" stop-color=\"#d1222c\"/><stop offset=\"1\" stop-color=\"#9c121b\"/></linearGradient><radialGradient id=\"sww\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\"1\" stop-color=\"#dfe3e8\"/></radialGradient></defs><path d=\"M7 33C8 20 17 8 31 6c8-1 15 3 19 10 2 4 3 8 2 12l-5 0c0-4-2-8-5-10-3-2-6-2-8 0-4 4-6 10-6 15z\" fill=\"url(#swr)\"/><path d=\"M38 9c6 1 11 5 13 12l-4 1c-1-5-4-9-9-10z\" fill=\"#ffffff\" opacity=\".14\"/><path d=\"M28 33c0-5 2-11 6-15-6 2-10 8-11 15z\" fill=\"#000\" opacity=\".16\"/><g stroke=\"rgba(0,0,0,.25)\" stroke-width=\"1\" fill=\"url(#sww)\"><path d=\"M3 34c0-3 3-5 6-4 1-3 5-3 7-1 2-2 6-2 8 0 2-2 6-2 8 0 3-1 6 1 6 4 0 3-2 5-5 5-1 3-5 3-7 1-2 2-6 2-8 0-2 2-6 2-8 0-3 1-6-1-6-4-1 0-1-1-1-1z\"/><circle cx=\"50\" cy=\"31\" r=\"6.2\"/></g></svg></button>\n</div>";
function page({title,desc,url,body,og,ld,pageType,key}){
  return '<!DOCTYPE html>\n<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'+
  '<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48"><link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'+
  '<title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(url)+'"><meta name="robots" content="index,follow,max-image-preview:large"><meta name="theme-color" content="#14120f">\n'+
  '<meta property="og:site_name" content="GryPoPolsku.pl"><meta property="og:locale" content="pl_PL"><meta property="og:type" content="'+(og.type||"website")+'"><meta property="og:title" content="'+esc(og.title||title)+'"><meta property="og:description" content="'+esc(desc)+'"><meta property="og:url" content="'+esc(url)+'"><meta property="og:image" content="'+esc(og.image)+'"><meta name="twitter:card" content="'+(og.big?"summary_large_image":"summary")+'"><meta name="twitter:title" content="'+esc(og.title||title)+'"><meta name="twitter:description" content="'+esc(desc)+'"><meta name="twitter:image" content="'+esc(og.image)+'">\n'+
  (ld?'<script type="application/ld+json">'+JSON.stringify(ld).replace(/</g,"\\u003c")+'</script>\n':'')+
  '<link rel="stylesheet" href="/aktualnosci/news.css?v='+V.css+'"><script src="/aktualnosci/theme.js?v='+V.theme+'"></script>'+(pageType==="list"?akvHead():'')+'</head>\n<body data-page="'+pageType+'"'+(key?' data-key="'+esc(key)+'"':'')+'>\n<div class="wrap">\n'+
  '<header class="hbar"><div class="hlogo"><div class="lh"><a href="/" class="logo" aria-label="GryPoPolsku – strona główna">GryPoPolsku<span>.pl</span></a></div><p class="tag">Katalog fanowskich polskich wersji językowych gier</p></div>\n'+
  '<div class="btns"><a class="btn" href="/#katalog">Katalog gier</a><a class="btn pri on" href="/aktualnosci/">Aktualności</a><a class="btn" href="/tawerna/">Tawerna</a><a class="btn hx" href="/okazje/"><svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true" style="vertical-align:-.28em;margin-right:2px;flex:none"><path d="M12 1.8c.9 3.4 4.3 5.6 5.6 8.9 1.4 3.6-.2 8-4 9.3-3.6 1.3-7.8-.8-8.6-4.6-.5-2.4.3-4.6 1.8-6.2.2 1.5 1 2.6 2.2 3C8.6 8.3 10 4.6 12 1.8z" fill="#f0431f" stroke="rgba(0,0,0,.3)" stroke-width=".8"/><path d="M12.4 11.2c.5 1.7 2.6 3 2.6 5.3 0 1.9-1.4 3.4-3.2 3.4s-3.1-1.3-3.1-3.1c0-1.4.8-2.4 1.6-3.1.1 1 .6 1.7 1.3 1.9-.2-1.6.2-3.2.8-4.4z" fill="#ffd23f"/></svg>Okazje</a><a class="btn" href="/#/glosowanie">Głosowanie</a><a class="btn" href="/#/oceny">Oceny</a><a class="btn" href="/#/dodaj">Dodaj spolszczenie</a><a class="btn dc" href="https://discord.gg/XUC3zP7C6Q" target="_blank" rel="noopener" title="Dołącz do serwera GryPoPolsku.pl na Discordzie"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>Discord</a></div><div class="hright"><div class="uchip" id="uchip"></div>'+HDR_H+THEMES_HTML+'</div></header>\n<main class="main">\n<div class="twtk" id="twtk" aria-label="Ostatnio w Tawernie"><a class="twtk-l" href="/tawerna/">🍺 Tawerna</a><div class="twtk-v"><div class="twtk-t" id="twtkt"></div></div></div><script src="/twtk.js?v='+V.tk+'"></script>\n'+
  body+'\n</main>\n<footer>'+FPL+'Do każdego spolszczenia potrzebna jest własna, legalnie nabyta kopia gry. <a href="/aktualnosci/">Aktualności</a> · <a href="/tawerna/">Tawerna</a> · <a href="/okazje/">Okazje</a> · <a href="/#/glosowanie">Głosowanie</a> · <a href="/#/oceny">Oceny</a> · <a href="/gra/">Katalog gier A–Z</a> · <a href="/tworca/">Twórcy spolszczeń</a> · <a href="/archiwum/">Archiwum</a> · <a href="/polityka-prywatnosci.html">Polityka prywatności</a> · <a href="https://www.youtube.com/@GryPoPolskuPL" target="_blank" rel="noopener" style="white-space:nowrap"><svg width="15" height="11" viewBox="0 0 28 20" aria-hidden="true" style="vertical-align:-1px;margin-right:4px"><rect width="28" height="20" rx="5" fill="#ff0033"/><path d="M11 5.5v9l8-4.5z" fill="#fff"/></svg>Nasz kanał YouTube</a></footer>\n</div>\n'+
  '<script src="/lib/supabase-js-2.58.0/supabase.js"></script><script src="/aktualnosci/news.js?v='+V.js+'"></script>'+(pageType==="list"||pageType==="post"?'<script src="/ulub.js?v='+V.ul+'" defer></script><script src="/aktualnosci/radio.js?v='+V.radio+'" defer></script>':'')+'<script src="/aktualnosci/decor.js?v='+V.decor+'"></script><script src="/licznik.js?v='+V.licz+'" defer></script><script defer src="https://statystyki.grypopolsku.pl/licznik.js" data-website-id="6a87bf5d-7914-402e-b88f-2857f499931e" data-domains="grypopolsku.pl"></script>\n</body></html>\n'}

import crypto from "node:crypto";
const HDR_H='<script>(function(){try{var t=0;for(var i=0;i<localStorage.length;i++)if(/^sb-.*-auth-token$/.test(localStorage.key(i)))t=1;var s=t&&JSON.parse(localStorage.getItem("hdr.h")||"null"),c=document.getElementById("uchip");if(s&&s.h&&c&&!c.innerHTML)c.innerHTML=s.h}catch(e){}})()</script>'; // (2.12) pasek u góry od razu w ostatnim stanie (zapisuje news.js)
const ver=f=>{try{return crypto.createHash("md5").update(fs.readFileSync(path.join(OUT,f))).digest("hex").slice(0,8)}catch(e){return "0"}};
const V={css:ver("news.css"),js:ver("news.js"),theme:ver("theme.js"),decor:ver("decor.js"),radio:ver("radio.js")};
V.licz=(()=>{try{return crypto.createHash("md5").update(fs.readFileSync("licznik.js")).digest("hex").slice(0,8)}catch(e){return "0"}})();   // /licznik.js (2.12)
V.ul=(()=>{try{return crypto.createHash("md5").update(fs.readFileSync("ulub.js")).digest("hex").slice(0,8)}catch(e){return "0"}})();   // /ulub.js – ulubione premiery i zwiastuny (6.12)
V.tk=(()=>{try{return crypto.createHash("md5").update(fs.readFileSync("twtk.js")).digest("hex").slice(0,8)}catch(e){return "0"}})();   // /twtk.js – pasek „Ostatnio w Tawernie” (5.12)
const DEF_IMG=SITE+"/icon-192.png";
function item(r,hero){
  const u="/aktualnosci/"+r.slug+"/",cc=CATS[r.category]||"c-ogl";
  const ex=r.excerpt||String(r.body).replace(/[#*\[\]()\-]/g," ").replace(/\s+/g," ").trim().slice(0,160);
  const t=(r.title+" "+ex+" "+r.category).toLowerCase();
  const inner='<div class="nmeta"><span class="etag '+cc+'">'+esc(r.category)+'</span> <span class="d">'+dateLong(r.created_at)+'</span>'+nHeart(r)+'</div><h3><a href="'+u+'">'+esc(r.title)+'</a></h3><p class="ex">'+esc(ex)+'</p><div class="bar"><a class="pb" href="'+u+'#komentarze" data-cnt="'+esc(r.slug)+'">💬 0</a><a class="more" href="'+u+'">Czytaj i komentuj →</a>'+lekBtn(r.slug)+'</div>';
  return hero?'<div class="hero" data-t="'+esc(t)+'" data-c="'+esc(r.category)+'">'+coverBox(r,u)+'<div>'+inner+'</div></div>':'<div class="it" data-t="'+esc(t)+'" data-c="'+esc(r.category)+'">'+coverBox(r,u)+'<div>'+inner+'</div></div>'}

fs.mkdirSync(OUT,{recursive:true});
// lista
const cats=[...new Set(rows.map(r=>r.category))];
// (6.12) premiery i zwiastuny (scripts/premiery-widok.mjs) – boczna kolumna na komputerze, ramka na telefonie, pełne widoki pod filtrami
const PW=rows.length?premieryHtml(OUT,process.env.NEWS_DATA||"spolszczenia.json"):null;
// (9.12) lista po NA_STRONE wpisów: /aktualnosci/ = najnowsze, /aktualnosci/strona/2/, /3/… = starsze (przeglądarka pobiera tylko swoją stronę).
// Wyszukiwarka i filtry kategorii przeszukują wszystkie wpisy: news.js dociąga wtedy mały spis /aktualnosci/spis.json.
const NA_STRONE=40,STRONY=Math.max(1,Math.ceil(rows.length/NA_STRONE));
const stronaUrl=k=>k<=1?"/aktualnosci/":"/aktualnosci/strona/"+k+"/";
function pager(k){if(STRONY<2)return "";const nr=[];for(let i=1;i<=STRONY;i++)if(i===1||i===STRONY||Math.abs(i-k)<=2)nr.push(i);else if(nr[nr.length-1]!=="…")nr.push("…");
  return '<nav class="pager akpg" aria-label="Strony aktualności">'+(k>1?'<a class="btn" href="'+stronaUrl(k-1)+'" rel="prev">← Nowsze</a>':'')+nr.map(i=>i==="…"?'<span class="gap">…</span>':i===k?'<span class="btn on" aria-current="page">'+i+'</span>':'<a class="btn" href="'+stronaUrl(i)+'">'+i+'</a>').join("")+(k<STRONY?'<a class="btn" href="'+stronaUrl(k+1)+'" rel="next">Starsze wpisy →</a>':'')+'</nav>'}
// (10.12) lista z boczną kolumną: szerszy <main> od razu w HTML (klasa „akm”) – samo „main:has(.aklay)” przeglądarka czasem
// stosowała dopiero po pierwszej klatce i lista zaczynała wąska (480 px), a potem przeskakiwała na 860 px
function akMain(h){return PW?h.replace('<main class="main">','<main class="main akm">'):h}
// (30.12, prośba właściciela) 📻 radio: 12 najnowszych newsów z lektorem, jeden po drugim (aktualnosci/radio.js); dźwięki: cdn aktualnosci/radio/
const RADIO_BTN=rows.some(r=>lekOk(LEKTOR[r.slug]))?'<button type="button" class="rdb" id="rdb" aria-pressed="false" aria-label="Włącz radio">'+LKB_SVG.replace('class="lki"','class="rdo"')+'<span class="rdbt"><b>Włącz radio</b><small>Newsy czytane na głos</small></span><em>Radio</em></button>':'';
function listBody(k){const part=rows.slice((k-1)*NA_STRONE,k*NA_STRONE),p1=k===1;
  return (PW?'<div class="aklay">':'')+'<div class="panel"><div class="ptr"><h1 class="pt">Aktualności'+(p1?'':' <span class="ptn">– strona '+k+'</span>')+'</h1>'+RADIO_BTN+'</div>'+
  (rows.length?navHtml(p1)+AKV_CHIPS+(p1&&PW?PW.mini+PW.widoki:'')+
   (p1?item(part[0],true)+part.slice(1).map(r=>item(r,false)).join(""):part.map(r=>item(r,false)).join(""))+'<div id="akwyn"></div><p class="empty" id="empty" style="display:none">Brak wpisów pasujących do wyszukiwania.</p>'+pager(k)
  :'<p class="empty">Na razie nie ma jeszcze żadnych aktualności. Zajrzyj tu wkrótce!</p><input id="q" type="hidden"><span id="empty" style="display:none"></span>')+'</div>'+(PW?PW.aside+'</div>':'')}
const listDesc="Aktualności ze świata polskich wersji językowych gier: premiery, nowe spolszczenia, aktualizacje i ogłoszenia GryPoPolsku.pl.";
fs.writeFileSync(path.join(OUT,"index.html"),akMain(page({title:"Aktualności – nowe spolszczenia i premiery gier | GryPoPolsku.pl",desc:listDesc,url:SITE+"/aktualnosci/",body:listBody(1),og:{title:"Aktualności – nowe spolszczenia i premiery gier | GryPoPolsku.pl",image:DEF_IMG},pageType:"list",
  ld:{"@context":"https://schema.org","@type":"CollectionPage",name:"Aktualności – nowe spolszczenia i premiery gier | GryPoPolsku.pl",url:SITE+"/aktualnosci/",inLanguage:"pl"}})));
fs.rmSync(path.join(OUT,"strona"),{recursive:true,force:true});
for(let k=2;k<=STRONY;k++){const d=path.join(OUT,"strona",String(k)),t="Aktualności – strona "+k+" – GryPoPolsku.pl";fs.mkdirSync(d,{recursive:true});
  fs.writeFileSync(path.join(d,"index.html"),akMain(page({title:t,desc:listDesc+" Strona "+k+".",url:SITE+stronaUrl(k),body:listBody(k),og:{title:t,image:DEF_IMG},pageType:"list",
    ld:{"@context":"https://schema.org","@type":"CollectionPage",name:t,url:SITE+stronaUrl(k),inLanguage:"pl"}})))}
// spis wszystkich wpisów do wyszukiwarki (s adres, t tytuł, c kategoria, d data, x zajawka, i okładka, j serduszko)
const SPIS=rows.map(r=>{const o={s:r.slug,t:r.title,c:r.category||"",cc:CATS[r.category]||"c-ogl",d:(p=>p.y+"-"+String(p.m).padStart(2,"0")+"-"+String(p.d).padStart(2,"0"))(parts(r.created_at)),x:r.excerpt||String(r.body).replace(/[#*\[\]()\-]/g," ").replace(/\s+/g," ").trim().slice(0,160)},c=cover(r),h=cover(r)||imgOf(r);if(c)o.i=c;if(h&&h!==c&&/^(https:\/\/cdn\.grypopolsku\.pl\/|\/img\/)/.test(h))o.h=h;const l=LEKTOR[r.slug];if(lekOk(l)){o.l=l.plik;o.lc=Math.round(l.czas||0)}return o}); // h = obrazek do serduszka, gdy inny niż okładka
fs.writeFileSync(path.join(OUT,"spis.json"),JSON.stringify(SPIS)+"\n");
// (9.12) 10 najnowszych wpisów: lista doczytuje je przy każdym wejściu (przeglądarka trzyma stronę do 10 min – nowy wpis był widoczny dopiero po F5)
fs.writeFileSync(path.join(OUT,"najnowsze.json"),JSON.stringify(SPIS.slice(0,10))+"\n");
// wpisy
// gry z katalogu wymienione w tytule wpisu (ramka „Gra z tego wpisu” + plik dla stron gier)
let KAT=[];try{const d=JSON.parse(fs.readFileSync(process.env.NEWS_DATA||"spolszczenia.json","utf8"));KAT=Array.isArray(d)?d:(d.items||[])}catch(e){console.log("Brak katalogu do powiązań:",e.message)}
const POW=Object.create(null);
const ofi=g=>g.pl==="of";
function gameBox(list){if(!list.length)return"";
  return '<div class="panel ngame"><h2 class="ch">'+(list.length>1?"Gry z tego wpisu":"Gra z tego wpisu")+'</h2>'+list.map(({s,g})=>{
    const img=g.img&&/^https:\/\//.test(g.img)?g.img:"",u="/gra/"+s+"/",hasSp=!!(g.link&&g.status),dl=hasSp&&/^https?:\/\//i.test(g.link)?g.link:"";
    const tags=(g.genre?'<span class="etag c-strona">'+esc(g.genre)+'</span>':'')+(hasSp?'<span class="etag c-akt">'+esc(g.type||"Napisy")+'</span><span class="etag c-nowe">'+esc(g.status)+'</span>':'')+(ofi(g)?'<span class="etag c-akt">Oficjalna PL</span>':'');
    const meta=[g.author&&g.author!=="—"?"Autor: "+g.author:"",g.platform||"PC"].filter(Boolean).join(" · ");
    return '<div class="ngc"><a class="ngi" href="'+u+'" tabindex="-1" aria-hidden="true">'+(img?'<img src="'+esc(img)+'" alt="" loading="lazy" width="96" height="144">':'<span>'+esc(g.game.charAt(0).toUpperCase())+'</span>')+'</a><div class="ngt"><a class="ngn" href="'+u+'">'+esc(g.game)+'</a><div class="gp">'+tags+'</div><p class="ngm">'+esc(meta)+'</p><div class="gb"><a class="p" href="'+u+'">Zobacz stronę gry</a>'+(dl?'<a href="'+esc(dl)+'" target="_blank" rel="noopener">'+(g.type==="Dubbing"?"Pobierz dubbing":"Pobierz spolszczenie")+' ↗</a>':'')+'</div></div></div>'}).join("")+'</div>'}
for(const r of rows){
  const gry=gryWTytule(r.title,KAT);
  for(const {s} of gry)(POW[s]=POW[s]||[]).push({slug:r.slug,title:r.title,category:r.category||"",date:String(r.created_at||"").slice(0,10)});
  const dir=path.join(OUT,r.slug);fs.mkdirSync(dir,{recursive:true});
  const url=SITE+"/aktualnosci/"+r.slug+"/",cc=CATS[r.category]||"c-ogl",c=imgOf(r),th=cover(r);
  const desc=(r.excerpt||String(r.body).replace(/[#*\[\]()]/g," ").replace(/\s+/g," ").trim()).slice(0,200);
  const ogi=c||th,img=ogi?(ogi.startsWith("/")?SITE+ogi:ogi):DEF_IMG;
  // obrazki WebP z R2 mają kopię .og.jpg do podglądu linku (Facebook/Messenger nie zawsze pokazują WebP) – robi ją scripts/aktualnosci-r2.py
  const ogImg=/^https:\/\/cdn\.grypopolsku\.pl\/aktualnosci\/[^/?#]+\.webp$/.test(img)?img.replace(/\.webp$/,".og.jpg"):img;
  const body='<div class="panel"><div class="ntop"><a class="back" href="/aktualnosci/">← Aktualności</a>'+nHeart(r)+'</div><article><span class="etag '+cc+'">'+esc(r.category)+'</span> <span class="d"><time datetime="'+esc(r.created_at)+'">'+dateLong(r.created_at)+'</time>'+(r.author?' · '+esc(r.author):'')+'</span><h1>'+esc(r.title)+'</h1>'+lekHtml(LEKTOR[r.slug])+(c?'<div class="cover"><img src="'+esc(c)+'" alt="'+esc(r.title)+'"></div>':'')+'<div class="body">'+fmt(r.body,c||th)+'</div></article></div>'+gameBox(gry)+
   '<div class="panel" id="komentarze"><span id="rozmowy"></span><div class="rzh"><h2 class="ch">Rozmowy o wpisie <span id="ccount"></span></h2><a id="rzall" class="rzall" href="/tawerna/?gra='+encodeURIComponent("news:"+r.slug)+'">Wszystkie w Tawernie →</a></div><div id="cform"></div><div id="clist"><p class="msg">Wczytywanie rozmów…</p></div></div>';
  fs.writeFileSync(path.join(dir,"index.html"),page({title:r.title+" – GryPoPolsku.pl",desc,url,body,og:{type:"article",title:r.title,image:ogImg,big:!!ogi},pageType:"post",key:"news:"+r.slug,
   ld:{"@context":"https://schema.org","@type":"NewsArticle",headline:r.title.slice(0,110),description:desc,image:[ogImg],datePublished:r.created_at,dateModified:r.updated_at||r.created_at,inLanguage:"pl",author:{"@type":"Organization",name:r.author||"GryPoPolsku.pl"},publisher:{"@type":"Organization",name:"GryPoPolsku.pl",logo:{"@type":"ImageObject",url:DEF_IMG}},mainEntityOfPage:url}}))}
fs.writeFileSync(path.join(OUT,"powiazania.json"),JSON.stringify(POW,null,1)+"\n");
// sprzątanie usuniętych wpisów
const keep=new Set(rows.map(r=>r.slug));keep.add("strona"); // (9.12) strony listy /aktualnosci/strona/N/
for(const e of fs.readdirSync(OUT,{withFileTypes:true}))if(e.isDirectory()&&!keep.has(e.name))fs.rmSync(path.join(OUT,e.name),{recursive:true,force:true});
// sitemap
let sm=fs.existsSync(SITEMAP)?fs.readFileSync(SITEMAP,"utf8"):'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n';
sm=sm.replace(/<url>\s*<loc>[^<]*\/aktualnosci\/[^<]*<\/loc>[\s\S]*?<\/url>\s*/g,"");
const day=i=>String(i||"").slice(0,10)||new Date().toISOString().slice(0,10);
const urls='<url><loc>'+SITE+'/aktualnosci/</loc><lastmod>'+day(rows[0]&&(rows[0].updated_at||rows[0].created_at))+'</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>\n'+
  rows.map(r=>'<url><loc>'+SITE+'/aktualnosci/'+r.slug+'/</loc><lastmod>'+day(r.updated_at||r.created_at)+'</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>\n').join("");
sm=sm.replace("</urlset>",urls+"</urlset>");
fs.writeFileSync(SITEMAP,sm);
console.log("Aktualności: wygenerowano "+rows.length+" wpisów");
