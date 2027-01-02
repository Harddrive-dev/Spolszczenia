// Tawerna – wpisy graczy (etap 1): lista (Gorące / Nowe / Najlepsze / Bez odpowiedzi), rodzaje, filtr gry, pisanie wpisu,
// wątek z odpowiedziami, kciuki 👍👎, „✓ Rozwiązane”, przypinanie (ADMIN/moderator), „Zgłoś”, edycja i usuwanie swoich wpisów.
// Logowanie, nick, zdjęcie i rola – z /aktualnosci/news.js (window.__gp). Baza: tabele i funkcje tawerna_* w Supabase.
(function(){
"use strict";
var SB_URL="https://qbozpokxgtspwdxvbevv.supabase.co",SB_KEY="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
var G=window.__gp||{},sb=G.sb||null;
try{if(!sb&&window.supabase)sb=window.supabase.createClient(SB_URL,SB_KEY,{auth:{lock:function(n,t,f){return f()}}})}catch(e){sb=null}
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function me(){return G.me?G.me():null}
function role(){return G.role?G.role():null}
function isMod(){var r=role();if(!r&&!G.ready&&typeof MEC!=="undefined"&&MEC)return !!MEC.mod;return r==="admin"||r==="mod"}   // (2.12) do czasu sprawdzenia roli – z pamięci (bez skakania lewego paska)
function toast(t,err){if(G.toast)G.toast(esc(t),err);else console.log(t)}
// (23.12, zgłoszenie właściciela z telefonu) dopóki logowanie się sprawdza, nie prosimy o zalogowanie: klik jest zapamiętany
// i wykonuje się sam po wczytaniu sesji (loginPo w onAuth); okno logowania tylko, gdy sesji naprawdę nie ma
var LOGEL=null;
function czekaSesja(){return !me()&&!G.ready&&maTok()}
function loginPo(){var q=LOGEL;LOGEL=null;if(!q)return;if(!me()){login();return}var el=q.el.isConnected?q.el:q.s?document.querySelector(q.s):null;if(el)el.click()}
function login(){if(czekaSesja()){var ev=window.event,el=ev&&ev.type==="click"&&ev.target&&ev.target.closest?ev.target.closest("button,a"):null;
    if(el)LOGEL={el:el,s:["data-act","data-id","data-o","data-v","data-g","data-okog","data-okzap"].map(function(k){var v=el.getAttribute(k);return v===null?"":"["+k+"="+JSON.stringify(v)+"]"}).join("")};return}
  if(G.login)G.login();else location.href="/?zaloguj=1&wroc="+encodeURIComponent(location.pathname+location.search)}
function hue(n){var h=0;String(n||"?").split("").forEach(function(c){h=(h*31+c.charCodeAt(0))%360});return h}
function av(url,name){if(G.av)return G.av(url,name);var l=esc(String(name||"?").charAt(0).toUpperCase());
  return '<span class="cav" style="background:hsl('+hue(name)+',70%,70%)">'+(/^https:\/\//i.test(url||"")?'<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(url)+'" onerror="this.remove()">':l)+'</span>'}
function plErr(e){var m=String(e&&(e.message||e)||"");if(window.GPSTAN&&GPSTAN.blad(m))return m;
  if(/Failed to fetch|NetworkError|Load failed/i.test(m))return "Brak połączenia z serwerem. Spróbuj za chwilę.";
  if(/JWT|not authenticated|Zaloguj/i.test(m))return "Zaloguj się ponownie.";
  if(/tawerna_jeden_projekt/i.test(m))return "Ta gra ma już temat projektu.";
  if(/tytul/i.test(m)&&/check/i.test(m))return "Tytuł musi mieć od 3 do 150 znaków.";
  if(/check constraint/i.test(m))return "Coś jest za długie albo w złym formacie.";
  if(/row-level security|permission denied/i.test(m))return "Nie masz do tego uprawnień.";
  return m||"Coś poszło nie tak."}

var RZ={pomoc:"Pomoc",blad:"Zgłoś problem",poradnik:"Poradnik",zrzuty:"Zrzuty",dyskusja:"Dyskusja",zapowiedzi:"Zapowiedzi",projekt:"📦 Projekt"};
var RZD={pomoc:"Coś nie działa, potrzebujesz pomocy",blad:"Błąd w tłumaczeniu, brak polskich liter, zły plik lub link",poradnik:"Jak zainstalować, ustawić, obejść problem",zrzuty:"Pokaż grę po polsku",dyskusja:"Pogadajmy o grze lub spolszczeniu",zapowiedzi:"Zwiastuny, premiery i newsy – także o grach, których jeszcze nie ma w katalogu",projekt:"Temat Twojego spolszczenia: opis, nowe wersje, znane błędy (tylko DEV – gra Twojej grupy)"};
var RZL=Object.keys(RZ).filter(function(k){return k!=="projekt"});   // (22.12) projekty mają własne działy w menu
var SORTS=[["gorace","Gorące"],["nowe","Nowe"],["najlepsze","Najlepsze"],["bez","Bez odpowiedzi"]];
var IC={
  // (30.12, właściciel) „Lubię to” = kciuk; serduszko na całej stronie znaczy „zapisz do ulubionych”
  serce:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',
  serceOn:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',
  minus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>',
  minusOn:'<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>',
  udost:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M4.5 13.5v4a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-4"/></svg>',
  odp:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  link:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  flag:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  pin:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6l-1 6 4 3H6l4-3z"/><path d="M12 13v8"/></svg>',
  zap:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  zapOn:'<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  ok:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ed:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  del:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>'
};

// ---------- gry z katalogu (adres /gra/<adres>/, nazwa, okładka) ----------
var slug=function(t){return String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")};
var GRY=null,GRYP=null,NEWS=null;
// (2.12) artykuły z Aktualności mają w Tawernie swoje „subforum” jak gry (klucz „news:<adres>”) – tytuł, okładka, data z tabeli news
function newsUstaw(a){var m={};(a||[]).forEach(function(n){if(n&&n.slug)m["news:"+n.slug]={k:"news:"+n.slug,news:1,slug:n.slug,n:n.title||n.slug,img:lkImg(n.image)||lkImg(n.cover),kat:n.category||"",data:n.created_at||""}});NEWS=m}
try{var nc=JSON.parse(localStorage.getItem("tw.news")||"null");if(nc)newsUstaw(nc)}catch(e){}
function newsLoad(){if(!sb)return Promise.resolve();return sb.from("news").select("slug,title,image,cover,category,created_at").eq("published",true).order("created_at",{ascending:false}).limit(500).then(function(r){
  if(r.error||!r.data)return;newsUstaw(r.data);try{localStorage.setItem("tw.news",JSON.stringify(r.data))}catch(e){}},function(){})}
function gryLoad(){if(GRYP)return GRYP;var np=newsLoad();GRYP=fetch("/spolszczenia.json",{cache:"no-cache"}).then(function(r){return r.json()}).then(function(a){var m={};
  (a||[]).forEach(function(g){if(!g||!g.game)return;var k=g.osobna&&g.id?g.id:slug(g.game);if(!k||m[k])return;m[k]={k:k,n:g.game,img:g.img||"",pl:g.platform||"",of:g.pl==="of",ty:g.type||"",st:g.status||"",ver:g.ver&&g.ver!=="—"?g.ver:"",au:g.author||"",upd:g.upd||"",zm:g.zmiany||"",zmV:g.zmianyV||"",prog:g.prog,q:slug(g.game).replace(/-/g," ")}});GRY=m;return np.then(function(){return m})}).catch(function(){GRY={};return GRY});return GRYP}
// (10.12) działy Tawerny jak subreddity (np. „Darmowe gry”) – klucz „d:<adres>” w polu „gra”, opis w tabeli tawerna_dzialy.
// Lista od razu z pamięci („tw.dz”, publiczna), baza w tle; menu i nagłówek przerysowują się tylko przy zmianie.
var DZ=null,DZL=[],DZ0=false;
// (30.12, prośba właściciela) dział „Poradniki” sam zbiera wpisy rodzaju „Poradnik” – także te przy grach (wpis zostaje przy swojej grze, nic się nie przenosi).
// Nie ma go w tabeli tawerna_dzialy i żaden wpis nie ma gra = „d:poradniki”: lista pyta bazę o rodzaj. graD() = prawdziwa gra / dział listy (pusta w Poradnikach).
var PRK="d:poradniki",PRN={n:"Poradniki",ik:"📖",o:"Instalacja spolszczeń, ustawienia i obejścia problemów krok po kroku. Trafia tu każdy wpis rodzaju „Poradnik”, także ten napisany przy grze."};
var PJD={t:{u:"w-trakcie",ik:"🛠️",n:"Projekty w trakcie",o:"Gry, które twórcy właśnie tłumaczą. Śledź postępy i pomagaj w testach.",t:"Tłumaczenia, nad którymi ktoś właśnie pracuje"},
  g:{u:"ukonczone",ik:"📦",n:"Projekty ukończone",o:"Gotowe spolszczenia od twórców. Pobierz, zagraj i zgłoś, jeśli coś nie działa.",t:"Projekty, które mają już gotowe spolszczenie"}};
// (2.01.2027, właściciel: „spójne dla zwykłego użytkownika”) każdy dział ma ten sam nagłówek z „Obserwuj dział”. Poradniki i dwa działy projektów zbierają wpisy po rodzaju, więc nie mają własnych wpisów z gra = „d:…”;
// klucze PJK służą tylko do obserwowania i edycji. Wiersz o takim adresie w tawerna_dzialy (powstaje po „Edytuj dział”) zmienia samą nazwę, ikonę i opis.
var PJK={t:"d:projekty-w-trakcie",g:"d:projekty-ukonczone"};
function pjZk(k){return k===PJK.t?"t":k===PJK.g?"g":""}
function dzTen(){return pjD()?PJK[pjD()]:S.gra||""}   // dział, na którego liście jesteśmy
var PRO="d:prosby";   // (2.01.2027) „Prośby o spolszczenia” – zwykły dział z bazy, ale z własną tabelą i formularzem (proD, renderProsby)
function graD(){return S.gra===PRK?"":S.gra||""}
function rodzD(){return S.gra===PRK?"poradnik":S.rodzaj||""}
function dzUstaw(a){var m={},l=[],W={};(a||[]).forEach(function(d){if(d&&d.slug)W["d:"+d.slug]=d});
  [[PRK,PRN],[PJK.t,PJD.t],[PJK.g,PJD.g]].forEach(function(x){var d=W[x[0]];m[x[0]]={k:x[0],dz:1,wirt:1,slug:x[0].slice(2),n:d&&d.nazwa||x[1].n,ik:d&&d.ikona||x[1].ik,opis:d?d.opis||"":x[1].o,ukryty:false,img:""}});l.push(m[PRK]);
  (a||[]).forEach(function(d){if(!d||!d.slug)return;var k="d:"+d.slug;if(m[k])return;m[k]={k:k,dz:1,slug:d.slug,n:d.nazwa||d.slug,ik:d.ikona||"💬",opis:d.opis||"",ukryty:!!d.ukryty,img:""};if(!d.ukryty&&!POZA[k])l.push(m[k])});DZ=m;DZL=l}
// (16.12, prośba właściciela) Super okazje i Darmowe gry = jeden przycisk „🔥 Okazje” na pasku u góry (zakładki „🎁 Za darmo” i „W promocji”) – nie ma ich w „Działach” ani na głównej liście Tawerny (adresy /tawerna/d/… bez zmian)
var POZA={"d:okazje":1,"d:darmowe-gry":1};
// (16.12, właściciel: „osobna strona, nie w Tawernie”) Okazje mają własny adres /okazje/ (generuje scripts/tawerna.mjs) – ten sam kod, bez bocznych kolumn Tawerny; zakładki w #za-darmo, #w-promocji, #czat, #wpisy
var OKP=/^\/okazje(\/|$)/.test(location.pathname),OKH={d:"#za-darmo",o:"#w-promocji",c:"#czat",w:"#wpisy"};
function okHashTab(){var h=location.hash;for(var t in OKH)if(OKH[t]===h)return t;return ""}
function hdrPri(){var k=OKP?"/okazje/":"/tawerna/";
  document.querySelectorAll('header a.btn[href^="/tawerna/"],header a.btn[href^="/okazje/"]').forEach(function(a){var on=a.getAttribute("href")===k;a.classList.toggle("pri",on);a.classList.toggle("on",on)})}
// pierwsza wizyta (bez pamięci): „Prośby” są na górze menu, więc muszą tam być od razu, inaczej reszta zjeżdżałaby po odpowiedzi bazy
dzUstaw([{slug:"prosby",nazwa:"Prośby o spolszczenia",ikona:"🙏",opis:"Nie ma spolszczenia do Twojej gry? Poproś o nie. Twórcy zobaczą tu, na co gracze czekają najbardziej. Prośba nie oznacza, że spolszczenie powstanie: o tym decydują twórcy."}]);try{var dzc=JSON.parse(localStorage.getItem("tw.dz")||"null");if(dzc)dzUstaw(dzc)}catch(e){}
function dzLoad(){if(!sb)return Promise.resolve();return sb.from("tawerna_dzialy").select("slug,nazwa,ikona,opis,kolejnosc,ukryty").order("kolejnosc").order("nazwa").then(function(r){
  if(r.error||!r.data)return;var j=JSON.stringify(r.data),zm=j!==localStorage.getItem("tw.dz");dzUstaw(r.data);try{localStorage.setItem("tw.dz",j)}catch(e){}
  if(zm){var cz=$("twchdz");if(cz)cz.innerHTML=dzChips()}if(zm&&$("twl")){renderLeft();if(S.view==="feed"&&jestDz(dzTen()))dzOdswiez()}},function(){})}
function dzOdswiez(){renderRight();var h=$("twdzh");if(h)h.outerHTML=gameHead(dzTen(),true)}   // nagłówek i prawa kolumna działu po zmianie nazwy / opisu
// (10.12) telefon: działy jako kafelki w rzędzie pod zakładkami (lewego menu tam nie ma)
// (2.01.2027, właściciel) kolejność działów w menu, w kafelkach i przy „+ Obserwuj grę”: najpierw Prośby o spolszczenia, potem projekty, reszta jak w bazie
function dzKol(){return DZL.filter(function(d){return d.k===PRO}).concat([DZ[PJK.g],DZ[PJK.t]],DZL.filter(function(d){return d.k!==PRO}))}
function dzNav(k){return pjZk(k)?"pj"+pjZk(k):"g:"+k}
function dzChips(){var t=dzTen();return dzKol().map(function(d){return '<button type="button" class="twchip'+(t===d.k?" on":"")+'" data-nav="'+esc(dzNav(d.k))+'">'+esc(d.ik)+' '+esc(d.n)+'</button>'}).join("")}
function jestDz(k){return /^d:/.test(k||"")}
function jestPj(k){return /^p:\d+$/.test(k||"")}   // (22.12) obserwowany projekt twórcy: „p:<numer wpisu>”
// (10.12) ładne adresy list: dział /tawerna/d/<adres>/, artykuł /tawerna/artykul/<adres>/, gra /tawerna/gra/<adres>/ (stare „?gra=” działają i są zamieniane)
function dzUrl(k){k=String(k||"");if(pjZk(k))return pjUrl(pjZk(k));if(POZA[k])return k==="d:darmowe-gry"?"/okazje/#za-darmo":"/okazje/";return jestDz(k)?"/tawerna/d/"+encodeURIComponent(k.slice(2))+"/":/^news:/.test(k)?"/tawerna/artykul/"+encodeURIComponent(k.slice(5))+"/":"/tawerna/gra/"+encodeURIComponent(k)+"/"}
function isAdmin(){var r=role();if(!r&&!G.ready&&typeof MEC!=="undefined"&&MEC)return !!MEC.adm;return r==="admin"}   // (10.12) jak isMod – do czasu sprawdzenia roli z pamięci („+ Nowy dział” nie przesuwa menu)
function gra(k){return GRY&&GRY[k]||(NEWS&&NEWS[k])||(DZ&&DZ[k])||null}
// (16.12) karta tematu projektu od razu z pamięci (tw.pjg), zanim wczyta się spolszczenia.json – bez skoku po F5
var PJG=store("tw.pjg")||{};
function pjG(k){var g=gra(k);if(g&&GRY&&GRY[k]){var s={n:g.n,img:g.img,ver:g.ver,upd:g.upd,st:g.st,zm:g.zm,zmV:g.zmV};
    if(JSON.stringify(PJG[k])!==JSON.stringify(s)){delete PJG[k];PJG[k]=s;Object.keys(PJG).slice(0,-30).forEach(function(x){delete PJG[x]});store("tw.pjg",PJG)}return g}
  return g||PJG[k]||null}
// (17.12) nagłówek gry od razu z pamięci (tw.gh: nazwa, okładka, platforma) – bez „S” i „silent-hill-origins” przed wczytaniem spolszczenia.json
var GH=store("tw.gh")||{};
function ghZap(k,g){if(!k||!g||!g.n||/^(news|d):/.test(k))return;var s={n:g.n,img:g.img||"",pl:g.pl||""},o=GH[k];if(o&&o.n===s.n&&o.img===s.img&&o.pl===s.pl)return;delete GH[k];GH[k]=s;Object.keys(GH).slice(0,-150).forEach(function(x){delete GH[x]});store("tw.gh",GH)}
function ghRows(rows){if(!GRY)return;(rows||[]).forEach(function(w){if(w&&w.gra&&GRY[w.gra])ghZap(w.gra,GRY[w.gra])})}
function graNazwa(k){var g=gra(k)||PJG[k]||GH[k];return g?g.n:/^news:/.test(k||"")?"Artykuł "+String(k).slice(5).replace(/-/g," "):jestDz(k)?String(k).slice(2).replace(/-/g," "):k}
function graTag(k){return /^news:/.test(k||"")?"📰 "+graNazwa(k):jestDz(k)?((gra(k)||{}).ik||"💬")+" "+graNazwa(k):hashtag(graNazwa(k))}   // lewy pasek, „Na czasie”: gra = #tag, artykuł = 📰 tytuł

// ---------- pomocnicze ----------
function ago(ts){var d=new Date(ts),s=(Date.now()-d)/1000;if(isNaN(s))return "";if(s<60)return "przed chwilą";if(s<3600)return Math.floor(s/60)+" min";
  if(s<86400)return Math.floor(s/3600)+" godz.";var dn=Math.floor(s/86400);if(dn===1)return "wczoraj";if(dn<7)return dn+" dni";
  return d.toLocaleDateString("pl-PL",{day:"numeric",month:"short",year:d.getFullYear()===new Date().getFullYear()?undefined:"numeric"})}
function pl(n,a,b,c){n=+n||0;return n===1?a:(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?b:c}
function odpN(n){n=+n||0;return n+" "+(n===1?"odpowiedź":"odpowiedzi")}
// Treść wpisu: linki klikalne, #tagi (1.12) jako linki – klik = szukanie „#tag” (wpisy z tym tagiem + wpisy o grze, jeśli tag to nazwa gry)
var TAGRE=/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])|(^|[\s(])#([\p{L}\p{N}_]{2,40})|(^|[\s(])@([\p{L}\p{N}_.\-]{2,31})/gu;
function tagA(tag){return '<a class="twhash" href="/tawerna/?szukaj='+encodeURIComponent("#"+tag)+'" data-tag="'+tag+'">#'+tag+'</a>'}
// @wzmianki (1.12): „@nick” = link do profilu tej osoby (powiadomienie wysyła baza – tawerna_wzmianki)
function tx(s){return esc(s).replace(TAGRE,function(m,u,pre,tag,pre2,nk){if(u){var raw=u.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,"&");return '<a href="'+u+'" target="_blank" rel="noopener nofollow ugc" title="'+u+'">'+esc(lkKrotki(raw))+'</a>'}
  if(nk!==undefined){var ogon=(nk.match(/[.\-]+$/)||[""])[0];nk=nk.slice(0,nk.length-ogon.length);if(nk.length<2)return m;return pre2+'<a class="twat" href="/#/profil/'+encodeURIComponent(nk)+'">@'+nk+'</a>'+ogon}
  if(/^\d+$/.test(tag))return m;return pre+tagA(tag)})}
function wUrl(w){var s=slug(w.tytul||"");if(s.length>60){s=s.slice(0,61);s=s.slice(0,s.lastIndexOf("-"))||s.slice(0,60)}return "/tawerna/"+w.id+(s?"-"+s:"")+"/"}  // tak samo jak wSlug() w scripts/tawerna.mjs
function badge(x){if(x.rola==="bot")return '<span class="botb">Bot</span>';if(x.rola==="admin")return '<span class="modb">Admin</span>';if(x.rola==="mod")return '<span class="modb">Moderator</span>';
  if(x.ranga==="DEV"||x.rola==="dev")return '<span class="devb">DEV'+(x.rola==="dev"&&x.ranga&&x.ranga!=="DEV"?' · <span style="text-transform:none">'+esc(x.ranga)+'</span>':'')+'</span>';/* (2.12) na profilu z nazwą grupy (pisownia grupy jak jest) */if(x.ranga)return '<span class="opb">'+esc(x.ranga)+'</span>';return ""}
var LV={};
// (2.12) poziomy zapamiętane w przeglądarce („lv.m”, wspólne z Tawerną, 400 ostatnich osób) – „Lv” widać od razu, baza sprawdza w tle
var LVZ={};try{LVZ=JSON.parse(localStorage.getItem("lv.m")||"{}")||{}}catch(e){}
function lvZap(id,v){if(LVZ[id]===v)return false;delete LVZ[id];LVZ[id]=v;try{var k=Object.keys(LVZ);k.slice(0,Math.max(0,k.length-400)).forEach(function(x){delete LVZ[x]});localStorage.setItem("lv.m",JSON.stringify(LVZ))}catch(e){}return true}
function lvLoad(ids){ids=ids.filter(function(i){return i&&!(i in LV)});if(!sb||!ids.length)return Promise.resolve(false);ids.forEach(function(i){LV[i]=0});
  return sb.rpc("poziomy",{p_ids:ids.slice(0,200)}).then(function(r){if(r.error||!r.data)return false;var zm=false;r.data.forEach(function(x){var v=+x.poziom||1;LV[x.user_id]=v;if(lvZap(x.user_id,v))zm=true});return zm},function(){return false})}
function lv(id){var v=LV[id]||LVZ[id];return v?'<span class="ulv">Lv '+v+'</span>':""}
function autor(x){if(x.rola==="bot")return av(x.avatar_url,x.author)+'<b>'+esc(x.author||"Bot")+'</b>'+badge(x);   /* (10.12) wpis bota (Darmowe gry): bez profilu i poziomu */
  return av(x.avatar_url,x.author)+(x.user_id?'<a href="/tawerna/?profil='+esc(x.user_id)+'" data-nav="p:'+esc(x.user_id)+'" title="Profil w Tawernie">'+esc(x.author||"Gracz")+'</a>':'<b>'+esc(x.author||"Gracz")+'</b>')+lv(x.user_id)+badge(x)}
function ytId(u){var m=String(u||"").trim().match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#\/]|$)/);return m?m[1]:""}
// (2.12) Podgląd linku jak na X: pierwszy link we wpisie → karta (tylko gdy wpis nie ma własnych zdjęć ani filmu).
// Artykuł w Aktualnościach: duży obrazek z tytułem na pasku i „Ze strony grypopolsku.pl” pod spodem (dane z tabeli „news”);
// strona gry: mała karta z okładką (katalog); inne strony: tabela „link_podglad”, a gdy adresu tam nie ma – funkcja Supabase „link-podglad”
// (pobiera tytuł/opis/obrazek raz i zapisuje). Link stojący na końcu wpisu chowamy z tekstu – gdy podglądu nie da się zrobić, wraca jako zwykły link.
var LKRE=/^https?:\/\/(?:www\.)?grypopolsku\.pl\/(aktualnosci|gra)\/([a-z0-9-]+)\/?(?:[?#]\S*)?$/i,URLRE=/https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/,LK={};
// (2.12) karty linków zapamiętane w przeglądarce („tw.lk”, 200 ostatnich; 30 dni, „brak karty” 1 dzień) – obrazek i tytuł od razu, bez „wskakiwania”
var LKP={};try{LKP=JSON.parse(localStorage.getItem("tw.lk")||"{}")||{}}catch(e){}
(function(){var t=Date.now();Object.keys(LKP).forEach(function(k){var x=LKP[k];if(!x||!x.d||t-x.t>(x.d.brak?864e5:30*864e5))delete LKP[k];else LK[k]=x.d})})();
function lkZap(k,d){if(LKP[k]&&JSON.stringify(LKP[k].d)===JSON.stringify(d))return;delete LKP[k];LKP[k]={t:Date.now(),d:d};try{var ks=Object.keys(LKP);ks.slice(0,Math.max(0,ks.length-200)).forEach(function(x){delete LKP[x]});localStorage.setItem("tw.lk",JSON.stringify(LKP))}catch(e){}}
function lkCel(w){if(!w||!w.tresc||(w.zdjecia&&w.zdjecia.length)||w.yt)return null;var m=URLRE.exec(w.tresc.replace(/(^|\n)[ \t]*```[ \t]*\n[\s\S]*?(\n[ \t]*```[ \t]*(?=\n|$)|$)/g,function(x){return x.replace(/\S/g," ")}));if(!m)return null;
  var u=m[0],k=LKRE.exec(u),koniec=!w.tresc.slice(m.index+u.length).trim();
  if(k){var typ=k[1].toLowerCase()==="gra"?"g":"n",sl=k[2].toLowerCase();return {key:typ+":"+sl,href:"/"+(typ==="g"?"gra":"aktualnosci")+"/"+sl+"/",u:u,i:m.index,koniec:koniec}}
  return {key:"x:"+u,href:u,u:u,i:m.index,koniec:koniec,obca:1}}
function lkBox(w){var c=lkCel(w);if(!c||(LK[c.key]&&LK[c.key].brak))return "";   // bez karty – link zostaje w tekście
  return '<div class="twlkw'+(LK[c.key]?' ok':'')+'" data-lk="'+esc(c.key)+'" data-u="'+esc(c.u)+'"'+(c.koniec?' data-uk="1"':'')+'>'+(LK[c.key]?lkIn(LK[c.key],c):'<span class="twlk twlksk"></span>')+'</div>'}
// gdy link z kartą stoi na końcu wpisu, jak na X chowamy go z tekstu (karta i tak prowadzi pod ten adres)
function lkTekst(w){var t=String(w.tresc||""),c=lkCel(w);if(!c||!c.koniec||(LK[c.key]&&LK[c.key].brak))return t;return t.slice(0,c.i).replace(/\s+$/,"")}
function lkImg(u){u=String(u||"");return /^https:\/\//.test(u)?u:/^img\//.test(u)?"/"+u:""}
function lkKrotki(u){u=String(u).replace(/^https?:\/\/(www\.)?/i,"");return u.length>30?u.slice(0,30)+"…":u}
function lkIn(d,c){if(!d||d.brak)return "";var href=c.obca?c.u:c.href,cel=c.obca?' target="_blank" rel="noopener nofollow ugc"':'',dom=d.g||c.key.charAt(0)==="n"?"grypopolsku.pl":(d.d||"");
  if(d.img&&(d.duza||c.key.charAt(0)==="n"))   // duża karta: obrazek, tytuł na pasku, domena pod kartą
    return '<a class="twlk twlkd" href="'+esc(href)+'"'+cel+'><span class="twlki"><img src="'+esc(d.img)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'bez\')"><span class="twlkp">'+esc(d.t)+'</span></span></a><small class="twlkz">Ze strony '+esc(dom)+'</small>';
  return '<a class="twlk twlkm'+(d.g?' g':'')+'" href="'+esc(href)+'"'+cel+'>'+(d.img?'<img src="'+esc(d.img)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+
    '<span class="twlkt"><small>'+esc(dom)+(d.g?' · spolszczenie':'')+'</small><b>'+esc(d.t)+'</b>'+(d.o?'<span>'+esc(d.o)+'</span>':'')+'</span></a>'}
function lkFill(){document.querySelectorAll(".twlkw[data-lk]:not(.ok)").forEach(function(box){var key=box.getAttribute("data-lk");box.classList.add("ok");
  var gotowe=function(d){LK[key]=d;lkZap(key,d);document.querySelectorAll('.twlkw[data-lk="'+key.replace(/["\\]/g,"\\$&")+'"]').forEach(function(x){var u=x.getAttribute("data-u"),c={key:key,u:u,href:key.charAt(0)==="g"?"/gra/"+key.slice(2)+"/":key.charAt(0)==="n"?"/aktualnosci/"+key.slice(2)+"/":u,obca:key.charAt(0)==="x"};
      if(d.brak){x.outerHTML=x.getAttribute("data-uk")?'<p class="twtx twlkr"><a href="'+esc(u)+'" target="_blank" rel="noopener nofollow ugc" title="'+esc(u)+'">'+esc(lkKrotki(u))+'</a></p>':'';return}
      x.innerHTML=lkIn(d,c)})};
  if(LK[key]){gotowe(LK[key]);return}
  if(LK[key+"?"])return;LK[key+"?"]=1;var sl=key.slice(2),typ=key.charAt(0);
  if(typ==="g")gryLoad().then(function(){var g=gra(sl);gotowe(g?{g:1,t:g.n,img:lkImg(g.img),o:[g.pl,g.ty,g.st].filter(Boolean).join(" · ")}:{brak:1})});
  else if(!sb)gotowe({brak:1});
  else if(typ==="n")sb.from("news").select("title,excerpt,cover,image").eq("slug",sl).eq("published",true).maybeSingle().then(function(r){var n=r.data;
    gotowe(n?{t:n.title,img:lkImg(n.image)||lkImg(n.cover),o:String(n.excerpt||"").slice(0,140)}:{brak:1})},function(){gotowe({brak:1})});
  else sb.from("link_podglad").select("dane").eq("url",sl).maybeSingle().then(function(r){
      if(r.data&&r.data.dane){gotowe(r.data.dane.t?r.data.dane:{brak:1});return}
      sb.functions.invoke("link-podglad",{body:{url:sl}}).then(function(f){var d=f&&f.data;gotowe(d&&d.t?d:{brak:1})},function(){gotowe({brak:1})})},function(){gotowe({brak:1})})})}
var lkT=null;new MutationObserver(function(){if(!document.querySelector(".twlkw[data-lk]:not(.ok)"))return;clearTimeout(lkT);lkT=setTimeout(lkFill,30)}).observe(document.documentElement,{childList:true,subtree:true});
function ytBox(id){return '<button type="button" class="twyt" data-yt="'+esc(id)+'" aria-label="Odtwórz film"><img src="https://i.ytimg.com/vi/'+esc(id)+'/hqdefault.jpg" alt="" loading="lazy"><i></i></button>'}
// (2.12) pamięć przeglądarki Tawerny: lista wpisów „tw.f”, wątki „tw.t”, profile „tw.pf” – pokazujemy od razu, baza sprawdza w tle,
// przerysowanie tylko przy zmianie. Wpisy z danymi konta (moje głosy/serca, własny profil) mają „u” i znikają po wylogowaniu (pmCzysc).
function pm(k,id,v,max){try{var m=JSON.parse(localStorage.getItem(k)||"{}")||{};if(v===undefined)return m[id]||null;delete m[id];if(v!==null)m[id]=v;
  var ks=Object.keys(m);ks.slice(0,Math.max(0,ks.length-(max||20))).forEach(function(x){delete m[x]});localStorage.setItem(k,JSON.stringify(m))}catch(e){if(v!==undefined)try{localStorage.removeItem(k)}catch(e2){}}return null}
function pmCzysc(){["tw.f","tw.t","tw.pf"].forEach(function(k){try{var m=JSON.parse(localStorage.getItem(k)||"{}")||{},z=false;Object.keys(m).forEach(function(x){if(m[x]&&m[x].u){delete m[x];z=true}});if(z)localStorage.setItem(k,JSON.stringify(m))}catch(e){}})}
try{if(!Object.keys(localStorage).some(function(k){return /^sb-.*-auth-token$/.test(k)}))pmCzysc()}catch(e){}   // nikt nie jest zalogowany – bez głosów z poprzedniego konta
function pmMoje(x){var u=me();return !x.u||!u||x.u===u.id}   // pamięć bez konta albo tego samego konta
// rysuje tylko, gdy treść się zmieniła (ta sama treść z pamięci zostaje bez mrugania, karty linków i obrazki się nie przeładowują)
function put(el,h){if(!el)return false;if(el._h===h&&el._n&&el._n===el.firstElementChild)return false;el.innerHTML=h;el._h=h;el._n=el.firstElementChild;return true}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}

// ---------- stan ----------
var S={view:"feed",sort:"gorace",rodzaj:"",gra:"",tryb:"",rows:[],od:0,koniec:false,busy:false,pjd:"",sol:{},wpis:null,odp:[],mojeG:{},mojeS:{},comp:false,graSel:"",ytOn:false,rz:"dyskusja",imgs:[]};
var ILE=20;
// widoki z lewego paska: obserwowane gry, na czasie, zapisane, moje wpisy (adres ?widok=…)
var TRYB={szukaj:"szukaj",obs:"obserwowane",czas:"na-czasie",zap:"zapisane",moje:"moje",pow:"powiadomienia",profil:"profil"};
var TRYBN={szukaj:"Szukaj",obs:"Obserwowane",czas:"Na czasie",zap:"Zapisane",moje:"Moje wpisy"};
var TRYBD={szukaj:"",obs:"Wpisy z gier i działów, które obserwujesz",czas:"Gry i #tagi, o których teraz najwięcej się mówi",zap:"Wpisy, które zapisałeś na później",moje:"Wszystko, co napisałeś w Tawernie"};
// moje dane: obserwowane gry, zapisane wpisy, nowe powiadomienia
var ME={u:null,obs:[],zap:{},pn:0,tw:[],twn:0};
function powN(){return Math.max(ME.pn||0,ME.twn||0)}   // (2.12) powiadomienia strony liczą już te same zdarzenia z Tawerny – bez sumowania (było podwójnie)
// „przeczytane do” – zapisane na koncie (tabela tawerna_seen), więc telefon i komputer wiedzą to samo; pamięć przeglądarki tylko jako zapas
function powSeen(){var l=0;try{l=+localStorage.getItem("tw.pw."+(ME.u||""))||0}catch(e){}return Math.max(ME.twSeen||0,l)}
// odpowiedzi innych osób na moje wpisy i moje odpowiedzi w Tawernie (to są powiadomienia Tawerny – bez nowych tabel)
// powiadomienia Tawerny = odpowiedzi na moje wpisy + ❤️ pod moimi wpisami i odpowiedziami (1.12, z nickiem jak na X)
function twPowLoad(){var u=me();if(!u||!sb)return Promise.resolve([]);
  return Promise.all([twOdpLoad(),sb.rpc("tawerna_moje_serca",{p_ile:60}).then(function(r){return r.data||[]},function(){return []}),
    sb.rpc("tawerna_moje_wzmianki",{p_ile:40}).then(function(r){return r.data||[]},function(){return []})]).then(function(a){
    // ta sama odpowiedź może być i odpowiedzią na mój wpis, i wzmianką – wtedy pokazujemy tylko odpowiedź
    var odp={};a[0].forEach(function(x){odp[x.id]=1});
    return a[0].concat(a[1].map(function(x){x.serce=true;return x}),a[2].filter(function(x){return !(x.odp_id&&odp[x.odp_id])}).map(function(x){x.wzm=true;return x}))})}
function twOdpLoad(){var u=me();if(!u||!sb)return Promise.resolve([]);
  return Promise.all([sb.from("tawerna_wpisy").select("id,tytul").eq("user_id",u.id).order("created_at",{ascending:false}).limit(300),sb.from("tawerna_odp").select("id,wpis_id").eq("user_id",u.id).order("created_at",{ascending:false}).limit(500)]).then(function(a){
    var w=a[0].data||[],o=a[1].data||[];if(!w.length&&!o.length)return [];var or=[];if(w.length)or.push("wpis_id.in.("+w.map(function(x){return x.id}).join(",")+")");if(o.length)or.push("parent_id.in.("+o.map(function(x){return x.id}).join(",")+")");
    var mojeO={};o.forEach(function(x){mojeO[x.id]=1});
    return sb.from("tawerna_odp").select("id,wpis_id,parent_id,user_id,author,avatar_url,rola,ranga,tresc,created_at").or(or.join(",")).neq("user_id",u.id).order("created_at",{ascending:false}).limit(60).then(function(r){var l=r.data||[];if(!l.length)return [];
      var ids=[];l.forEach(function(x){if(ids.indexOf(x.wpis_id)<0)ids.push(x.wpis_id)});
      return sb.from("tawerna_wpisy").select("id,tytul,user_id").in("id",ids).then(function(t){var m={};(t.data||[]).forEach(function(x){m[x.id]=x});l.forEach(function(x){x.wpis=m[x.wpis_id]||{id:x.wpis_id,tytul:"wpis"};x.naOdp=!!(x.parent_id&&mojeO[x.parent_id])&&!(x.wpis.user_id===u.id&&!x.parent_id)});return l})})},function(){return []})}

function readUrl(){var p=new URLSearchParams(location.search),m=location.pathname.match(/^\/tawerna\/(\d+)(?:-[^\/]*)?\/?$/),w=p.get("w")||(m&&m[1])||document.body.getAttribute("data-w");
  if(w&&/^\d+$/.test(w)){S.view="watek";S.wid=+w}else{S.view="feed";S.wid=null}
  var so=p.get("sort")||store("tw.sort");S.sort=SORTS.some(function(x){return x[0]===so})?so:"gorace";   // (3.12) bez wyboru w adresie – ostatnio wybrana zakładka (jak na X)
  var r=p.get("rodzaj");S.rodzaj=RZ[r]?r:"";var pjp=p.get("projekty");S.pjd=pjp===PJD.t.u?"t":pjp===PJD.g.u?"g":"";if(S.rodzaj==="projekt"){S.rodzaj="";S.pjd=S.pjd||"g"}S.roz=p.get("roz")==="1";S.gra=(p.get("gra")||"").slice(0,200);var dm=location.pathname.match(/^\/tawerna\/(d|gra|artykul)\/([^\/]+)\/?$/);if(dm&&!S.gra){var dk=decodeURIComponent(dm[2]).slice(0,195);S.gra=dm[1]==="d"?"d:"+dk:dm[1]==="artykul"?"news:"+dk:dk}if(pjZk(S.gra)){S.pjd=pjZk(S.gra);S.gra=""}
  if(OKP){S.view="feed";S.wid=null;S.gra="d:okazje";S.okd=okHashTab()||(S.okd||0);if(S.okd==="d"||S.okd==="w"||S.okd===1)S.okd="o"}
  else if(POZA[S.gra]&&S.view==="feed"){location.replace("/okazje/"+location.search+(S.gra==="d:darmowe-gry"?"#za-darmo":location.hash));S.gra="d:okazje"}
  if(S.gra==="d:darmowe-gry"){S.gra="d:okazje";S.okd=1}   // (16.12) stary adres działu Darmowe gry (linki z Discorda) = Okazje, zakładka „🎁 Za darmo”
  S.pronowy=S.gra===PRO&&p.has("nowa");S.pronaz=S.pronowy?p.get("nowa").slice(0,100):"";
  var wd=p.get("widok");if(wd==="zgloszenia"&&!OKP)location.replace("/#/moderacja");   // (30.12) zgłoszenia z Tawerny są teraz w zakładce Moderacja
  S.q=szCzysc(p.get("szukaj")||"");if(S.q&&!wd)wd="szukaj";S.tryb=Object.keys(TRYB).filter(function(k){return TRYB[k]===wd})[0]||(p.get("moje")==="1"?"moje":"");var pr=p.get("profil");S.prof=null;if(pr&&/^[0-9a-f-]{36}$/i.test(pr)){S.tryb="osoba";S.prof=pr}if(S.tryb){S.gra="";S.rodzaj="";S.roz=false}var pt=p.get("tab");S.ptab=pt==="odpowiedzi"?"o":pt==="zapisane"?"z":"w";if(OKP){S.tryb="";S.rodzaj="";S.gra="d:okazje"}}
function feedUrl(){if(S.pjd&&!S.tryb&&!S.gra)return pjUrl(S.pjd);var p=new URLSearchParams();if(S.tryb==="osoba")p.set("profil",S.prof);else if(S.tryb==="szukaj")p.set("szukaj",S.q||"");else if(S.tryb)p.set("widok",TRYB[S.tryb]);if((S.tryb==="osoba"||S.tryb==="profil")&&S.ptab!=="w")p.set("tab",S.ptab==="o"?"odpowiedzi":"zapisane");var dzb=!S.tryb&&!!S.gra;if(!S.tryb){if(S.sort!=="gorace")p.set("sort",S.sort);if(S.rodzaj)p.set("rodzaj",S.rodzaj);if(S.roz)p.set("roz","1");if(S.gra&&!dzb)p.set("gra",S.gra)}var q=p.toString();return (dzb&&POZA[S.gra]?"/okazje/":dzb?dzUrl(S.gra):"/tawerna/")+(q?"?"+q:"")}

var ME_ING=false;   // (9.12) trwa wczytywanie moich danych (zapisane, obserwowane) – listy „Zapisane”/„Obserwowane” czekają, zamiast pokazać „Brak”
function meLoad(){var u=me();if(!u||!sb){ME={u:null,obs:[],zap:{},pn:0};return Promise.resolve()}var uid=u.id;ME_ING=true;
  return Promise.all([sb.from("tawerna_obserwuj").select("gra").order("created_at",{ascending:true}),sb.from("tawerna_zapisane").select("wpis_id"),sb.rpc("powiad_nowe"),sb.rpc("tawerna_seen_at").then(function(r){return r},function(){return {}})]).then(function(a){if(!me()||me().id!==uid)return;
    ME={u:uid,obs:(a[0].data||[]).map(function(x){return x.gra}),zap:{},pn:+a[2].data||0,tw:[],twn:0,twSeen:(a[3]&&a[3].data&&Date.parse(a[3].data))||0};(a[1].data||[]).forEach(function(x){ME.zap[x.wpis_id]=1});
    renderLeft();paintMine();zglLicz();loginPo();
    return twPowLoad().then(function(l){if(!me()||me().id!==uid)return;ME.tw=l;var sn=powSeen();ME.twn=sn?l.filter(function(x){return new Date(x.created_at).getTime()>sn}).length:Math.min(l.length,9);renderLeft();renderBottom()})},function(){}).then(function(){ME_ING=false},function(){ME_ING=false})}
// przyciski „Zapisz” i „Obserwuj grę” po wczytaniu moich danych / po kliknięciu
function paintMine(){document.querySelectorAll("[data-act=zap]").forEach(function(b){var on=!!ME.zap[b.getAttribute("data-id")];b.classList.toggle("on",on);b.innerHTML=(on?IC.zapOn:IC.zap)+'<span class="twlbl">'+(on?"Zapisane":"Zapisz")+'</span>';b.title=on?"Zapisane":"Zapisz na później"});
  document.querySelectorAll("[data-act=obs]").forEach(function(b){var on=ME.obs.indexOf(b.getAttribute("data-g"))>=0;b.classList.toggle("on",on);b.textContent=on?"✓ Obserwujesz":obsTxt(b.getAttribute("data-g")||"")})}
function zapBtn(id){var on=!!ME.zap[id];return '<button type="button" class="twab twzap'+(on?" on":"")+'" data-act="zap" data-id="'+id+'" title="'+(on?"Zapisane":"Zapisz na później")+'">'+(on?IC.zapOn:IC.zap)+'<span class="twlbl">'+(on?"Zapisane":"Zapisz")+'</span></button>'}
// (1.01.2027, właściciel) kciuk w górę i w dół w jednym kafelku zamiast strzałek ▲▼: jedna osoba = jeden kciuk, pilnuje tego baza (tawerna_kciuk, SQL tawerna/kciuki.sql w repo bota).
// Mój kciuk: S.mojeS / moje_serce = w górę, moj_glos albo S.mojeG: -1 = w dół, 1 = stara strzałka ▲ (liczy się jak w górę). Liczby: serca = w górę, minusy = w dół.
function kcMoj(o,x,g){return S.mojeS[o+x.id]||x.moje_serce||g===1?1:g===-1?-1:0}
function kcIn(v,g,d){return '<button type="button" class="twab twser'+(v===1?" on":"")+'" data-act="kciuk" data-v="1" aria-pressed="'+(v===1)+'" aria-label="Kciuk w górę: '+g+'" title="Lubię to">'+(v===1?IC.serceOn:IC.serce)+(g?'<b>'+g+'</b>':'')+'</button>'+   // zero = sam kciuk, bez liczby (też w dół)
  '<button type="button" class="twab twmin'+(v===-1?" on":"")+'" data-act="kciuk" data-v="-1" aria-pressed="'+(v===-1)+'" aria-label="Kciuk w dół: '+d+'" title="Nie podoba mi się">'+(v===-1?IC.minusOn:IC.minus)+(d?'<b>'+d+'</b>':'')+'</button>'}
function kcBtn(o,x,g){return '<span class="twkc" data-o="'+o+'" data-id="'+x.id+'">'+kcIn(kcMoj(o,x,g),+x.serca||0,+x.minusy||0)+'</span>'}
function doKciuk(b){var u=me();if(!u){login();return}var bx=b.closest(".twkc"),o=bx.getAttribute("data-o"),id=+bx.getAttribute("data-id"),v=+b.getAttribute("data-v"),k=o+id;
  var row=o==="w"?(S.view==="watek"&&S.wpis&&S.wpis.id===id?S.wpis:S.rows.find(function(x){return x.id===id})):S.odp.find(function(x){return x.id===id});if(!row)return;
  if(v===-1&&row.user_id===u.id){toast("Nie można dać kciuka w dół swojemu wpisowi.",true);return}
  var prev=kcMoj(o,row,o==="w"&&S.view!=="watek"?row.moj_glos:S.mojeG[k]),nv=prev===v?0:v,g0=+row.serca||0,d0=+row.minusy||0,nr=(S.kcNr=(S.kcNr||0)+1);S.kcO=S.kcO||{};S.kcO[k]=nr;
  function set(x,val,g,d,th){x.serca=g;x.minusy=d;x.glosy=g-d;if(!th){x.moje_serce=val===1;x.moj_glos=val===-1?-1:null}return x}
  function paint(val,g,d){document.querySelectorAll('.twkc[data-o="'+o+'"][data-id="'+id+'"]').forEach(function(x){var f=x.contains(document.activeElement)&&document.activeElement.getAttribute("data-v");x.innerHTML=kcIn(val,g,d);if(f)x.querySelector('[data-v="'+f+'"]').focus({preventScroll:true})});
    S.mojeS[k]=val===1;S.mojeG[k]=val===-1?-1:0;set(row,val,g,d,o!=="w"||S.view==="watek");
    if(o==="w")pmWpis(id,function(x,e,th){set(x,val,g,d,th);if(th){e.g=e.g||{};e.g[k]=S.mojeG[k];e.s=(e.s||[]).filter(function(q){return q!==k});if(val===1)e.s.push(k)}return x});thZapisz()}
  paint(nv,Math.max(0,g0+(nv===1)-(prev===1)),Math.max(0,d0+(nv===-1)-(prev===-1)));
  sb.rpc("tawerna_kciuk",{p_obiekt:o,p_id:id,p_k:nv}).then(function(r){if(r.error)throw r.error;if(S.kcO[k]===nr)paint(nv,+r.data.g||0,+r.data.d||0)}).catch(function(e){if(S.kcO[k]===nr)paint(prev,g0,d0);toast("Nie udało się zapisać kciuka: "+plErr(e),true)})}
// moje serduszka (podświetlenie ♥) – dla wpisów spoza listy „tawerna_lista” i dla odpowiedzi w wątku
function mojeSerca(o,ids){if(!sb||!me()||!ids.length)return Promise.resolve();return sb.from("tawerna_serca").select("obiekt,obiekt_id").eq("obiekt",o).in("obiekt_id",ids).then(function(r){(r.data||[]).forEach(function(x){S.mojeS[x.obiekt+x.obiekt_id]=true})},function(){})}
function shBtn(u,t){return '<button type="button" class="twab twsh" data-act="udost" data-u="'+u+'" data-t="'+esc(t||"")+'" title="Udostępnij" aria-haspopup="true">'+IC.udost+'<span class="twlbl">Udostępnij</span></button>'}
function obsBtn(k){var on=ME.obs.indexOf(k)>=0;return '<button type="button" class="twsmall twobs'+(on?" on":"")+'" data-act="obs" data-g="'+esc(k)+'">'+(on?"✓ Obserwujesz":obsTxt(k))+'</button>'}
// (9.12) Pamięć list i wątków (tw.f, tw.t, tw.pf) zmienia się od razu przy każdej akcji – po odświeżeniu nie widać starego stanu
function wPam(w){var g=w.gra&&GRY?gra(w.gra):null,x={};for(var k in w)if(!/^_g[nxip]$/.test(k))x[k]=w[k];if(g){x._gn=g.n;x._gx=!g.news&&!g.dz;x._gi=g.img||"";x._gp=g.pl||""}return x}
function pmWpis(id,fn){try{var m=JSON.parse(localStorage.getItem("tw.f")||"{}")||{},z=false;Object.keys(m).forEach(function(k){var e=m[k];if(!e||!e.rows)return;var r=[];e.rows.forEach(function(x){if(x.id!==id){r.push(x);return}z=true;var y=fn(x,e,false);if(y)r.push(y)});e.rows=r});if(z)localStorage.setItem("tw.f",JSON.stringify(m))}catch(e){}
  try{var t=JSON.parse(localStorage.getItem("tw.t")||"{}")||{},c=t["w"+id];if(c&&c.wpis){var y=fn(c.wpis,c,true);if(y)c.wpis=y;else delete t["w"+id];localStorage.setItem("tw.t",JSON.stringify(t))}}catch(e){}}
function thZapisz(){if(S.view==="watek"&&S.wpis)try{pm("tw.t","w"+S.wpis.id,JSON.parse(thJson()),25)}catch(e){}}
function pfLicz(d){var u=me();if(!u)return;var c=pm("tw.pf",u.id);if(c&&c.n&&c.n.w!=null){c.n.w=Math.max(0,c.n.w+d);pm("tw.pf",u.id,c,30)}if(PROF.id===u.id&&PROF.n&&PROF.n.w!=null)PROF.n.w=Math.max(0,PROF.n.w+d)}
function pmNowy(w){var u=me();if(!u)return;var x=wPam(w);x.moj_glos=null;x.moje_serce=false;
  try{var m=JSON.parse(localStorage.getItem("tw.f")||"{}")||{},z=false;Object.keys(m).forEach(function(k){var e=m[k];if(!e||!e.rows||e.u&&e.u!==u.id)return;var p=new URLSearchParams(k.split("?")[1]||""),wd=p.get("widok"),pr=p.get("profil"),tb=p.get("tab"),ok=false,km=/^\/tawerna\/(d|gra|artykul)\/([^\/?]+)/.exec(k),kg=km?(km[1]==="d"?"d:":km[1]==="artykul"?"news:":"")+decodeURIComponent(km[2]):p.get("gra")||"";   /* (30.12) lista gry / działu z ładnego adresu – nowy wpis wchodził do pamięci każdej z nich */
    
    if(wd==="moje"||(wd==="profil"&&!tb)||(pr===u.id&&!tb))ok=true;
    else if(wd==="obserwowane")ok=obsMa(w);
    else if(!wd&&!pr&&!p.get("szukaj")){var so=p.get("sort")||"gorace";ok=so!=="najlepsze"&&(!p.get("rodzaj")||p.get("rodzaj")===w.rodzaj)&&(kg===PRK?w.rodzaj==="poradnik":!kg||kg===w.gra)}
    if(!ok)return;var i=0;if(!wd&&!pr)while(i<e.rows.length&&e.rows[i].przypiety)i++;e.rows=e.rows.filter(function(y){return y.id!==w.id});e.rows.splice(i,0,x);if(e.rows.length>ILE){e.rows.length=ILE;e.k=false}z=true});
    if(z)localStorage.setItem("tw.f",JSON.stringify(m))}catch(e){}
  pfLicz(1)}
// „Zapisane” w pamięci przeglądarki zmieniają się od razu przy Zapisz / Usuń (bez starego wpisu po odświeżeniu)
function zapWidok(){return S.view==="feed"&&(S.tryb==="zap"||((S.tryb==="profil"||S.tryb==="osoba")&&S.ptab==="z"))}
function zapPam(id,dodaj){var w=null;if(dodaj){w=(S.wpis&&S.wpis.id===id?S.wpis:null)||S.rows.find(function(x){return x.id===id})||null;if(w)w=wPam(w)}
  try{var m=JSON.parse(localStorage.getItem("tw.f")||"{}")||{},z=false;Object.keys(m).forEach(function(k){if(!/[?&](widok|tab)=zapisane(&|$)/.test(k)||!m[k]||!m[k].rows)return;var e=m[k],r=e.rows.filter(function(x){return x.id!==id});
    if(dodaj){if(!w){delete m[k];z=true;return}r.unshift(w);r.sort(function(a,b){return String(b.created_at).localeCompare(String(a.created_at))});if(r.length>ILE){r=r.slice(0,ILE);e.k=false}}
    if(r.length!==e.rows.length||dodaj){e.rows=r;z=true;if(!r.length)delete m[k]}});if(z)localStorage.setItem("tw.f",JSON.stringify(m))}catch(e){}
  if(!dodaj&&zapWidok()){var n=S.rows.length;S.rows=S.rows.filter(function(x){return x.id!==id});if(S.rows.length!==n){S.od=Math.max(0,S.od-1);drawList()}}}
function toggleZap(id){if(!me()){login();return}var on=!!ME.zap[id];if(on)delete ME.zap[id];else ME.zap[id]=1;paintMine();zapPam(id,!on);meZapisz();
  (on?sb.from("tawerna_zapisane").delete().eq("wpis_id",id):sb.from("tawerna_zapisane").insert({wpis_id:id})).then(function(r){if(r.error)throw r.error;toast(on?"Usunięto z zapisanych.":"Zapisano – znajdziesz to w „Zapisane”.")}).catch(function(e){if(on)ME.zap[id]=1;else delete ME.zap[id];paintMine();zapPam(id,on);meZapisz();toast("Nie udało się: "+plErr(e),true)})}
function obsPam(k,dodaj){try{var m=JSON.parse(localStorage.getItem("tw.f")||"{}")||{},z=false;Object.keys(m).forEach(function(q){if(!/[?&]widok=obserwowane(&|$)/.test(q)||!m[q])return;z=true;if(dodaj)delete m[q];else{m[q].rows=(m[q].rows||[]).filter(obsMa)}});if(z)localStorage.setItem("tw.f",JSON.stringify(m))}catch(e){}
  if(!dodaj&&S.view==="feed"&&S.tryb==="obs"){var n=S.rows.length;S.rows=S.rows.filter(obsMa);if(S.rows.length!==n)drawList()}}   // (9.12) nowa gra: wpisy dojdą z bazy (zamiast starej listy)
// (22.12) wpisy o obserwowanych grach / działach + obserwowane projekty twórców; (2.01.2027) także Poradniki (rodzaj) i działy projektów (etap zna lista projektów, bo starsze biorą go z katalogu)
function pjEtap(w){var x=(PJL||[]).find(function(y){return y.id===w.id});return (x||pjWiersz(w)).e==="gotowe"?"g":"t"}
function obsMa(w){var O=ME.obs;return !!(w.gra&&O.indexOf(w.gra)>=0||O.indexOf("p:"+w.id)>=0||w.rodzaj==="poradnik"&&O.indexOf(PRK)>=0||w.rodzaj==="projekt"&&O.indexOf(PJK[pjEtap(w)])>=0)}
function obsFiltr(T){var c=[],pi=[],g=[],t=ME.obs.indexOf(PJK.t)>=0,k=ME.obs.indexOf(PJK.g)>=0;
  ME.obs.forEach(function(o){if(jestPj(o))pi.push(+o.slice(2));else if(o===PRK)c.push("rodzaj.eq.poradnik");else if(!pjZk(o))g.push(o)});
  if(t&&k)c.push("rodzaj.eq.projekt");else if(t||k)(PJL||[]).forEach(function(x){if((x.e==="gotowe")===k&&pi.indexOf(x.id)<0)pi.push(x.id)});
  if(!c.length&&!pi.length&&g.length)return T.in("gra",g);if(!c.length&&!g.length)return T.in("id",pi);
  if(pi.length)c.push("id.in.("+pi.join(",")+")");if(g.length)c.push("gra.in.("+g.map(function(x){return '"'+x.replace(/["\\]/g,"")+'"'}).join(",")+")");return T.or(c.join(","))}
function obsLista(T){var pj=ME.obs.filter(pjZk).length===1;   // jeden dział projektów = najpierw lista projektów (z niej etapy)
  function q(){return obsFiltr(T).order("created_at",{ascending:false}).range(S.od,S.od+ILE-1)}return pj?pjLaduj().then(q):q()}
function obsTxt(k){return /^news:/.test(k)?"Obserwuj":jestDz(k)?"Obserwuj dział":jestPj(k)?"Obserwuj projekt":"Obserwuj grę"}
function toggleObs(k){if(!me()){login();return}var i=ME.obs.indexOf(k),on=i>=0;if(on)ME.obs.splice(i,1);else ME.obs.push(k);paintMine();renderLeft();obsPam(k,!on);
  (on?sb.from("tawerna_obserwuj").delete().eq("gra",k):sb.from("tawerna_obserwuj").insert({gra:k})).then(function(r){if(r.error)throw r.error;toast(jestPj(k)?(on?"Nie obserwujesz już tego projektu.":"Obserwujesz projekt – dostaniesz 🔔 o nowej wersji i postępach."):on?(jestDz(k)?"Nie obserwujesz już działu "+graNazwa(k)+".":"Nie obserwujesz już tej gry."):"Obserwujesz "+graNazwa(k)+" – wpisy znajdziesz w „Obserwowane”.")}).catch(function(e){var j=ME.obs.indexOf(k);if(on&&j<0)ME.obs.push(k);if(!on&&j>=0)ME.obs.splice(j,1);paintMine();renderLeft();obsPam(k,true);toast("Nie udało się: "+plErr(e),true)})}

// ---------- układ strony ----------
function shell(){var root=$("tw");if(!root)return;
  if(OKP){if(!$("twc"))root.innerHTML='<section class="twc" id="twc"></section>';if(!DZ0){DZ0=true;dzLoad()}renderRight();return}   // (16.12) /okazje/ – bez bocznych kolumn, „+” i dolnego paska Tawerny
  if(!$("twc"))root.innerHTML='<aside class="twl" id="twl"></aside><section class="twc" id="twc"></section><aside class="twr" id="twra">'+szBox("twsz")+'<div class="twrc" id="twr"></div></aside>';
  if(!$("twsz")){var ra=root.querySelector("aside.twr");if(ra){ra.id="twra";ra.innerHTML=szBox("twsz")+'<div class="twrc" id="twr"></div>'}}
  if(!$("twfab")){var f=document.createElement("button");f.type="button";f.className="twfab";f.id="twfab";f.setAttribute("aria-label","Napisz wpis");f.textContent="+";document.body.appendChild(f);f.onclick=function(){if(pjD())pjNowy();else if(proD())proNowa();else openComp()}}
  renderLeft();renderRight();renderBottom()}
// telefon: pasek na dole ekranu jak w aplikacji (Katalog / Tawerna / Powiadomienia / Profil)
function renderBottom(){if(OKP)return;var n=$("twbn");if(!n){n=document.createElement("nav");n.id="twbn";n.className="twbn";n.setAttribute("aria-label","Menu na telefonie");document.body.appendChild(n);document.body.classList.add("twbn-on")}
  var u=me(),ic=function(d){return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'};
  n.innerHTML='<a href="/#katalog">'+ic('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>')+'Katalog</a>'+
    '<a href="/tawerna/"'+(S.tryb==="pow"||S.tryb==="profil"?'':' class="on"')+' data-nav="">'+ic('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>')+'Tawerna</a>'+
    '<a href="/tawerna/?widok=powiadomienia" data-nav="pow"'+(S.tryb==="pow"?' class="on"':'')+'>'+ic('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>')+(u&&powN()?'<span class="bd">'+(powN()>99?"99+":powN())+'</span>':'')+'Powiadomienia</a>'+
    '<a href="/tawerna/?widok=profil" data-nav="profil"'+(S.tryb==="profil"?' class="on"':'')+'>'+ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')+'Profil</a>'}
var LI={roz:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',szukaj:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  zgl:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M12 8v5M12 16h.01"/>',
  dla:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  obs:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  czas:'<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z"/>',
  pow:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>',czat:'<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
  zap:'<path d="M6 3h12v18l-6-4-6 4z"/>',
  moje:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  prof:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'};
function li(k){return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+LI[k]+'</svg>'}
function hashtag(n){return "#"+String(n||"").replace(/\[[^\]]*\]/g," ").replace(/['’`]/g,"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/ł/g,"l").replace(/Ł/g,"L").split(/[^A-Za-z0-9]+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1)}).join("")}
function renderLeft(){var l=$("twl");if(!l)return;if(!DZ0){DZ0=true;dzLoad()}var u=me()||(MEC&&!G.ready?{id:MEC.u}:null),f=S.view==="feed";meZapisz();if(!GRY&&ME.obs.length){gryLoad().then(renderLeft)}
  function it(spec,on,ic,label,extra){
    return '<a class="twmi'+(on?" on":"")+'" href="/tawerna/'+(spec?"?widok="+TRYB[spec]:"")+'" '+'data-nav="'+spec+'"'+'>'+li(ic)+'<span>'+label+'</span>'+(extra||"")+'</a>'}
  if(u&&ME.obs.some(function(k){return jestPj(k)&&!pjNazwa(k)})&&!PJL_T&&sb)pjLaduj().then(renderLeft,function(){});
  var obsList=u?ME.obs.filter(function(k){return !jestDz(k)}).map(function(k){if(jestPj(k)){var pn=pjNazwa(k),pi=+k.slice(2);return pn?'<a class="twmi twtag'+(S.view==="watek"&&S.wid===pi?" on":"")+'" href="/tawerna/'+pi+'/" title="'+esc(pn)+' – projekt">📦 '+esc(pn)+'</a>':""}return '<a class="twmi twtag'+(f&&S.gra===k?" on":"")+'" href="'+dzUrl(k)+'" data-nav="g:'+esc(k)+'" title="'+esc(graNazwa(k))+'">'+esc(graTag(k))+'</a>'}).join(""):"";
  l.innerHTML='<nav class="twnav" aria-label="Tawerna">'+
    it("",f&&!S.tryb&&!S.gra&&!S.roz&&!S.pjd,"dla","Dla Ciebie")+it("obs",f&&S.tryb==="obs","obs","Obserwowane")+it("czas",f&&S.tryb==="czas","czas","Na czasie")+'<a class="twmi'+(f&&S.roz&&!S.tryb&&!S.gra?" on":"")+'" href="/tawerna/?roz=1" data-nav="rozall">'+li("roz")+'<span>Rozwiązane</span></a>'+
    it("pow",f&&S.tryb==="pow","pow","Powiadomienia",powN()?'<span class="twbd">'+(powN()>99?"99+":powN())+'</span>':'')+
    // (2.12) „Czat” jak na X – otwiera okienko czatu (na telefonie na cały ekran)
    (u?'<a class="twmi" id="twmcz" href="/#/profil/'+esc(u.id)+'/wiadomosci" data-cz="otworz">'+li("czat")+'<span>Czat</span>'+(CZ.n?'<span class="twbd">'+(CZ.n>99?"99+":CZ.n)+'</span>':'')+'</a>':
      '<a class="twmi" href="/#/profil" data-act="zaloguj">'+li("czat")+'<span>Czat</span></a>')+
    it("zap",f&&S.tryb==="zap","zap","Zapisane")+
    (isMod()?'<a class="twmi" href="/#/moderacja">'+li("zgl")+'<span>Moderacja</span>'+(ZGLN?'<span class="twbd">'+ZGLN+'</span>':'')+'</a>':'')+
    it("profil",f&&(S.tryb==="profil"||(S.tryb==="osoba"&&u&&S.prof===u.id)),"prof","Mój profil")+
    '</nav><button type="button" class="twnew" data-act="nowy">Napisz wpis</button>'+
    ('<div class="twsec">Działy</div><div class="twnav">'+dzKol().map(function(d){var z=pjZk(d.k);return '<a class="twmi twtag twdz'+(f&&dzTen()===d.k?" on":"")+'" href="'+dzUrl(d.k)+'" data-nav="'+esc(dzNav(d.k))+'" title="'+esc(z?PJD[z].t:d.opis||d.n)+'"><span class="twdzi" aria-hidden="true">'+esc(d.ik)+'</span><span>'+esc(d.n)+'</span>'+(u&&ME.obs.indexOf(d.k)>=0?'<span class="twdzo" title="Obserwujesz">✓</span>':'')+'</a>'}).join("")+
      (isAdmin()?'<button type="button" class="twmi twmut" data-act="dznowy">+ Nowy dział</button>':'')+'</div>')+
    '<div class="twsec">Obserwowane gry</div><div class="twnav">'+obsList+
    (u?'<button type="button" class="twmi twmut" data-act="obsdodaj">+ Obserwuj grę</button><div class="twgpick" id="twobox" hidden><input class="twin" id="twog" type="search" autocomplete="off" placeholder="Nazwa gry albo działu…" aria-label="Wyszukaj grę albo dział do obserwowania"><div class="twglist" id="twogl" hidden></div></div>':'<button type="button" class="twmi twmut" data-act="zaloguj">Zaloguj się, żeby obserwować gry</button>')+'</div>'
  var hd=$("twdzh");if(hd&&f&&jestDz(dzTen())&&!!hd.querySelector("[data-act=dzedytuj]")!==isAdmin())hd.outerHTML=gameHead(dzTen(),true)}   // (2.01.2027) rola przyszła po narysowaniu nagłówka – „Edytuj dział” bez odświeżania
var GRYTOP=null,CZAS=null,TOPSW=false;
// (2.12) „Na czasie” od razu z pamięci („tw.top”, publiczne: nazwy i okładki gier), świeże liczby w tle – bez skakania prawej kolumny
try{GRYTOP=JSON.parse(localStorage.getItem("tw.top")||"null")}catch(e){GRYTOP=null}
function topG(t){var g=gra(t.k);return g?{n:g.n,img:g.img,ik:g.ik,pl:g.pl,au:g.au}:{n:t.n||graNazwa(t.k),img:t.img||"",ik:t.ik,pl:t.pl,au:t.au}}
function renderRight(){var r=$("twr");if(!r)return;
  if(S.view==="feed"&&jestDz(S.gra)){var dd=gra(S.gra)||{n:graNazwa(S.gra),ik:"💬",opis:""};   // (10.12) dział
    r.innerHTML='<div class="twbox"><h3>'+esc(dd.ik+" "+dd.n)+'</h3>'+(dd.opis?'<p>'+esc(dd.opis)+'</p>':'')+(S.gra===PRO?'<ul class="twrules"><li>Jedna gra = jedna prośba. Jeśli już jest na liście, kliknij „Też czekam”.</li><li>Gdy spolszczenie pojawi się w katalogu, wszyscy czekający dostaną 🔔.</li><li>Tłumaczysz gry? „Obserwuj dział”, a nowe prośby znajdziesz w „Obserwowane”.</li></ul>':S.gra===PRK?'<p>Piszesz poradnik do gry? Wybierz rodzaj „Poradnik” i grę – będzie i tutaj, i przy tej grze.</p>':'<p>Kliknij „Obserwuj dział”, a nowe wpisy z tego działu znajdziesz w „Obserwowane”.</p>')+'</div>'+
      (S.gra===OKK?'<div class="twbox"><h3>Jak to działa?</h3><ul class="twrules"><li>Ceny sprawdzamy co 30 minut, w złotówkach dla Polski.</li><li>Tylko oficjalne sklepy: Steam, GOG, Epic, Ubisoft, EA, Microsoft, Battle.net – bez sklepów z kluczami.</li><li>Na górze gry, które mają spolszczenie albo polską wersję.</li><li>Na czacie dzielcie się okazjami – bez linków do nieoficjalnych sklepów.</li></ul></div>':'')+
      '<div class="twbox"><h3>Zasady Tawerny</h3><ul class="twrules"><li>Tylko legalne źródła – bez linków do pirackich gier i plików ISO.</li><li>Piszemy rzeczowo i z szacunkiem.</li><li>Porządku pilnują ADMIN i moderatorzy. Coś nie tak? Kliknij „Zgłoś”.</li></ul></div>';return}
  if(S.view==="feed"&&S.gra&&/^news:/.test(S.gra)){var gn=gra(S.gra)||{slug:S.gra.slice(5)};   // (2.12) subforum artykułu
    r.innerHTML='<div class="twbox"><h3>O artykule</h3>'+(gn.n?'<p style="color:var(--text)">'+esc(gn.n)+'</p>':'')+'<a class="twnew" style="margin-top:10px;text-decoration:none" href="/aktualnosci/'+encodeURIComponent(gn.slug)+'/">Czytaj artykuł</a></div>'+
      '<div class="twbox"><h3>Rozmowy o artykule</h3><ul class="twrules"><li>Pytania i wrażenia po lekturze – wszystko tutaj.</li><li>Te same wpisy widać pod artykułem w Aktualnościach.</li><li>Kliknij „Obserwuj”, żeby nie przegapić nowych wpisów.</li></ul></div>';
    if(!gra(S.gra))gryLoad().then(function(){if(gra(S.gra))renderRight()});return}
  if(S.view==="feed"&&S.gra){var g=gra(S.gra);
    r.innerHTML=(g?'<div class="twbox"><h3>O spolszczeniu</h3><p style="color:var(--text)">'+[g.ty,g.pl,g.st,g.ver?"wersja "+esc(g.ver):""].filter(Boolean).map(esc).join(" · ")+'</p>'+(g.au?'<p>Autor: '+esc(g.au)+'</p>':'')+'<a class="twnew" style="margin-top:10px;text-decoration:none" href="/gra/'+encodeURIComponent(S.gra)+'/">Pobierz spolszczenie</a></div>':'')+
      '<div class="twbox"><h3>Zanim napiszesz</h3><ul class="twrules"><li>Zajrzyj do instrukcji w paczce i do opisu na stronie gry.</li><li>Podaj wersję gry i spolszczenia oraz skąd masz grę (Steam, GOG…).</li><li>Zgłaszasz problem? Napisz, w którym miejscu gry go widać.</li></ul></div>';
    if(!g)gryLoad().then(function(){if(gra(S.gra))renderRight()});return}
  r.innerHTML='<div class="twbox"><h3>🍺 Witaj w Tawernie!</h3><p>Pytaj o instalację, zgłaszaj problemy ze spolszczeniami, pokazuj zrzuty i dziel się poradnikami.</p><p>Dobrym wpisom i odpowiedziom daj kciuk w górę 👍, a słabym albo nie na temat – w dół 👎. Autor pytania oznacza odpowiedź, która pomogła, jako <b style="color:var(--ok)">✓ Rozwiązane</b>.</p></div>'+
    (S.tryb==="czas"?'':'<div class="twbox" id="twtop"><h3>Na czasie</h3>'+(GRYTOP?topHtml():'<p>Wczytywanie…</p>')+'</div>')+
    '<div class="twbox"><h3>Zasady Tawerny</h3><ul class="twrules"><li>Tylko spolszczenia – bez linków do pirackich gier i plików ISO.</li><li>Szanujemy tłumaczy – błędy zgłaszamy rzeczowo.</li><li>Porządku pilnują ADMIN i moderatorzy. Coś nie tak? Kliknij „Zgłoś”.</li></ul></div>';
  if(!GRYTOP||!TOPSW)topLoad()}
function czasTxt(t){return t.w+" "+(t.w===1?"wpis":t.w%10>=2&&t.w%10<=4&&(t.w%100<10||t.w%100>=20)?"wpisy":"wpisów")+(t.o?" · "+odpN(t.o):"")}
function topHtml(){if(!GRYTOP.length)return '<p>Jeszcze żadna gra nie ma wpisów. Napisz pierwszy!</p>';
  return '<ol>'+GRYTOP.slice(0,5).map(function(t){var g=topG(t);if(t.tag)return '<li><a href="/tawerna/?szukaj='+encodeURIComponent("#"+t.tag)+'" data-tag="'+esc(t.tag)+'"><span class="twtagi">#</span><span><b style="display:block;overflow:hidden;text-overflow:ellipsis">#'+esc(t.tag)+'</b><small>'+czasTxt(t)+'</small></span></a></li>';return '<li><a href="'+dzUrl(t.k)+'" data-nav="g:'+esc(t.k)+'">'+(g&&g.img?'<img src="'+esc(g.img)+'" alt="" loading="lazy">':g&&g.ik?'<span class="twtagi">'+esc(g.ik)+'</span>':'')+'<span><b style="display:block;overflow:hidden;text-overflow:ellipsis">'+esc(g.n)+'</b><small>'+czasTxt(t)+'</small></span></a></li>'}).join("")+'</ol>'}
// „Na czasie”: gry z największym ruchem w ostatnich 7 dniach (gdy cicho – od początku)
function topLoad(){if(!sb)return Promise.resolve();var od=new Date(Date.now()-7*864e5).toISOString();
  function q(all){var x=sb.from("tawerna_wpisy").select("gra,odpowiedzi,ostatnia_akt,tytul,tresc").order("ostatnia_akt",{ascending:false}).limit(1000);return all?x:x.gte("ostatnia_akt",od)}
  // (28.12) błąd bez zapamiętanej listy: komunikat zamiast „Wczytywanie…” bez końca
  function zle(){if(GRYTOP)return;var t=$("twtop"),l=$("twlist");if(t)t.innerHTML='<h3>Na czasie</h3><p>Nie udało się wczytać. Odśwież stronę za chwilę.</p>';if(l&&S.view==="feed"&&S.tryb==="czas")l.innerHTML='<div class="twempty"><b>Nie udało się wczytać listy</b>Odśwież stronę za chwilę.</div>'}
  return Promise.all([gryLoad(),q(false)]).then(function(a){var r=a[1];if(r.error)return zle();return(r.data&&r.data.length?Promise.resolve(r):q(true)).then(function(r){if(r.error)return zle();var c={};
    var TG={};Object.keys(GRY||{}).forEach(function(k){var h=hashtag(GRY[k].n).slice(1).toLowerCase();if(h&&!TG[h])TG[h]=k});
    (r.data||[]).forEach(function(x){var kk={};if(x.gra)kk[x.gra]=1;   // (2.12) także artykuły z Aktualności
      // #tagi we wpisie: tag gry liczy się do tej gry, inne #tagi osobno (każdy tag raz na wpis)
      String((x.tytul||"")+" "+(x.tresc||"")).replace(/(^|[\s(])#([\p{L}\p{N}_]{2,40})/gu,function(m,p,tag){if(/^\d+$/.test(tag))return m;var l=tag.toLowerCase();kk[TG[l]||("#"+l)]=TG[l]?1:tag;return m});
      Object.keys(kk).forEach(function(k){var t=c[k]||(c[k]={k:k,w:0,o:0,d:x.ostatnia_akt});if(k.charAt(0)==="#"&&!t.tag)t.tag=kk[k];t.w++;t.o+=+x.odpowiedzi||0})});
    var nowe=Object.keys(c).map(function(k){return c[k]}).sort(function(a,b){return(b.w*3+b.o)-(a.w*3+a.o)});TOPSW=true;
    nowe.slice(0,30).forEach(function(t){if(!t.tag){var g=gra(t.k);t.n=g?g.n:graNazwa(t.k);t.img=g&&g.img||"";if(g){if(g.ik)t.ik=g.ik;if(g.pl)t.pl=g.pl;if(g.au)t.au=g.au}}});
    var zm=!GRYTOP||JSON.stringify(nowe.slice(0,30))!==JSON.stringify((GRYTOP||[]).slice(0,30));var h0=GRYTOP?topHtml():"";GRYTOP=nowe;try{localStorage.setItem("tw.top",JSON.stringify(nowe.slice(0,30)))}catch(e){}
    var t=$("twtop");if(t&&zm&&topHtml()!==h0)t.innerHTML='<h3>Na czasie</h3>'+topHtml();if(!zm)return;if(S.view==="feed"&&S.tryb==="czas")drawCzas()})}).catch(zle)}
// (22.12, właściciel) ta sama tabela co w „Projektach” (.pjtab): miejsce, temat, liczba wpisów i odpowiedzi, ostatnia aktywność
function drawCzas(){var l=$("twlist");if(!l)return;if(!GRYTOP){topLoad();return}l.style.minHeight="";
  l.innerHTML=GRYTOP.length?'<div class="pjtab cztab"><div class="pjth" aria-hidden="true"><span>Nr</span><span>Temat</span><span>Wpisy</span><span title="Odpowiedzi">💬</span><span>Ostatnio</span></div>'+GRYTOP.slice(0,30).map(function(t,i){
    var g=t.tag?{n:"#"+t.tag}:topG(t),nw=/^news:/.test(t.k),dz=jestDz(t.k),kd=t.d?ago(t.d):"",pl=nw||dz?"":pjPlk(g.pl);
    return '<a class="pjrw" '+(t.tag?'href="/tawerna/?szukaj='+encodeURIComponent("#"+t.tag)+'" data-tag="'+esc(t.tag)+'"':'href="'+dzUrl(t.k)+'" data-nav="g:'+esc(t.k)+'"')+'><span class="cznr">'+(i+1)+'</span><span class="pjrg">'+
      (g.img?'<img class="pjkf" src="'+esc(imgAbs(g.img))+'" alt="" loading="lazy">':t.tag||dz||nw?'<span class="pjkf czik" aria-hidden="true">'+(t.tag?"#":nw?"📰":esc(g.ik||"💬"))+'</span>':pjKafel(g.n,""))+
      '<span class="pjrt"><b>'+esc(g.n)+'</b><span class="pjra">'+(t.tag?'<span>Tag</span>':nw?'<span>Artykuł</span>':dz?'<span>Dział</span>':(pl?'<span class="pjpf">'+esc(pl)+'</span>':'')+(g.au?'<span class="pjau">'+esc(g.au)+'</span>':''))+
      '<span class="pjtel">'+czasTxt({w:t.w})+' · 💬 '+t.o+(kd?' · '+kd:'')+'</span></span></span></span>'+
      '<span class="pjrn" title="Wpisy">'+t.w+'</span><span class="pjrn'+(t.o?"":" z")+'" title="Odpowiedzi">'+t.o+'</span><span class="pjrd">'+kd+'</span></a>'}).join("")+'</div>':'<div class="twempty"><b>Na razie cisza</b>Gdy pojawią się wpisy, zobaczysz tu gry, o których najwięcej się mówi.</div>'}

// ---------- powiadomienia w Tawernie ----------
function renderPow(){var c=$("twc"),u=me();if(!c)return;
  c.innerHTML='<div class="twgame twgh"><span class="twini">'+li("pow")+'</span><div class="twgt"><h2>Powiadomienia</h2><span class="d">Odpowiedzi, 👍 i @wzmianki w Tawernie oraz pod Twoimi komentarzami</span></div></div><div id="twlist" class="twc"><div class="twsk"></div><div class="twsk"></div></div>';
  if(!u&&czekaSesja())return;   // sesja się sprawdza – zostaje szkielet, onAuth dorysuje
  if(!u){$("twlist").innerHTML='<div class="twempty"><b>Zaloguj się</b>Powiadomienia widzi tylko właściciel konta.</div>';return}
  var sn=powSeen();
  Promise.all([twPowLoad(),sb.rpc("moje_powiadomienia",{p_ile:60}).then(function(r){return r.data||[]},function(){return []}),gryLoad()]).then(function(a){if(S.tryb!=="pow")return;var tw=a[0],km=a[1],items=[];
    // ❤️: kilka serduszek pod tym samym wpisem / odpowiedzią = jedno powiadomienie „Ola.gra i 2 inne osoby dają ❤️ …”
    var sg={};tw.forEach(function(x){if(!x.serce)return;var k=x.obiekt+x.obiekt_id,t=new Date(x.created_at).getTime(),g=sg[k];if(g){g.n++;if(t>g.t){g.t=t;g.x=x}return}sg[k]={t:t,n:1,x:x}});
    Object.keys(sg).forEach(function(k){var g=sg[k],x=g.x,w={id:x.wpis_id,tytul:x.tytul||"wpis"},kto='<b>'+esc(x.author||"Gracz")+'</b>'+badge(x)+(g.n>1?' i <b>'+(g.n-1)+' '+(g.n-1===1?"inna osoba":(g.n-1)%10>=2&&(g.n-1)%10<=4&&((g.n-1)%100<10||(g.n-1)%100>=20)?"inne osoby":"innych osób")+'</b> dają':' daje');
      items.push({t:g.t,h:'<a class="twpw'+(sn&&g.t>sn?" nw":"")+'" href="'+wUrl(w)+(x.obiekt==="o"?'#odp-'+x.obiekt_id:'')+'">'+av(x.avatar_url,x.author)+'<span class="twpx"><span>'+kto+' 👍 '+(x.obiekt==="o"?'Twojej odpowiedzi w':'Twojemu wpisowi')+' <b>„'+esc(String(w.tytul).slice(0,80))+'”</b></span>'+(x.obiekt==="o"&&x.tresc?'<span class="twpq">„'+esc(String(x.tresc).replace(/\s+/g," ").slice(0,140))+'”</span>':'')+'<span class="d">👍 Tawerna · '+ago(new Date(g.t).toISOString())+'</span></span></a>'})});
    tw.forEach(function(x){if(!x.wzm)return;var t=new Date(x.created_at).getTime(),w={id:x.wpis_id,tytul:x.tytul||"wpis"};
      items.push({t:t,h:'<a class="twpw'+(sn&&t>sn?" nw":"")+'" href="'+wUrl(w)+(x.odp_id?'#odp-'+x.odp_id:'')+'">'+av(x.avatar_url,x.author)+'<span class="twpx"><span><b>'+esc(x.author||"Gracz")+'</b>'+badge(x)+' wspomina o Tobie '+(x.odp_id?'w odpowiedzi we wpisie':'we wpisie')+' <b>„'+esc(String(w.tytul).slice(0,80))+'”</b></span>'+(x.tresc?'<span class="twpq">„'+esc(String(x.tresc).replace(/\s+/g," ").slice(0,140))+'”</span>':'')+'<span class="d">@ Tawerna · '+ago(x.created_at)+'</span></span></a>'})});
    tw.forEach(function(x){if(x.serce||x.wzm)return;var t=new Date(x.created_at).getTime();items.push({t:t,h:'<a class="twpw'+(sn&&t>sn?" nw":"")+'" href="'+wUrl(x.wpis)+'#odp-'+x.id+'">'+av(x.avatar_url,x.author)+'<span class="twpx"><span><b>'+esc(x.author||"Gracz")+'</b>'+badge(x)+' '+(x.naOdp?"odpowiada na Twoją odpowiedź w":"odpowiada na Twój wpis")+' <b>„'+esc(String(x.wpis.tytul).slice(0,80))+'”</b></span><span class="twpq">„'+esc(String(x.tresc).replace(/\s+/g," ").slice(0,140))+'”</span><span class="d">🍺 Tawerna · '+ago(x.created_at)+'</span></span></a>'})});
    var grp={};km.forEach(function(x){if(/^[wo]\d/.test(String(x.kom_id||"")))return;
      if(x.typ==="okazja"){var tk=new Date(x.created_at).getTime(),lk=String(x.kom_id||"/");if(!/^\/[^\/]/.test(lk))lk="/";   // (14.12) ulubiona gra w promocji (Super okazje)
        items.push({t:tk,h:'<a class="twpw'+(sn&&tk>sn?" nw":"")+'" href="'+esc(lk)+'">'+av(x.avatar||null,x.moj)+'<span class="twpx"><span>🏷️ <b>'+esc(x.moj)+'</b> jest w promocji: '+esc(x.tresc||"")+'</span><span class="d">♥ Ulubione · '+ago(x.created_at)+'</span></span></a>'});return}
      if(x.typ==="kara"){var tr0=new Date(x.created_at).getTime();   // (30.12) upomnienie, strike, koniec kary, odpowiedź na odwołanie
        items.push({t:tr0,h:'<a class="twpw'+(sn&&tr0>sn?" nw":"")+'" href="/#/stan-konta">'+av(null,"!")+'<span class="twpx"><span><b>'+esc(x.moj)+'</b></span>'+(x.tresc?'<span class="twpq">'+esc(x.tresc)+'</span>':'')+'<span class="d">Stan konta · '+ago(x.created_at)+'</span></span></a>'});return}
      if(x.typ==="skan"){var ts=new Date(x.created_at).getTime(),ls=String(x.kom_id||"/");if(!/^\/[^\/]/.test(ls))ls="/";   // (15.12) DEV: plik grupy z czerwonym wynikiem
        items.push({t:ts,h:'<a class="twpw'+(sn&&ts>sn?" nw":"")+'" href="'+esc(ls)+'">'+av(x.avatar||null,x.moj)+'<span class="twpx"><span>⛔ <b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"pobieranie wstrzymane")+'</span><span class="d">🛡️ Panel twórcy · '+ago(x.created_at)+'</span></span></a>'});return}
      if(x.typ==="zgl"){var tg=new Date(x.created_at).getTime(),lg=String(x.kom_id||"/");if(!/^\/[^\/]/.test(lg))lg="/";   // (11.12) przyjęte zgłoszenie (+10 pkt)
        items.push({t:tg,h:'<a class="twpw'+(sn&&tg>sn?" nw":"")+'" href="'+esc(lg)+'">'+av(x.avatar||null,x.moj)+'<span class="twpx"><span>✅ <b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"zgłoszenie przyjęte")+'</span><span class="d">📮 Zgłoszenia · '+ago(x.created_at)+'</span></span></a>'});return}
      if(x.typ==="premiera"||x.typ==="mamy"||x.typ==="wersja"){var tu=new Date(x.created_at).getTime(),lu=String(x.kom_id||"/");if(!/^\/[^\/]/.test(lu))lu="/";   // (6.12) ulubione (powiad_sys)
        items.push({t:tu,h:'<a class="twpw'+(sn&&tu>sn?" nw":"")+'" href="'+esc(lu)+'">'+av(x.avatar||null,x.moj)+'<span class="twpx"><span>'+(x.typ==="premiera"?'📅 Dziś premiera: <b>'+esc(x.moj)+'</b>':x.typ==="mamy"?'🎉 <b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"mamy spolszczenie")+'!':'<b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"nowa wersja spolszczenia"))+'</span>'+(x.typ==="premiera"&&x.tresc?'<span class="twpq">'+esc(x.tresc)+'</span>':'')+'<span class="d">'+(/na któr[eą] czekasz/.test(x.tresc||"")?'🙏 Prośby':'♥ Ulubione')+' · '+ago(x.created_at)+'</span></span></a>'});return}
      if(x.typ==="zapr"||x.typ==="znaj"){var tz=new Date(x.created_at).getTime(),kid=String(x.kom_id||"").slice(1);   // (5.12) zaproszenia do znajomych
        items.push({t:tz,h:'<a class="twpw'+(sn&&tz>sn?" nw":"")+'" href="'+(x.typ==="zapr"?"/#/profil//znajomi":"/#/profil/"+encodeURIComponent(kid))+'">'+av(x.avatar||null,x.kto)+'<span class="twpx"><span><b>'+esc(x.kto||"Gracz")+'</b> '+(x.typ==="zapr"?"zaprasza Cię do znajomych":"przyjmuje Twoje zaproszenie do znajomych")+'</span><span class="d">👥 Znajomi · '+ago(x.created_at)+'</span></span></a>'});return}   // (2.12) zdarzenia z Tawerny (kom_id „w12” / „o5-12”) są już wyżej – bez podwójnych powiadomień
    var t=new Date(x.created_at).getTime(),k=String(x.gra||""),href=/^news:/.test(k)?"/aktualnosci/"+k.slice(5)+"/#komentarz-"+x.kom_id:k?"/gra/"+encodeURIComponent(k)+"/#komentarz-"+x.kom_id:"#",gn=/^news:/.test(k)?"Aktualności":graNazwa(k);
      if(x.typ==="like"){var o=grp[x.kom_id];if(o){o.n++;if(t>o.t)o.t=t;return}o=grp[x.kom_id]={n:1,t:t,x:x,href:href,gn:gn};items.push(o);return}
      items.push({t:t,h:'<a class="twpw'+(sn&&t>sn?" nw":"")+'" href="'+href.replace("#komentarz-","#komentarze-c")+'"><span class="twpi">💬</span><span class="twpx"><span><b>'+esc(x.kto||"Gracz")+'</b> odpowiada na Twój komentarz</span><span class="twpq">„'+esc(String(x.tresc||"").replace(/\s+/g," ").slice(0,140))+'”</span><span class="d">'+esc(gn)+' · '+ago(x.created_at)+'</span></span></a>'})});
    items.forEach(function(o){if(!o.h)o.h='<a class="twpw'+(sn&&o.t>sn?" nw":"")+'" href="'+o.href+'"><span class="twpi">👍</span><span class="twpx"><span>Twój komentarz '+(o.n>1?"dostał <b>"+o.n+" × 👍</b>":"dostał 👍")+'</span><span class="twpq">„'+esc(String(o.x.moj||"").replace(/\s+/g," ").slice(0,100))+'”</span><span class="d">'+esc(o.gn)+' · '+ago(new Date(o.t).toISOString())+'</span></span></a>'});
    items.sort(function(a,b){return b.t-a.t});
    $("twlist").innerHTML=items.length?'<div class="twbox twpwl">'+items.slice(0,80).map(function(o){return o.h}).join("")+'</div>':'<div class="twempty"><b>Na razie cisza</b>Tu zobaczysz odpowiedzi na swoje wpisy i 👍 pod komentarzami.</div>';
    // przeczytane: Tawerna (pamięć przeglądarki) + powiadomienia strony (jak po wejściu w profil)
    try{localStorage.setItem("tw.pw."+u.id,String(Date.now()))}catch(e){}ME.twn=0;ME.twSeen=Date.now();
    sb.rpc("tawerna_przeczytane").then(function(){},function(){});
    sb.rpc("powiad_przeczytane").then(function(){ME.pn=0;renderLeft();renderBottom()},function(){});renderLeft();renderBottom()})}

// ---------- Moderacja (tylko ADMIN i moderatorzy) ----------
// „Zgłoś” przy wpisie/odpowiedzi zapisuje tawerna_zgloszenia; sprawdzanie, kary i odwołania są na stronie głównej: /#/moderacja (moderacja.js, 30.12). Tu tylko liczba w menu.
var ZGLN=0;
// (2.12) lewy pasek od razu w ostatnim stanie: „Zgłoszenia” (rola), obserwowane gry, liczniki – bez skakania przy odświeżaniu.
// Pamięć „tw.me” z numerem konta (prywatna) – znika po wylogowaniu; prawdziwe dane z bazy podmieniają ją w tle.
var MEC=null;try{MEC=JSON.parse(localStorage.getItem("tw.me")||"null");if(MEC&&!Object.keys(localStorage).some(function(k){return /^sb-.*-auth-token$/.test(k)})){MEC=null;localStorage.removeItem("tw.me")}}catch(e){MEC=null}
if(MEC){ME.obs=MEC.obs||[];ME.pn=MEC.pn||0;(MEC.zap||[]).forEach(function(x){ME.zap[x]=1});ME.twn=MEC.twn||0;ZGLN=MEC.zgl||0}
function meZapisz(){var u=me();if(!u||!G.ready||ME.u!==u.id)return;try{var t=JSON.stringify({u:u.id,mod:isMod(),adm:isAdmin(),dev:role()==="dev",obs:ME.obs||[],zap:Object.keys(ME.zap||{}),pn:ME.pn||0,twn:ME.twn||0,zgl:ZGLN||0});if(localStorage.getItem("tw.me")!==t)localStorage.setItem("tw.me",t);MEC=JSON.parse(t)}catch(e){}}
function zglLicz(){if(!sb||!isMod())return Promise.resolve();return sb.rpc("mod_liczby").then(function(r){if(r.error||!r.data)return;var n=(+r.data.skargi||0)+(+r.data.odwolania||0);if(n!==ZGLN){ZGLN=n;renderLeft()}},function(){})}

// pasek postępu poziomu dookoła zdjęcia (29.11) – progi jak na stronie: 2=30, 3=80, 4=150, 5=250, dalej co 50
function lvProg(n){return n<=1?0:n===2?30:n===3?80:n===4?150:250+(n-5)*50}
function lvRing(id,pkt,html){pkt=+pkt;if(!isFinite(pkt)||pkt<0)return html;
  var n=LV[id]||LVZ[id]||1;if(!LV[id]&&!LVZ[id])while(pkt>=lvProg(n+1))n++;
  var a=lvProg(n),b=lvProg(n+1),p=Math.max(0,Math.min(1,(pkt-a)/(b-a))),zost=Math.max(0,b-pkt);
  return '<div class="twring" style="--p:'+(p*100).toFixed(1)+'" title="Poziom '+n+' – '+pkt+' / '+b+' pkt ('+zost+' do poziomu '+(n+1)+')" aria-label="Postęp poziomu: '+Math.round(p*100)+'%">'+html+'</div>'}

// ---------- szukaj w Tawernie (29.11) – jak na X: pole nad prawą kolumną (na telefonie nad wpisami) ----------
function szCzysc(q){return String(q||"").replace(/[,()*%\\"'`<>{}\[\]]/g," ").replace(/\s+/g," ").trim().slice(0,60)}
function szBox(id){return '<form class="twsz'+(id==="twszm"?" twszm":"")+'" role="search" data-sz="'+id+'" onsubmit="return false"><span class="twszi">'+li("szukaj")+'</span>'+
  '<input id="'+id+'" type="search" enterkeyhint="search" autocomplete="off" maxlength="60" placeholder="Szukaj w Tawernie" aria-label="Szukaj w Tawernie" value="'+esc(S.tryb==="szukaj"?S.q||"":"")+'">'+
  '<button type="button" class="twszx" data-act="szx" aria-label="Wyczyść"'+(S.tryb==="szukaj"&&S.q?'':' hidden')+'>×</button></form>'}
function szGry(){var q=S.q.toLowerCase(),qs=slug(S.q).replace(/-/g," ");if(!GRY||q.length<2)return [];
  if(q.charAt(0)==="#"){var th=q.slice(1);if(th.length<2)return [];return Object.keys(GRY).map(function(k){return GRY[k]}).filter(function(g){return hashtag(g.n).slice(1).toLowerCase().indexOf(th)===0}).sort(function(a,b){return a.n.length-b.n.length}).slice(0,30)}
  return Object.keys(GRY).map(function(k){return GRY[k]}).filter(function(g){return g.n.toLowerCase().indexOf(q)>=0||(qs&&g.q.indexOf(qs)>=0)}).sort(function(a,b){return a.n.length-b.n.length}).slice(0,30)}
function szHead(){var g=szGry().slice(0,4);
  return '<span class="twini">'+li("szukaj")+'</span><div class="twgt"><h2>'+(S.q?'Wyniki dla „'+esc(S.q)+'”':'Szukaj w Tawernie')+'</h2><span class="d">Szukam w tytułach i treści wpisów, nazwach gier i autorach</span>'+
    (g.length?'<div class="twszg">'+g.map(function(x){return '<a href="'+dzUrl(x.k)+'" data-nav="g:'+esc(x.k)+'">'+(x.img?'<img src="'+esc(x.img)+'" alt="" loading="lazy">':'')+'<span>'+esc(x.n)+'</span></a>'}).join("")+'</div>':'')+'</div>'}
function szZapytanie(T){if(S.q.length<2)return Promise.resolve({data:[]});var w="*"+S.q+"*",
    f=["tytul.ilike."+w,"tresc.ilike."+w,"author.ilike."+w],gk=szGry().map(function(g){return '"'+g.k.replace(/"/g,"")+'"'});
  if(gk.length)f.push("gra.in.("+gk.join(",")+")");
  return T.or(f.join(",")).order("created_at",{ascending:false}).range(S.od,S.od+ILE-1)}
var szT=null;
function szIdz(v,teraz){clearTimeout(szT);v=szCzysc(v);
  ["twsz","twszm"].forEach(function(id){var i=$(id);if(i&&document.activeElement!==i)i.value=v;var x=i&&i.parentNode.querySelector(".twszx");if(x)x.hidden=!v});
  szT=setTimeout(function(){if(v===(S.tryb==="szukaj"?S.q:null)&&S.view==="feed")return;
    if(!v){if(S.tryb==="szukaj")navTo("");return}
    var juz=S.view==="feed"&&S.tryb==="szukaj",fokus=document.activeElement&&document.activeElement.id;
    S.q=v;S.pjd="";S.pjnowy=false;S.tryb="szukaj";S.rodzaj="";S.gra="";S.view="feed";S.comp=false;
    if(juz){history.replaceState({tw:1},"",feedUrl());var h=$("twszh");
      if(h){gryLoad().then(function(){var h=$("twszh");if(h)h.innerHTML=szHead()});S.tok=(S.tok||0)+1;S.rows=[];S.od=0;S.koniec=false;S.busy=false;var l=$("twlist");if(l)l.innerHTML='<div class="twsk"></div><div class="twsk"></div>';gryLoad().then(function(){loadMore(true)});return}}
    else history.pushState({tw:1},"",feedUrl());
    gryLoad().then(function(){route(false);renderLeft();if(fokus==="twszm"){var i=$("twszm");if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}})},teraz?0:350)}
document.addEventListener("input",function(e){var t=e.target;if(t&&(t.id==="twsz"||t.id==="twszm"))szIdz(t.value)});
document.addEventListener("keydown",function(e){var t=e.target;if(!t||(t.id!=="twsz"&&t.id!=="twszm"))return;
  if(e.key==="Enter"){e.preventDefault();szIdz(t.value,true)}else if(e.key==="Escape"){t.value="";szIdz("",true);t.blur()}});
document.addEventListener("click",function(e){var x=e.target.closest&&e.target.closest("[data-act=szx]");if(!x)return;e.preventDefault();var i=x.parentNode.querySelector("input");if(i){i.value="";i.focus()}szIdz("",true)});

// ---------- emoji przy pisaniu (29.11) – przycisk 😊 jak na X: okienko z emoji, wstawia w miejscu kursora ----------
var EMO=[["Buźki","😀 😁 😂 🤣 😅 😊 🙂 😉 😍 🥰 😎 🤩 🥳 😜 🤪 🤔 🤨 😏 😒 🙄 😬 😮 😱 😳 🥺 😢 😭 😤 😡 🤬 🤯 😴 🤢 🥶 🥵 🤡 💀 👻 🤖 👽"],
  ["Gesty","👍 👎 👏 🙌 🙏 👋 🤝 ✌️ 🤞 👌 🤙 💪 👀 🫡 🤷 🤦 ✍️ 👉"],
  ["Gry","🎮 🕹️ 👾 🏆 🥇 🎯 🎲 🧩 ⚔️ 🛡️ 🏹 🗡️ 💣 🧙 🧟 🐉 🏰 🗺️ 🚀 🏎️ ⚽ 💰 💎 🍄"],
  ["Inne","❤️ 🧡 💔 🔥 💯 ✨ ⭐ 🎉 ✅ ❌ ⚠️ ❓ ❗ 💡 🐛 🔧 ⚙️ 💾 📦 📸 🎬 💬 📝 ⏳ 🇵🇱 🍺 🍕 ☕"]];
var EMOT=null;  // pole, do którego wstawiamy (ostatnio używane pole pisania)
document.addEventListener("focusin",function(e){var t=e.target;if(t&&t.closest&&t.closest("#tw")&&(t.tagName==="TEXTAREA"||t.id==="twt"))EMOT=t});
function emoRecent(){try{return JSON.parse(localStorage.getItem("tw.emo")||"[]").slice(0,16)}catch(e){return []}}
function emoClose(){var p=document.querySelector(".twemop");if(p)p.remove();document.querySelectorAll(".twemo.on").forEach(function(b){b.classList.remove("on");b.setAttribute("aria-expanded","false")})}
function emoOpen(btn){if(document.querySelector(".twemop")){var was=document.querySelector(".twemo.on")===btn;emoClose();if(was)return}
  var box=btn.closest("#twbox,.twrf,[id^=rf-],[data-tx],.twczf,.pjfm");if(box&&box.id==="twbox")compOpen();
  var t=EMOT&&box&&box.contains(EMOT)?EMOT:box&&(box.querySelector("textarea")||box.querySelector("input"));if(!t)return;EMOT=t;
  var rec=emoRecent(),sec=(rec.length?[["Ostatnio używane",rec.join(" ")]]:[]).concat(EMO);
  var p=document.createElement("div");p.className="twemop";p.setAttribute("role","dialog");p.setAttribute("aria-label","Emoji");
  p.innerHTML=sec.map(function(x){return '<div class="twemoh">'+x[0]+'</div><div class="twemog">'+x[1].split(" ").map(function(e){return '<button type="button" data-emo="'+e+'" aria-label="'+e+'">'+e+'</button>'}).join("")+'</div>'}).join("");
  p.style.width=Math.min(332,document.documentElement.clientWidth-16)+"px";document.body.appendChild(p);btn.classList.add("on");btn.setAttribute("aria-expanded","true");
  var r=btn.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight,x=Math.max(8,Math.min(r.left-8,document.documentElement.clientWidth-w-8)),y=r.bottom+6;
  if(y+h>window.innerHeight-8&&r.top-h-6>8)y=r.top-h-6;
  // (6.12) czat w okienku: emoji OBOK okienka (z lewej, dół równo z polem wiadomości) – jak na X, nie zasłania rozmowy;
  // gdy z lewej brak miejsca (telefon) – nad polem wiadomości, tak jak dotąd
  var czp=btn.closest("#twczp");if(czp){var pr=czp.getBoundingClientRect(),fr=(btn.closest(".twczf")||btn).getBoundingClientRect();
    if(pr.left-w-10>=8){x=pr.left-w-10;y=Math.max(8,Math.min(fr.bottom-h,window.innerHeight-h-8))}}
  p.style.left=(x+window.pageXOffset)+"px";p.style.top=(y+window.pageYOffset)+"px";
  p.addEventListener("mousedown",function(e){e.preventDefault()});
  p.addEventListener("click",function(e){var b=e.target.closest("[data-emo]");if(!b)return;emoWstaw(b.getAttribute("data-emo"))})}
function emoWstaw(em){var t=EMOT;if(!t||!t.isConnected){emoClose();return}var a=t.selectionStart,b=t.selectionEnd,v=t.value;
  if(a==null){a=b=v.length}if(t.maxLength>0&&v.length-(b-a)+em.length>t.maxLength)return;
  t.value=v.slice(0,a)+em+v.slice(b);t.focus();t.setSelectionRange(a+em.length,a+em.length);t.dispatchEvent(new Event("input",{bubbles:true}));
  try{var r=emoRecent().filter(function(x){return x!==em});r.unshift(em);localStorage.setItem("tw.emo",JSON.stringify(r.slice(0,16)))}catch(e){}}
document.addEventListener("mousedown",function(e){var b=e.target.closest&&e.target.closest(".twemo");if(b)e.preventDefault();else if(!(e.target.closest&&e.target.closest(".twemop")))emoClose()},true);
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-act=emoji]");if(!b)return;e.preventDefault();e.stopPropagation();emoOpen(b)},true);
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&document.querySelector(".twemop")){emoClose();if(EMOT)EMOT.focus()}});
window.addEventListener("resize",emoClose);
// ---------- profil w Tawernie ----------
var PROF={id:null,d:null};
// (2.12) zdjęcie na profilu od razu z pamięci przeglądarki (własne: „av.c” ze strony; cudze: „tw.pav”, 50 ostatnich),
// żeby po odświeżeniu nie mignęła litera, zanim baza odpowie
function pavGet(id){var u=me();if(u&&u.id===id&&G.avatar)return G.avatar()||"";try{var m=JSON.parse(localStorage.getItem("tw.pav")||"{}");return typeof m[id]==="string"?m[id]:""}catch(e){return ""}}
function pavSet(id,a){try{var m=JSON.parse(localStorage.getItem("tw.pav")||"{}");delete m[id];m[id]=a||"";var k=Object.keys(m);while(k.length>50)delete m[k.shift()];localStorage.setItem("tw.pav",JSON.stringify(m))}catch(e){}}
function renderProfil(){var c=$("twc"),u=me();if(!c)return;
  if(S.tryb==="profil"){if(!u&&czekaSesja()){c.innerHTML='<div class="twsk"></div><div class="twsk"></div>';return}if(!u){c.innerHTML='<div class="twempty"><b>Zaloguj się</b>żeby zobaczyć swój profil.</div>';return}S.prof=u.id}
  var id=S.prof,wl=!!(u&&u.id===id);
  if(PROF.id!==id){PROF={id:id,d:null,av:undefined,avc:pavGet(id),n:null};var pc=pm("tw.pf",id);if(pc&&pc.d){PROF.d=pc.d;PROF.n=pc.n||null;PROF.nick=pc.nick}}   // (2.12) profil od razu z pamięci
  function head(){var d=PROF.d||{},nick=d.nick||PROF.nick||"Gracz",n=PROF.n||{};
    return '<div class="twbox twph">'+lvRing(id,d.punkty,av((PROF.av!==undefined?PROF.av:PROF.avc)||null,nick))+'<div class="twgt"><h2>'+esc(nick)+lv(id)+badge(d)+'</h2><span class="d">'+(d.dolaczyl?"Na stronie od "+esc(new Date(d.dolaczyl).toLocaleDateString("pl-PL",{day:"numeric",month:"long",year:"numeric"})):"&nbsp;")+'</span>'+
      '<div class="twst"><span><b>'+(n.w==null?"…":n.w)+'</b> '+pl(n.w,"wpis","wpisy","wpisów")+'</span><span><b>'+(n.o==null?"…":n.o)+'</b> '+pl(n.o,"odpowiedź","odpowiedzi","odpowiedzi")+'</span><span><b>'+(n.r==null?"…":n.r)+'</b> '+pl(n.r,"rozwiązanie","rozwiązania","rozwiązań")+'</span>'+(d.punkty!=null?'<span><b>'+esc(d.punkty)+'</b> pkt</span>':'')+'</div></div>'+
      '<div class="twgb"><a class="twsmall" href="/#/profil/'+esc(id)+'">Pełny profil</a>'+(wl?'':'<a class="twsmall" href="/#/profil/'+esc(id)+'/wiadomosci" data-act="czat" data-z="'+esc(id)+'">✉️ Napisz</a>')+'</div></div>'}
  var tabs=[["w","Wpisy"],["o","Odpowiedzi"]];if(wl)tabs.push(["z","Zapisane"]);
  var ph0=head();c.innerHTML='<div id="twph">'+ph0+'</div><div class="twtabs" role="tablist">'+tabs.map(function(t){return '<button type="button" role="tab" class="twtab'+(S.ptab===t[0]?" on":"")+'" data-ptab="'+t[0]+'">'+t[1]+'</button>'}).join("")+'</div><div id="twlist" class="twc"><div class="twsk"></div><div class="twsk"></div></div>';
  document.title=(PROF.d&&PROF.d.nick||"Profil")+" – Tawerna – GryPoPolsku.pl";
  var phEl=$("twph");if(phEl){phEl._h=ph0;phEl._n=phEl.firstElementChild}
  if(!sb)return;
  if(!PROF.sw){PROF.sw=1;Promise.all([sb.rpc("profil",{p_klucz:id}).then(function(r){return r.data||null},function(){return null}),sb.from("awatary").select("url").eq("user_id",id).maybeSingle().then(function(r){return r.data},function(){return null}),
      sb.from("tawerna_wpisy").select("id",{count:"exact",head:true}).eq("user_id",id),sb.from("tawerna_odp").select("id").eq("user_id",id).limit(1000),lvLoad([id])]).then(function(a){if(PROF.id!==id)return;
    PROF.d=a[0]||{};var oid=(a[3].data||[]).map(function(x){return x.id});PROF.n={w:a[2].count||0,o:oid.length,r:PROF.n&&PROF.n.r!=null&&oid.length?PROF.n.r:null};
    if(a[1]&&typeof a[1].url==="string")PROF.av=a[1].url||"";
    else if(PROF.d.avatar)PROF.av=PROF.d.avatar;   // (2.12) bez własnego zdjęcia – zdjęcie z konta (Google/Discord), jak w czacie i przy odpowiedziach
    var done=function(){var h=$("twph");if(PROF.av!==undefined)pavSet(id,PROF.av);if(PROF.id!==id)return;put(h,head());pm("tw.pf",id,{u:me()&&me().id===id?1:0,d:PROF.d,n:PROF.n,nick:PROF.nick},30);document.title=(PROF.d.nick||"Profil")+" – Tawerna – GryPoPolsku.pl"};
    if(PROF.av===undefined){sb.from("tawerna_wpisy").select("avatar_url,author").eq("user_id",id).order("created_at",{ascending:false}).limit(1).then(function(r){var x=r.data&&r.data[0];if(x){PROF.av=x.avatar_url;PROF.nick=x.author}done()},function(){})}
    if(oid.length)sb.from("tawerna_wpisy").select("id",{count:"exact",head:true}).in("rozwiazanie_id",oid).then(function(r){PROF.n.r=r.count||0;done()},function(){});else PROF.n.r=0;
    done()})}
  profList()}
function profList(){var id=S.prof,l=$("twlist");if(!l)return;
  if(S.ptab==="o"){sb.from("tawerna_odp").select("id,wpis_id,tresc,serca,created_at").eq("user_id",id).order("created_at",{ascending:false}).limit(50).then(function(r){var o=r.data||[];if(!o.length){l.innerHTML='<div class="twempty"><b>Brak odpowiedzi</b>Tu pojawią się odpowiedzi w Tawernie.</div>';return}
      var ids=[];o.forEach(function(x){if(ids.indexOf(x.wpis_id)<0)ids.push(x.wpis_id)});
      sb.from("tawerna_wpisy").select("id,tytul,rozwiazanie_id").in("id",ids).then(function(t){var m={};(t.data||[]).forEach(function(x){m[x.id]=x});if(S.ptab!=="o"||S.prof!==id)return;
        l.innerHTML='<div class="twbox twpwl">'+o.map(function(x){var w=m[x.wpis_id]||{id:x.wpis_id,tytul:"wpis"},sol=w.rozwiazanie_id===x.id;return '<a class="twpw" href="'+wUrl(w)+'#odp-'+x.id+'"><span class="twpi">'+(sol?"✅":"💬")+'</span><span class="twpx"><span>'+(sol?'<b style="color:var(--ok)">Rozwiązanie</b> w':'Odpowiedź w')+' <b>„'+esc(String(w.tytul).slice(0,90))+'”</b></span><span class="twpq">„'+esc(String(x.tresc).replace(/\s+/g," ").slice(0,160))+'”</span><span class="d">👍 '+(+x.serca||0)+' · '+ago(x.created_at)+'</span></span></a>'}).join("")+'</div>'})},function(){});return}
  // wpisy (albo zapisane) – zwykła lista kart
  S.tok=(S.tok||0)+1;S.rows=[];S.od=0;S.koniec=false;S.busy=false;loadMore(true)}
// ---------- lista wpisów ----------
function renderFeed(){var c=$("twc");if(!c)return;if(OKP)document.title="Okazje – darmowe gry i promocje – GryPoPolsku.pl";else if(S.gra&&!S.tryb&&gra(S.gra))document.title=graNazwa(S.gra)+" – Tawerna – GryPoPolsku.pl";   // (2.12) tytuł karty po wczytaniu nazwy gry / artykułu
if(proD())return renderProsby();if(S.tryb==="pow")return renderPow();if(S.tryb==="profil"||S.tryb==="osoba")return renderProfil();if((graD()||S.tryb==="szukaj")&&!GRY){c.innerHTML='<div class="twsk"></div><div class="twsk"></div>';gryLoad().then(function(){if(S.view==="feed"){renderRight();renderFeed()}});return}
  if(pjD())return renderProj();   // (22.12) działy projektów – własna lista i formularz
  var zwykly=!S.tryb,l0=$("twlist"),h0=l0?l0.offsetHeight:0;   // (17.12) wysokość listy przed przerysowaniem (np. lista z HTML przy 1. wizycie)
  c.innerHTML=(OKP?'<div class="okph"><h1><svg viewBox="0 0 24 24" width="1.25em" height="1.25em" aria-hidden="true" style="vertical-align:-.22em;margin-right:6px;flex:none"><path d="M12 1.8c.9 3.4 4.3 5.6 5.6 8.9 1.4 3.6-.2 8-4 9.3-3.6 1.3-7.8-.8-8.6-4.6-.5-2.4.3-4.6 1.8-6.2.2 1.5 1 2.6 2.2 3C8.6 8.3 10 4.6 12 1.8z" fill="#f0431f" stroke="rgba(0,0,0,.3)" stroke-width=".8"/><path d="M12.4 11.2c.5 1.7 2.6 3 2.6 5.3 0 1.9-1.4 3.4-3.2 3.4s-3.1-1.3-3.1-3.1c0-1.4.8-2.4 1.6-3.1.1 1 .6 1.7 1.3 1.9-.2-1.6.2-3.2.8-4.4z" fill="#ffd23f"/></svg>Okazje</h1><p>Darmowe gry do odebrania i promocje na gry z naszego katalogu – tylko oficjalne sklepy.</p></div>'+okSzkielet():S.gra?'<a class="twback" href="/tawerna/" data-nav="">← Wszystkie wpisy</a>'+gameHead(S.gra,true)+(S.gra===OKK&&!S.tryb?okSzkielet():''):'')+(S.gra===OKK&&!S.tryb?'<div id="okwp"'+(OKU.tab!=="w"?' hidden':'')+'>':'')+
    szBox("twszm")+
    (S.tryb==="szukaj"?'<div class="twgame twgh" id="twszh">'+szHead()+'</div>':S.tryb?'<div class="twgame twgh"><span class="twini">'+li(S.tryb==="moje"?"moje":S.tryb)+'</span><div class="twgt"><h2>'+TRYBN[S.tryb]+'</h2><span class="d">'+TRYBD[S.tryb]+'</span></div></div>':'')+
    (zwykly&&S.roz&&!S.gra?'<div class="twgame twgh rozh"><span class="twini" aria-hidden="true">'+li("roz")+'</span><div class="twgt"><h2>Rozwiązane problemy</h2><span class="d">Pytania i problemy, przy których autor oznaczył odpowiedź, która pomogła. Zanim zapytasz – sprawdź tutaj.</span></div></div>':'')+
    (zwykly?'<div id="twcomp"'+(S.gra===PRK?' class="prkc"':'')+'></div><div class="twtabs" role="tablist">'+SORTS.map(function(s){return '<button type="button" role="tab" class="twtab'+(S.sort===s[0]?" on":"")+'" aria-selected="'+(S.sort===s[0])+'" data-sort="'+s[0]+'">'+s[1]+'</button>'}).join("")+'</div>':'')+
    '<div class="twchips"><button type="button" class="twchip'+(!S.rodzaj&&!S.tryb&&!S.gra&&!S.roz?" on":"")+'" data-nav="">Dla Ciebie</button>'+
      '<button type="button" class="twchip'+(S.tryb==="obs"?" on":"")+'" '+'data-nav="obs"'+'>Obserwowane</button><button type="button" class="twchip'+(S.tryb==="czas"?" on":"")+'" data-nav="czas">Na czasie</button>'+(zwykly?'<button type="button" class="twchip twchok'+(S.roz?" on":"")+'" data-nav="roz">✓ Rozwiązane</button>':'')+'<span id="twchdz" class="twchdz">'+dzChips()+'</span>'+
      (zwykly?RZL.map(function(k){return '<button type="button" class="twchip'+(S.rodzaj===k?" on":"")+'" data-nav="r:'+k+'">'+RZ[k]+'</button>'}).join(""):'')+
      '<button type="button" class="twchip'+(S.tryb==="zap"?" on":"")+'" '+'data-nav="zap"'+'>Zapisane</button>'+'</div>'+
    (zwykly&&S.gra!==PRK?'<div class="twrz-row">'+'<button type="button" class="twrb'+(!S.rodzaj?" on":"")+'" data-nav="rall">Wszystkie</button>'+RZL.map(function(k){return '<button type="button" class="twrb r-'+k+(S.rodzaj===k?" on":"")+'" data-nav="r:'+k+'" title="'+esc(RZD[k])+'">'+RZ[k]+'</button>'}).join("")+'<button type="button" class="twrb twrbok'+(S.roz?" on":"")+'" data-nav="roz" title="Tylko wpisy z oznaczoną odpowiedzią, która pomogła">✓ Rozwiązane</button></div>':'')+
    '<div id="twlist" class="twc"><div class="twsk"></div><div class="twsk"></div><div class="twsk"></div></div>'+(S.gra===OKK&&!S.tryb?'</div>':'');
  // (17.12, strażnik na VPS: Tawerna CLS 0,11) 3 szkielety są niższe niż lista z HTML – stopka wskakiwała na ekran i po chwili zjeżdżała;
  // nowa lista trzyma wysokość poprzedniej (co najmniej ekran), aż drawList narysuje wpisy
  var l1=$("twlist");if(l1&&!OKP)l1.style.minHeight=Math.max(h0,innerHeight)+"px";
  if(S.gra===OKK&&!S.tryb)okStart();   // (14.12) Super okazje – z pamięci od razu
  if(OKP)return;   // (16.12) /okazje/ bez zakładki „Wpisy” (właściciel) – listy wpisów nie wczytujemy
  if(zwykly)renderComp();S.tok=(S.tok||0)+1;S.rows=[];S.od=0;S.koniec=false;S.busy=false;
  if(S.tryb==="czas"){if(GRYTOP)drawCzas();topLoad();return}
  loadMore(true)}
function newsHead(k,feed){var g=gra(k)||{n:graNazwa(k),slug:String(k).slice(5)},d=g.data?new Date(g.data).toLocaleDateString("pl-PL",{day:"numeric",month:"long",year:"numeric"}):"";
  return '<div class="twgame twgh twnh twhg">'+(g.img?'<img src="'+esc(g.img)+'" alt="">':'<span class="twini">📰</span>')+
    '<div class="twgt"><span class="d">'+(feed?"Wpisy o artykule":"Wpis o artykule")+' · 📰 Aktualności'+(d?' · '+esc(d):'')+'</span><h2>'+esc(g.n)+'</h2>'+(g.kat?'<span class="d">'+esc(g.kat)+'</span>':'')+'</div>'+
    '<div class="twgb"><a class="twsmall" href="/aktualnosci/'+encodeURIComponent(g.slug)+'/">Czytaj artykuł</a>'+obsBtn(k)+(feed?'<button type="button" class="twpub" data-act="nowy">Napisz wpis</button>':'<a class="twsmall" href="'+dzUrl(k)+'" data-nav="g:'+esc(k)+'">Wszystkie wpisy o artykule</a>')+'</div></div>'}
function dzHead(k,feed){var d=gra(k)||{n:graNazwa(k),ik:"💬",opis:""},pj=pjZk(k);   // (10.12) nagłówek działu (jak subreddit); (2.01.2027) na liście w każdym dziale ten sam układ: nazwa, rząd przycisków, opis
  return '<div class="twgame twgh twdzh'+(feed?" twdzl":"")+'" id="twdzh"><span class="twini twdzik" aria-hidden="true">'+esc(d.ik)+'</span><div class="twgt"><span class="d">'+(feed?"Dział Tawerny":"Wpis w dziale")+'</span><h2>'+esc(d.n)+'</h2></div>'+
    '<div class="twgb">'+obsBtn(k)+(feed&&isAdmin()?'<button type="button" class="twsmall" data-act="dzedytuj" data-g="'+esc(k)+'">Edytuj dział</button>':'')+(feed?'<button type="button" class="twpub" data-act="'+(pj?'pjnowy':k===PRO?'pronowa':'nowy')+'">'+(pj?'Załóż projekt':k===PRK?'Napisz poradnik':k===PRO?'Poproś o spolszczenie':'Napisz wpis')+'</button>':'<a class="twsmall" href="'+dzUrl(k)+'" data-nav="g:'+esc(k)+'">Wszystkie wpisy w dziale</a>')+'</div>'+(feed&&d.opis?'<p class="twdzop">'+esc(d.opis)+'</p>':'')+'</div>'}
function gameHead(k,feed){if(/^news:/.test(k||""))return newsHead(k,feed);if(jestDz(k))return dzHead(k,feed);var g=gra(k);
  if(g&&GRY&&GRY[k])ghZap(k,g);else if(!g)g=GH[k]||PJG[k]||null;
  if(!g&&!GRY)return '<div class="twgame twgh twhg twhgsk"><span class="twini"></span><div class="twgt"><span class="d">'+(feed?"Wpisy o grze":"Wpis o grze")+'</span><h2>&nbsp;</h2><span class="d">&nbsp;</span></div>'+   // (17.12) gra jeszcze nieznana – szkielet zamiast adresu
    '<div class="twgb"><a class="twsmall" href="/gra/'+encodeURIComponent(k)+'/">Strona gry i spolszczenie</a>'+obsBtn(k)+(feed?'<button type="button" class="twpub" data-act="nowy">Napisz wpis</button>':'<a class="twsmall" href="'+dzUrl(k)+'" data-nav="g:'+esc(k)+'">Wszystkie wpisy o grze</a>')+'</div></div>';
  return '<div class="twgame twgh twhg">'+(g&&g.img?'<img src="'+esc(g.img)+'" alt="">':'<span class="twini">'+esc(String(graNazwa(k)).replace(/[^\p{L}\p{N} ]/gu,"").split(/\s+/).slice(0,2).map(function(x){return x.charAt(0)}).join("").toUpperCase())+'</span>')+
    '<div class="twgt"><span class="d">'+(feed?"Wpisy o grze":"Wpis o grze")+(g&&g.pl?' · '+esc(g.pl):'')+'</span><h2>'+esc(graNazwa(k))+'</h2><span class="d">'+esc(hashtag(graNazwa(k)))+'</span></div>'+
    '<div class="twgb"><a class="twsmall" href="/gra/'+encodeURIComponent(k)+'/">Strona gry i spolszczenie</a>'+obsBtn(k)+(feed?'<button type="button" class="twpub" data-act="nowy">Napisz wpis</button>':'<a class="twsmall" href="'+dzUrl(k)+'" data-nav="g:'+esc(k)+'">Wszystkie wpisy o grze</a>')+'</div></div>'}
function loadMore(first){if(S.busy||S.koniec||S.tryb==="czas"||proD())return;   // (22.12) „Na czasie” ma własną listę (drawCzas) – po F5 sprawdzona sesja nadpisywała ją zwykłymi wpisami albo „Tu jeszcze pusto”
  if(!sb){$("twlist").innerHTML='<div class="twempty"><b>Tawerna jest chwilowo niedostępna</b>Spróbuj odświeżyć stronę za chwilę.</div>';return}S.busy=true;
  var T=sb.from("tawerna_wpisy").select("*"),zid=Object.keys(ME.zap).map(Number),q;
  var sn=first&&!S.rows.length&&S.powrot&&S.snap&&S.snap.u===feedUrl()&&S.snap.kto===((me()||{}).id||"")?S.snap:null;
  if(sn){S.rows=sn.rows.filter(function(w){return !(S.usun||{})[w.id]});S.koniec=sn.k;drawList()}
  else if(first&&!S.rows.length&&S.tryb!=="szukaj"){var fc=pm("tw.f",feedUrl());if(fc&&fc.rows&&fc.rows.length&&pmMoje(fc)){var tk0=S.tok,rys=function(){if(tk0!==S.tok||S.view!=="feed")return;if(!S.rows.length){S.rows=zapWidok()&&(ME.u||MEC)?fc.rows.filter(function(x){return ME.zap[x.id]}):!S.tryb&&!graD()?fc.rows.filter(function(x){return !POZA[x.gra]}):fc.rows;S.koniec=!!fc.k;Object.assign(S.sol,fc.sol||{});(fc.s||[]).forEach(function(x){S.mojeS[x]=true})}drawList()};
    rys()}}
  if(S.tryb&&S.tryb!=="osoba"&&!me()){if(!G.ready&&maTok()){S.busy=false;return}if(S.tryb!=="szukaj"){S.busy=false;S.koniec=true;S.rows=[];drawList();return}}   // (22.12) szukanie i #tagi działają też bez konta   // (9.12) sesja jeszcze się sprawdza – zostaje pamięć/szkielet, bez „Nie masz…”
  if((S.tryb==="zap"||S.tryb==="obs"||((S.tryb==="osoba"||S.tryb==="profil")&&S.ptab==="z"))&&me()&&ME.u!==me().id&&(ME_ING||!G.ready)){S.busy=false;return}   // (9.12) lista zapisanych/obserwowanych dopiero po wczytaniu moich danych (meLoad przeładuje)   // z pamięci od razu – nazwy gier są zapisane razem z wpisami (_gn), więc nic się potem nie przerysowuje   // (2.12) od razu z pamięci
  if((S.tryb==="osoba"||S.tryb==="profil")&&S.ptab==="z")q=zid.length?T.in("id",zid).order("created_at",{ascending:false}).range(S.od,S.od+ILE-1):Promise.resolve({data:[]});
  else if(S.tryb==="osoba"||S.tryb==="profil")q=T.eq("user_id",S.prof).order("created_at",{ascending:false}).range(S.od,S.od+ILE-1);
  else if(S.tryb==="szukaj")q=szZapytanie(T);
  else if(S.tryb==="moje")q=T.eq("user_id",me().id).order("created_at",{ascending:false}).range(S.od,S.od+ILE-1);
  else if(S.tryb==="obs")q=ME.obs.length?obsLista(T):Promise.resolve({data:[]});
  else if(S.tryb==="zap")q=zid.length?T.in("id",zid).order("created_at",{ascending:false}).range(S.od,S.od+ILE-1):Promise.resolve({data:[]});
  else if(S.roz){var Q=T.not("rozwiazanie_id","is",null);if(graD())Q=Q.eq("gra",graD());if(rodzD())Q=Q.eq("rodzaj",rodzD());q=Q.order(S.sort==="top"?"glosy":"created_at",{ascending:false}).order("id",{ascending:false}).range(S.od,S.od+ILE-1)}   // (20.12) ✓ Rozwiązane – tylko wpisy z rozwiązaniem
  else q=sb.rpc("tawerna_lista",{p_sort:S.sort,p_gra:graD()||null,p_rodzaj:rodzD()||null,p_od:S.od,p_ile:ILE});
  var key=feedUrl(),tok=S.tok;
  Promise.all([q,gryLoad()]).then(function(a){var r=a[0];S.busy=false;if(key!==feedUrl()||S.view!=="feed"||tok!==S.tok)return;if(r.error)throw r.error;var rows=r.data||[];
    S.od+=rows.length;S.koniec=rows.length<ILE;if(!S.tryb&&!graD())rows=rows.filter(function(w){return !POZA[w.gra]&&!(S.sort==="bez"&&w.gra===PRO)});if(sn){var swz={};rows.forEach(function(w){swz[w.id]=1});rows=rows.concat(S.rows.filter(function(w){return !swz[w.id]}));S.koniec=sn.k;S.od=sn.od}var stare=S.rows;S.rows=(first?[]:S.rows).concat(rows);
    var sid=rows.map(function(w){return w.rozwiazanie_id}).filter(Boolean),ids=rows.map(function(w){return w.user_id});
    var p5=ktLoad(rows,stare);
    var bezG=rows.filter(function(w){return w.moj_glos===undefined}).map(function(w){return w.id});
    rows.forEach(function(w){if(w.moje_serce)S.mojeS["w"+w.id]=true});var bezS=rows.filter(function(w){return w.moje_serce===undefined}).map(function(w){return w.id});
    var p3=bezG.length&&me()?sb.from("tawerna_glosy").select("obiekt_id,glos").eq("obiekt","w").in("obiekt_id",bezG).then(function(x){var m={};(x.data||[]).forEach(function(g){m[g.obiekt_id]=g.glos});rows.forEach(function(w){if(w.moj_glos===undefined)w.moj_glos=m[w.id]||null})},function(){}):null;var p4=mojeSerca("w",bezS);
    var p2=sid.length?sb.from("tawerna_odp").select("id,user_id,author,rola,ranga,tresc").in("id",sid).then(function(x){(x.data||[]).forEach(function(o){S.sol[o.id]=o})},function(){}):null;
    return Promise.all([p2,p3,p4,p5,lvLoad(ids)]).then(function(){if(tok===S.tok)drawList(first)})}).catch(function(e){S.busy=false;var l=$("twlist");if(l&&first)l.innerHTML='<div class="twempty"><b>Nie udało się wczytać wpisów</b>'+esc(plErr(e))+'</div>';else toast("Nie udało się wczytać: "+plErr(e),true)})}
function drawList(){var l=$("twlist");if(!l)return;l.style.minHeight="";ghRows(S.rows.slice(0,ILE));
  if(S.view==="feed"&&S.tryb!=="szukaj"&&S.tryb!=="czas"&&S.rows.length){var r=S.rows.slice(0,ILE).map(function(w){if(!w.gra||!GRY)return w;var g=gra(w.gra),x={};for(var k in w)x[k]=w[k];x._gn=g?g.n:"";x._gx=!!(g&&!g.news&&!g.dz);x._gi=g&&g.img||"";x._gp=g&&g.pl||"";return x}),sol={},sr=[];r.forEach(function(w){if(w.rozwiazanie_id&&S.sol[w.rozwiazanie_id])sol[w.rozwiazanie_id]=S.sol[w.rozwiazanie_id];if(S.mojeS["w"+w.id])sr.push("w"+w.id)});
    pm("tw.f",feedUrl(),{u:me()?me().id:"",rows:r,k:S.koniec&&S.rows.length<=ILE,sol:sol,s:sr},12)}   // (2.12) pierwsza strona listy do pamięci
  if(!S.rows.length){put(l,'<div class="twempty"><b>'+(S.tryb==="osoba"||S.tryb==="profil"?(S.ptab==="z"?"Brak zapisanych wpisów":"Brak wpisów w Tawernie"):S.tryb==="szukaj"?(S.q.length<2?"Wpisz, czego szukasz":"Nic nie znaleziono dla „"+esc(S.q)+"”"):S.tryb==="moje"?"Nie masz jeszcze wpisów":S.tryb==="obs"?(ME.obs.length?"Na razie brak wpisów w obserwowanych grach i działach":"Nie obserwujesz jeszcze żadnej gry ani działu"):S.tryb==="zap"?"Nie masz zapisanych wpisów":S.gra?(jestDz(S.gra)?"W tym dziale nikt jeszcze nie pisał":"O tej grze nikt jeszcze nie pisał"):S.sort==="bez"?"Wszystkie wpisy mają odpowiedzi 🎉":"Tu jeszcze pusto")+'</b>'+(S.tryb==="osoba"||S.tryb==="profil"?(S.ptab==="z"?"Kliknij „Zapisz” pod wpisem, żeby wrócić do niego później.":me()&&me().id===S.prof?"Kliknij „Napisz wpis”, żeby zacząć.":"Ten gracz jeszcze nic tu nie napisał."):S.tryb==="obs"?"Wejdź w grę albo dział i kliknij „Obserwuj”. Możesz też użyć „+ Obserwuj grę” w menu.":S.tryb==="zap"?"Kliknij „Zapisz” pod wpisem, żeby wrócić do niego później.":S.tryb==="szukaj"?(S.q.length<2?"Wpisz co najmniej 2 litery.":"Spróbuj innego słowa albo nazwy gry."):S.sort==="bez"?"Zajrzyj później.":"Bądź pierwszy – kliknij „Napisz wpis”.")+'</div>');return}
  if(S.gra===PRK&&!S.tryb){put(l,poTab()+(S.koniec?'':'<button type="button" class="twmore" data-act="wiecej">Pokaż więcej poradników</button>'));return}
  put(l,S.rows.map(card).join("")+(S.koniec?'':'<button type="button" class="twmore" data-act="wiecej">Pokaż więcej wpisów</button>'))}
// (2.12) znaczek przy wpisie: gra (filtr Tawerny) albo 📰 wpis w Aktualnościach (rozmowy spod wpisu – gra = „news:<adres>”)
function gaChip(w){if(!w.gra)return '';if(jestDz(w.gra)){var dn=gra(w.gra);return '<a class="twga twgadz" href="'+dzUrl(w.gra)+'" data-nav="g:'+esc(w.gra)+'">'+esc((dn?dn.ik+" ":"")+graNazwa(w.gra))+'</a>'}   // (10.12) dział
  var m=/^news:(.+)$/.exec(w.gra);if(m){var tn=graNazwa(w.gra);return '<a class="twga" href="'+dzUrl(w.gra)+'" data-nav="g:'+esc(w.gra)+'" title="'+esc(tn)+'">📰 '+esc(tn.length>42?tn.slice(0,40)+"…":tn)+'</a>'}   // (2.12) do subforum artykułu
  return '<a class="twga" href="'+dzUrl(w.gra)+'" data-nav="g:'+esc(w.gra)+'">'+esc(!GRY&&w._gn?w._gn:graNazwa(w.gra))+'</a>'}
// (30.12, właściciel) przy dymku awatary 3 osób, które odpowiadały ostatnio (jak „3 odpowiedzi” na stronie gry); w._kt idzie do pamięci razem z wpisem, więc po F5 są od razu
function ktZ(odp){var os={},k=[];(odp||[]).slice().sort(function(a,b){return String(b.created_at).localeCompare(String(a.created_at))}).forEach(function(o){var i=o.user_id||o.author;if(!os[i]&&k.length<3){os[i]=1;k.push({n:o.author||"Gracz",a:o.avatar_url||""})}});return k}
function ktLoad(rows,stare){var ids=rows.filter(function(w){return +w.odpowiedzi>0}).map(function(w){return w.id});if(!ids.length)return null;
  return sb.from("tawerna_odp").select("wpis_id,user_id,author,avatar_url,created_at").in("wpis_id",ids).order("created_at",{ascending:false}).limit(1000).then(function(x){if(x.error)throw x.error;var m={};(x.data||[]).forEach(function(o){(m[o.wpis_id]=m[o.wpis_id]||[]).push(o)});rows.forEach(function(w){w._kt=ktZ(m[w.id])})})
    .then(null,function(){var m={};(stare||[]).forEach(function(w){m[w.id]=w._kt});rows.forEach(function(w){if(!w._kt&&m[w.id])w._kt=m[w.id]})})}   // błąd = zostają awatary z pamięci
// (30.12, właściciel) dział „Poradniki” jako tabela – ta sama co w „Projektach” (.pjtab)
function poTab(){return '<div class="pjtab potab"><div class="pjth" aria-hidden="true"><span>Poradnik</span><span title="Kciuki">👍</span><span title="Odpowiedzi">💬</span><span>Ostatnio</span></div>'+S.rows.map(function(w){
    var g=w.gra?gra(w.gra):null,n=!w.gra?"":g?g.n:w._gn||graNazwa(w.gra),im=g?g.img:w._gi,p=g?g.pl:w._gp,kd=ago(w.ostatnia_akt||w.created_at),se=+w.serca||0,od=+w.odpowiedzi||0;
    return '<a class="pjrw" data-w="'+w.id+'" href="'+wUrl(w)+'"><span class="pjrg">'+(im?'<img class="pjkf" src="'+esc(imgAbs(im))+'" alt="" loading="lazy">':'<span class="pjkf czik" aria-hidden="true">'+(g&&g.ik||DZ[PRK].ik)+'</span>')+
      '<span class="pjrt"><b>'+esc(w.tytul||'Poradnik'+(n?' – '+n:''))+'</b><span class="pjra">'+(p?'<span class="pjpf">'+esc(pjPlk(p))+'</span>':'')+(n?'<span class="pogr">'+esc(n)+'</span>':'')+'<span class="poau">'+esc(w.author||"Gracz")+badge(w)+'</span>'+(przyp(w)?'<span class="twpinl">'+IC.pin+' Przypięte</span>':'')+
      '<span class="pjtel">👍 '+se+' · 💬 '+od+' · '+kd+'</span></span></span></span>'+
      '<span class="pjrn'+(se?"":" z")+'" title="Kciuki">'+se+'</span><span class="pjrn'+(od?"":" z")+'" title="Odpowiedzi">'+od+'</span><span class="pjrd">'+kd+'</span></a>'}).join("")+'</div>'}
function odpBtn(w,u){var k=+w.odpowiedzi>0&&w._kt||[],t=k.length?"Ostatnio odpowiadali: "+k.map(function(x){return x.n}).join(", "):"Odpowiedzi";
  return '<a class="twab twodb" href="'+u+'#odpowiedzi" aria-label="'+esc(odpN(w.odpowiedzi)+(k.length?". "+t:""))+'" title="'+esc(t)+'">'+(k.length?'<span class="twkt" aria-hidden="true">'+k.map(function(x){return av(x.a,x.n)}).join("")+'</span>':'')+IC.odp+(+w.odpowiedzi||0)+'</a>'}
function card(w){var u=wUrl(w),s=w.rozwiazanie_id&&S.sol[w.rozwiazanie_id],y=w.yt?ytBox(w.yt):"";
  return '<article class="twp kl'+(przyp(w)?" pin":"")+'" data-href="'+u+'" data-w="'+w.id+'"><div class="twbody">'+
    '<div class="twmeta">'+(przyp(w)?'<span class="twpinl">'+IC.pin+' Przypięte</span>':'')+(w.gra===PRO?'':'<span class="twrz r-'+esc(w.rodzaj)+'">'+esc(RZ[w.rodzaj]||w.rodzaj)+'</span>')+gaChip(w)+(w.rozwiazanie_id?'<span class="twok">✓ Rozwiązane</span>':'')+'</div>'+
    '<div class="twau">'+autor(w)+'<span class="d">· '+ago(w.created_at)+'</span></div>'+
    (w.bez_tytulu?'':'<h2><a href="'+u+'">'+esc(w.tytul)+'</a></h2>')+(lkTekst(w)?'<p class="twtx twcut'+(w.bez_tytulu?' twbt':'')+'">'+tx(fmtPlain(lkTekst(w)))+'</p>':'')+galHtml(w.zdjecia)+y+lkBox(w)+
    (s?'<div class="twsol"><div class="h"><b>Rozwiązanie</b><span class="d">od</span><b>'+esc(s.author)+'</b>'+badge(s)+'</div><p class="twcut">'+tx(String(s.tresc).slice(0,400))+'</p></div>':'')+
    '<div class="twact">'+odpBtn(w,u)+(w.gra===PRO?proAkcja(w):kcBtn("w",w,w.moj_glos))+zapBtn(w.id)+shBtn(u,w.tytul)+(w.gra&&(w.rodzaj!=="projekt"||w.przypiety)&&(GRY?gra(w.gra)&&!/^(news|d):/.test(w.gra):w._gx)?'<a class="twdl" href="/gra/'+encodeURIComponent(w.gra)+'/"><span class="twlg">Pobierz spolszczenie →</span><span class="twsm">Pobierz →</span></a>':'')+'</div></div></article>'}

// ---------- pisanie wpisu ----------
// (2.12) pole wpisu od razu z pamięci („tw.cp”: nick + zdjęcie), zanim wczyta się logowanie – bez skoku „Zaloguj się” → pole i bez mrugania zdjęcia
function maTok(){try{for(var i=0;i<localStorage.length;i++)if(/^sb-.*-auth-token$/.test(localStorage.key(i)))return true}catch(e){}return false}
function cpPam(){if(G.ready||!maTok())return null;var c=store("tw.cp");return c&&c.u?c:null}
function dKey(){var u=me(),cp=u?null:cpPam();return "tw.d."+(u?u.id:cp?cp.u:"")}
// Pole wpisu jak na X: jedno pole „Co słychać…” – po kliknięciu płynnie rozwija się reszta (rodzaj, gra, szczegóły, zdjęcia);
// przycisk „Opublikuj” jest wyszarzony, dopóki nie ma tytułu. Puste pole po wyjściu z niego zwija się z powrotem.
var CI={
  kod:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg>',
  emo:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/></svg>',
  img:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  yt:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor"/></svg>',
  gra:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8h10a5 5 0 0 1 4.6 7l-.6 1.4a2.5 2.5 0 0 1-4.2.6L15 15H9l-1.8 2a2.5 2.5 0 0 1-4.2-.6L2.4 15A5 5 0 0 1 7 8z"/><path d="M7 11v3M5.5 12.5h3M16 11.5h.01M18 13.5h.01"/></svg>',
  rz:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>'};
function renderComp(){var c=$("twcomp");if(!c)return;var u=me(),cp=u?null:cpPam();
  if(!u&&!cp&&czekaSesja()){c._cp=0;c.innerHTML='<div class="twcomp twlog"><p>🍺 Sprawdzam logowanie…</p></div>';return}
  if(!u&&!cp){c._cp=0;c.innerHTML='<div class="twcomp twlog"><p>🍺 Zaloguj się, żeby napisać wpis, odpowiadać i głosować. Czytać może każdy.</p><button type="button" class="twpub" data-act="zaloguj">Zaloguj się</button></div>';return}
  var nick=u?(G.nick?G.nick():""):cp.n||"",a=u?(G.avatar?G.avatar():null):cp.a||null;
  if(u){var c0=store("tw.cp");if(!c0||c0.u!==u.id||c0.n!==nick||c0.a!==a)store("tw.cp",{u:u.id,n:nick,a:a})}
  var d=store(dKey())||{};if(S.graV!==(S.gra||"")){var bylP=S.graV===PRK;S.graV=S.gra||"";S.graSel=(d.t||d.b||d.y)&&d.g||graD();if(S.gra===PRK){S.rz="poradnik";S.rzSet=!(d.t||d.b||d.y)}else if(bylP){S.rz="dyskusja";S.rzSet=false}}if(d.rz&&RZ[d.rz]&&!S.rzSet)S.rz=d.rz;if(S.rz==="projekt")S.rz="dyskusja";
  // (22.12) gra przy wpisie: z rozpoczętego szkicu albo z listy, na której jesteśmy – wcześniej zostawała gra z poprzednio otwartej listy, a po F5 szkic gubił grę
  if(d.t||d.b||d.y||S.imgs.length)S.comp=true;   // rozpoczęty szkic – od razu rozwinięte
  var gs=S.graSel?gra(S.graSel):null,yt=S.ytOn||d.y;
  var H='<div class="twcomp twx2'+(S.comp?' on':' zw')+'" id="twbox">'+av(a,nick)+'<div class="twcf">'+
    '<input class="twtt" id="twt" maxlength="150" autocomplete="off" placeholder="'+(S.comp?"Tytuł – krótko, o co chodzi?":"Co słychać w spolszczeniach?")+'" aria-label="Tytuł wpisu" value="'+esc(d.t||"")+'">'+
    '<div class="twexp" aria-hidden="'+(!S.comp)+'"><div class="twexpi">'+
      '<span class="twhint">'+CI.rz+'Rodzaj wpisu:</span>'+
      '<div class="twrow" role="radiogroup" aria-label="Rodzaj wpisu">'+rzKeys().map(function(k){return '<button type="button" class="twrb r-'+k+(S.rz===k?" on":"")+'" role="radio" aria-checked="'+(S.rz===k)+'" data-rz="'+k+'" title="'+esc(RZD[k])+'">'+RZ[k]+'</button>'}).join("")+'</div>'+
      '<div class="twgpick" id="twgp">'+(S.graSel?'<span class="twgsel">'+(gs&&gs.dz?esc(gs.ik):"🎮")+' <span id="twgn">'+esc(graNazwa(S.graSel))+'</span><button type="button" data-act="grax" aria-label="Usuń">✕</button></span>':'<input class="twin" id="twg" type="search" autocomplete="off" placeholder="Gra albo dział (opcjonalnie) – zacznij wpisywać…" aria-label="Gra albo dział"><div class="twglist" id="twgl" hidden></div>')+'</div>'+
      '<div id="twsim"></div>'+
      '<textarea class="twtb" id="twb" maxlength="10000" rows="3" placeholder="Dodaj szczegóły: wersja gry i spolszczenia, co robisz, co się dzieje…" aria-label="Treść">'+esc(d.b||"")+'</textarea>'+
      '<div class="twimgin" id="twimgs">'+imgsHtml()+'</div>'+
      (yt?'<input class="twin" id="twy" placeholder="Link do filmu YouTube" aria-label="Link do filmu YouTube" value="'+esc(d.y||"")+'">':'')+
      '<p class="twerr" id="twe" hidden></p>'+
    '</div></div>'+
    '<div class="twtool">'+
      '<label class="twic twfile'+(S.imgs.length>=MAXW?' off':'')+'" title="Zdjęcia (do '+MAXW+')">'+CI.img+(S.imgs.length?'<b>'+S.imgs.length+'</b>':'')+'<input type="file" id="twfile" accept="image/jpeg,image/png,image/webp" multiple'+(S.imgs.length>=MAXW?' disabled':'')+' aria-label="Dodaj zdjęcia"></label>'+camBtn()+
      '<button type="button" class="twic twemo" data-act="emoji" title="Emoji" aria-label="Wstaw emoji" aria-haspopup="true">'+CI.emo+'</button>'+kodBtn()+
      '<button type="button" class="twic'+(yt?' on':'')+'" data-act="yt" title="Film YouTube" aria-label="Dodaj film YouTube">'+CI.yt+'</button>'+
      '<button type="button" class="twic'+(S.graSel?' on':'')+'" data-act="cgra" title="Gra" aria-label="Wybierz grę">'+CI.gra+'</button>'+
      '<button type="button" class="twic twrzb r-'+S.rz+'" data-act="crz" title="Rodzaj wpisu" aria-label="Rodzaj wpisu">'+CI.rz+'<span>'+RZ[S.rz]+'</span></button>'+
      '<span class="twcnt" id="twn"></span>'+
      '<span class="twbr" aria-hidden="true"></span>'+
      '<button type="button" class="twsmall twanul" data-act="anuluj">Anuluj</button>'+
      '<button type="button" class="twpub" id="twpub" data-act="publikuj"'+((d.t||"").trim().length<3?' disabled':'')+'>Opublikuj</button>'+
    '</div>'+
  '</div></div>';
  if(c._cp&&u&&c._h===H&&$("twbox")){c._cp=0;return}   // to samo co z pamięci – zostaje (zdjęcie nie mruga, wpisany tekst zostaje)
  c.innerHTML=H;c._h=H;c._cp=!u;
  var box=$("twbox"),t=$("twt"),b=$("twb"),g=$("twg"),y=$("twy");
  function save(){var o={t:t.value,b:b.value,y:y?y.value:"",rz:S.rz,g:S.graSel||""};if(!o.t&&!o.b&&!o.y)store(dKey(),null);else store(dKey(),o);$("twn").textContent=b.value.length>9000?b.value.length+" / 10000":"";$("twpub").disabled=t.value.trim().length<3}
  function grow(){b.style.height="auto";b.style.height=Math.min(b.scrollHeight+2,420)+"px"}
  t.oninput=function(){save();simSoon()};b.oninput=function(){save();grow();zdjStan(box)};if(y)y.oninput=save;var fi=$("twfile");if(fi)fi.onchange=function(){compOpen();imgsAdd(fi.files);fi.value=""};
  t.onfocus=compOpen;b.onfocus=compOpen;
  box.addEventListener("mousedown",function(e){if(!e.target.closest("input,textarea,button,label,a,.twglist")){e.preventDefault();(box.classList.contains("on")&&!t.value?t:(box.classList.contains("on")?b:t)).focus()}});
  t.onkeydown=function(e){if(e.key==="Enter"){e.preventDefault();b.focus()}};
  box.addEventListener("focusout",function(){setTimeout(function(){if(!box.isConnected||box.contains(document.activeElement)||document.querySelector(".twov,.twemop"))return;
    if(!t.value.trim()&&!b.value.trim()&&!(y&&y.value.trim())&&!S.imgs.length&&!S.graSel)compClose()},160)});
  if(g){g.oninput=gpick;g.onfocus=gpick;g.onkeydown=gkey;g.onblur=function(){setTimeout(function(){var l=$("twgl");if(l)l.hidden=true},180)}}
  if(S.graSel&&!gs)gryLoad().then(function(){var x=$("twgn");if(x&&S.graSel)x.textContent=graNazwa(S.graSel)});   // (22.12) szkic z grą po F5 – nazwa po wczytaniu katalogu
  save();zdjStan(box);if(b.value)grow();if(t.value)simSoon()}
function compOpen(){var box=$("twbox");if(!box||box.classList.contains("on"))return;S.comp=true;box.classList.add("on");box.classList.remove("zw");var tt=$("twt");if(tt)tt.placeholder="Tytuł – krótko, o co chodzi?";var x=box.querySelector(".twexp");if(x)x.setAttribute("aria-hidden","false")}
function compClose(){var box=$("twbox");if(!box)return;S.comp=false;box.classList.remove("on");box.classList.add("zw");var tt=$("twt");if(tt)tt.placeholder="Co słychać w spolszczeniach?";var x=box.querySelector(".twexp");if(x)x.setAttribute("aria-hidden","true");var e=$("twe");if(e)e.hidden=true}
function openComp(){if(pjD()||proD()){navTo("");setTimeout(openComp,60);return}if(S.view!=="feed"||S.tryb){if(S.tryb){S.tryb="";history.pushState({tw:1},"",feedUrl());route(true)}else go(feedUrl(),true);setTimeout(openComp,60);return}if(!me()){login();return}
  if(!$("twbox"))renderComp();compOpen();var c=$("twcomp");if(c)c.scrollIntoView({behavior:"smooth",block:"center"});setTimeout(function(){var t=$("twt");if(t)t.focus({preventScroll:true})},250)}
var gIdx=-1;
// wyszukiwarka gier z katalogu (pole „Gra” przy pisaniu wpisu i „+ Obserwuj grę” w menu)
function dzDoW(g){return g.id==="twog"?dzKol():DZL.filter(function(d){return !d.wirt&&d.k!==PRO})}
function gpick(e){var g=e&&e.target&&e.target.id?e.target:$("twg");if(!g)return;var l=$(g.id+"l"),attr=g.id==="twog"?"data-gko":"data-gk";if(!l)return;var q=slug(g.value).replace(/-/g," ").trim();
  // (10.12) działy: puste pole = lista działów, przy wpisywaniu – pasujące działy na górze
  function dzBtn(d){return '<button type="button" '+attr+'="'+esc(d.k)+'"><span class="twdzi" aria-hidden="true">'+esc(d.ik)+'</span><span>'+esc(d.n)+' <small style="color:var(--muted)">· dział</small></span></button>'}
  if(q.length<2){var DZP=dzDoW(g);if(DZP.length){gIdx=-1;l.innerHTML='<div class="twglh">Działy Tawerny</div>'+DZP.map(dzBtn).join("");l.hidden=false}else l.hidden=true;return}
  var wq=q.split(" "),dzt=dzDoW(g).filter(function(d){var n=slug(d.n).replace(/-/g," ");return wq.every(function(x){return n.indexOf(x)>=0})});
  gryLoad().then(function(m){var w=q.split(" "),a=[];for(var k in m){var x=m[k];if(w.every(function(p){return x.q.indexOf(p)>=0}))a.push(x);if(a.length>60)break}
    a.sort(function(A,B){return(A.q.indexOf(q)===0?0:1)-(B.q.indexOf(q)===0?0:1)||A.n.length-B.n.length});a=a.slice(0,8);gIdx=-1;
    l.innerHTML=a.length||dzt.length?dzt.map(dzBtn).join("")+a.map(function(x){return '<button type="button" '+attr+'="'+esc(x.k)+'">'+(x.img?'<img src="'+esc(x.img)+'" alt="" loading="lazy">':'')+'<span>'+esc(x.n)+'</span></button>'}).join(""):'<div style="padding:10px;color:var(--muted);font-size:14px">Nie ma takiej gry w katalogu ani takiego działu.</div>';l.hidden=false})}
function gkey(e){var l=$(e.target.id+"l");if(!l||l.hidden)return;var b=l.querySelectorAll("button[data-gk],button[data-gko]");if(!b.length)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();gIdx=(gIdx+(e.key==="ArrowDown"?1:-1)+b.length)%b.length;b.forEach(function(x,i){x.classList.toggle("on",i===gIdx)})}
  else if(e.key==="Enter"&&gIdx>=0){e.preventDefault();b[gIdx].click()}else if(e.key==="Escape"){l.hidden=true}}
var simT=null;
function simSoon(){clearTimeout(simT);simT=setTimeout(sim,500)}
function sim(){var t=$("twt"),box=$("twsim");if(!t||!box||!sb)return;var w=slug(t.value).split("-").filter(function(x){return x.length>=4}).sort(function(a,b){return b.length-a.length}).slice(0,3);
  if(!w.length){box.innerHTML="";return}
  var q=sb.from("tawerna_wpisy").select("id,tytul,odpowiedzi,rozwiazanie_id").or(w.map(function(x){return "tytul.ilike.*"+x+"*"}).join(",")).order("glosy",{ascending:false}).limit(5);
  if(S.graSel)q=q.eq("gra",S.graSel);
  q.then(function(r){if(!r.data||!r.data.length){box.innerHTML="";return}
    box.innerHTML='<div class="twsim"><b>Czy chodzi Ci o któryś z tych wpisów?</b>'+r.data.map(function(x){return '<a href="'+wUrl(x)+'" target="_blank">'+esc(x.tytul)+' <span class="d">· '+odpN(x.odpowiedzi)+(x.rozwiazanie_id?' · ✓ rozwiązane':'')+'</span></a>'}).join("")+'</div>'},function(){})}
function camBtn(){return (matchMedia("(pointer:coarse)").matches?'<button type="button" class="twic twcam" data-cam="1" title="Aparat" aria-label="Zrób zdjęcie aparatem"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg></button>':'')}
// ---------- zdjęcia: przeglądarka zmniejsza (najwyżej 1600 px) i zapisuje jako WebP, funkcja „tawerna-zdjecie” wgrywa na R2 ----------
var MAXZ=4,MAXW=8;   // (30.12) odpowiedź i projekt: do 4 zdjęć, wpis: do 8 (pilnuje też baza – tawerna_sprawdz_zdjecia)
function imgsHtml(){return S.imgs.map(function(x,i){return '<span class="twth"><img src="'+x.src+'" alt="Zdjęcie '+(i+1)+'"><button type="button" data-act="imgx" data-id="'+i+'" aria-label="Usuń zdjęcie">✕</button>'+zdjStrz(i,S.imgs.length)+zdjBtn(i)+(x.err?'<i>!</i>':'')+'</span>'}).join("")+zdjInfo(S.imgs)}
function imgsPaint(){var b=$("twimgs");if(b){b.innerHTML=imgsHtml();zdjStan($("twbox"))}var l=document.querySelector(".twfile");if(l){var n=l.querySelector("b");if(S.imgs.length){if(!n){n=document.createElement("b");l.insertBefore(n,l.querySelector("input"))}n.textContent=S.imgs.length}else if(n)n.remove();l.classList.toggle("off",S.imgs.length>=MAXW);var f=$("twfile");if(f)f.disabled=S.imgs.length>=MAXW}}
// (5.12) Odczyt zdjęcia odporny na telefony: 1) zwykle, 2) od razu zmniejszone (bardzo duże zdjęcia z aparatu 50–200 Mpx, na które telefonowi brakuje pamięci), 3) przez <img>
function imgDek(f){var C=window.createImageBitmap?function(o){return o?createImageBitmap(f,o):createImageBitmap(f)}:function(){return Promise.reject()};
  return C().catch(function(){return C({resizeWidth:2400,resizeQuality:"high"})}).catch(function(){return new Promise(function(ok,no){var u=URL.createObjectURL(f),im=new Image();
    im.onload=function(){im._u=u;ok(im)};im.onerror=function(){URL.revokeObjectURL(u);no()};im.src=u})})
  .then(function(o){return {src:o,w:o.naturalWidth||o.width,h:o.naturalHeight||o.height,koniec:function(){if(o.close)o.close();if(o._u)URL.revokeObjectURL(o._u)}}})}
function imgDekBlad(f){return new Error(f&&f.size?"Nie udało się odczytać „"+f.name+"” ("+(f.size/1048576).toFixed(1).replace(".",",")+" MB). Spróbuj inne zdjęcie.":"„"+(f&&f.name||"plik")+"” jest pusty – jeśli to zdjęcie z chmury (np. Google Zdjęcia), najpierw zapisz je w telefonie.")}
function imgPrep(f){return new Promise(function(ok,no){if(!/^image\/(jpeg|png|webp)$/i.test(f.type||""))return no(new Error("„"+f.name+"” – wybierz JPG, PNG albo WebP."));if(f.size>25*1024*1024)return no(new Error("„"+f.name+"” jest za duże (najwyżej 25 MB)."));
  imgDek(f).then(function(D){var bm=D.src,w=D.w,h=D.h,M=1600,k=Math.min(1,M/Math.max(w,h)),src=bm;
    // zmniejszanie po połowie = ostrzejsze zdjęcie
    while(Math.max(w,h)*k<Math.max(w,h)/2&&Math.max(w,h)>M*2){var c0=document.createElement("canvas");w=Math.round(w/2);h=Math.round(h/2);c0.width=w;c0.height=h;var x0=c0.getContext("2d");x0.imageSmoothingQuality="high";x0.drawImage(src,0,0,w,h);src=c0;k=Math.min(1,M/Math.max(w,h))}
    var W=Math.round(w*k),H=Math.round(h*k),cv=document.createElement("canvas");cv.width=W;cv.height=H;var x=cv.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(src,0,0,W,H);D.koniec();
    var typ="image/webp",u=cv.toDataURL(typ,.82);
    if(u.indexOf("data:image/webp")!==0){var j=document.createElement("canvas");j.width=W;j.height=H;var y=j.getContext("2d");y.fillStyle="#fff";y.fillRect(0,0,W,H);y.drawImage(cv,0,0);typ="image/jpeg";u=j.toDataURL(typ,.85)}   // starsze Safari bez WebP
    var dane=u.split(",")[1];ok({typ:typ,dane:dane,src:u,kb:Math.max(1,Math.round(dane.length*3/4/1024)),w:W,h:H})},function(){no(imgDekBlad(f))})})}
function imgsAdd(files){var a=[].slice.call(files||[]),e=$("twe"),miejsce=MAXW-S.imgs.length;if(!a.length)return;
  if(a.length>miejsce){if(e){e.textContent="Najwyżej "+MAXW+" zdjęć w jednym wpisie.";e.hidden=false}a=a.slice(0,miejsce)}
  var b=$("twimgs");if(b)b.insertAdjacentHTML("beforeend",'<span class="twcnt" id="twprep">Przygotowuję zdjęcia…</span>');
  a.reduce(function(p,f){return p.then(function(){return imgPrep(f).then(function(x){S.imgs.push(x)},function(err){if(e){e.textContent=err.message;e.hidden=false}})})},Promise.resolve()).then(imgsPaint)}
function imgUpload(x){return sb.functions.invoke("tawerna-zdjecie",{body:{action:"wgraj",typ:x.typ,dane:x.dane}}).then(function(r){if(r.error){return(r.error.context&&r.error.context.json?r.error.context.json().catch(function(){return{}}):Promise.resolve({})).then(function(j){throw new Error(j&&j.error||r.error.message||"Błąd")})}
  if(!r.data||!r.data.url)throw new Error(r.data&&r.data.error||"Brak adresu zdjęcia");return r.data.url})}
function publish(){var u=me();if(!u){login();return}var t=$("twt"),b=$("twb"),y=$("twy"),e=$("twe"),btn=$("twpub");
  var tytul=t.value.trim(),tresc=b.value.trim(),yv=y?y.value.trim():"",yid=yv?ytId(yv):"",zi=S.imgs.slice();   // (30.12) kopia – przesunięcie zdjęcia w trakcie wgrywania nie rozjedzie treści i zdjęć
  function err(m){e.textContent=m;e.hidden=false}
  if(tytul.length<3)return err("Wpisz tytuł (co najmniej 3 znaki).");
  if(yv&&!yid)return err("To nie wygląda na link do filmu YouTube.");
  if(S.rz==="pomoc"&&tresc.length<10)return err("Opisz problem trochę dokładniej – łatwiej będzie pomóc.");
  if(S.rz==="zrzuty"&&!S.imgs.length&&!yid)return err("Przy „Zrzutach” dodaj co najmniej jedno zdjęcie (📷 Zdjęcia).");
  e.hidden=true;btn.disabled=true;btn.textContent="Publikuję…";
  // zdjęcia po kolei (już wgrane mają adres – ponowna próba nie wgrywa ich drugi raz)
  Promise.resolve().then(function(){return zi.reduce(function(p,x,i){return p.then(function(){if(x.url)return;btn.textContent="Wgrywam zdjęcie "+(i+1)+"/"+zi.length+"…";return imgUpload(x).then(function(url){x.url=url})})},Promise.resolve())}).then(function(){btn.textContent="Publikuję…";
  return sb.from("tawerna_wpisy").insert({rodzaj:S.rz,gra:S.graSel||null,tytul:tytul,tresc:tresc,yt:yid||null,zdjecia:zi.map(function(x){return x.url})}).select().single()}).then(function(r){
    if(r.error)throw r.error;pmNowy(r.data);store(dKey(),null);S.comp=false;S.graSel="";S.graV=null;S.ytOn=false;S.imgs=[];GRYTOP=null;odswiez();toast("Wpis opublikowany!");go(wUrl(r.data),true)
  }).catch(function(x){btn.disabled=false;btn.textContent="Opublikuj";err("Nie udało się opublikować: "+plErr(x))})}
// galeria we wpisie: 1 zdjęcie – duże, 2–4 – siatka; kliknięcie – powiększenie (strzałki, Esc)
// (30.12) s = treść: zdjęć wstawionych w tekst („[zdjęcie 2]”) nie powtarzamy pod spodem, a gdy zostało więcej niż 4 – kolejna siatka; bez s (karta na liście) pierwsze 4
function galHtml(z,s){z=zdjOk(z);if(s!==undefined){var ws=zdjW(s,z);z=z.filter(function(u,i){return !ws[i]});if(z.length>4)return galHtml(z.slice(0,4))+galHtml(z.slice(4),"")}z=z.slice(0,4);if(!z.length)return "";
  return '<div class="twgal n'+z.length+'">'+z.map(function(u,i){return '<button type="button" class="twgi" data-gal="'+i+'" aria-label="Powiększ zdjęcie '+(i+1)+'"><img src="'+esc(u)+'" alt="" loading="lazy"'+(z.length===1&&GI&&GI[u]?' style="aspect-ratio:'+GI[u]+'"':'')+'></button>'}).join("")+'</div>'}
// (18.12, strażnik na VPS: Tawerna CLS 0,14 po przewinięciu i F5) pojedyncze zdjęcie we wpisie nie miało wysokości, dopóki się nie wczytało –
// wpisy pod nim zjeżdżały o ~350 px. Proporcje zdjęcia zapamiętujemy („tw.gi”, 300 ostatnich) i przy następnym rysowaniu miejsce jest od razu.
var GI={};try{GI=JSON.parse(localStorage.getItem("tw.gi")||"{}")||{}}catch(e){}
document.addEventListener("load",function(e){var i=e.target;if(!i||i.tagName!=="IMG"||!i.naturalWidth||!i.naturalHeight||!i.closest||!i.closest(".twgal.n1"))return;
  if(i.closest(".twzt")){var gk=Math.min(1,560/i.naturalHeight),gw=Math.round(i.naturalWidth*gk),gh=Math.round(i.naturalHeight*gk),gs=gw+"x"+gh,gn="#"+i.getAttribute("src");if(GI[gn]===gs)return;i.style.width=gw+"px";i.style.aspectRatio=gw+"/"+gh;delete GI[gn];GI[gn]=gs;giZapisz();return}
  var u=i.getAttribute("src"),r=+(i.naturalWidth/i.naturalHeight).toFixed(3);if(!u||!r||GI[u]===r)return;i.style.aspectRatio=String(r);delete GI[u];GI[u]=r;
  giZapisz()},true);
function giZapisz(){try{var k=Object.keys(GI);k.slice(0,Math.max(0,k.length-300)).forEach(function(x){delete GI[x]});localStorage.setItem("tw.gi",JSON.stringify(GI))}catch(x){}}
// (4.12) zdjęcie w rozmowie doczytuje się po narysowaniu czatu i wydłuża listę – wtedy czat zostawał „w połowie”; po wczytaniu zdjęcia dosuwamy na koniec (chyba że ktoś sam przewinął wyżej)
document.addEventListener("load",function(e){var i=e.target;if(!i||i.tagName!=="IMG"||!i.closest)return;var m=i.closest("#twczmsg");if(!m)return;if(m.scrollHeight-m.scrollTop-m.clientHeight<=i.offsetHeight+120)m.scrollTop=m.scrollHeight},true);
// powiększenie: wszystkie zdjęcia tego wpisu / odpowiedzi po kolei (także te w środku tekstu)
function galOpen(btn){var K=".twp,.twa",g=btn.closest(K)||btn.closest(".twgal"),a=[].slice.call(g.querySelectorAll(".twgi")).filter(function(x){return (x.closest(K)||g)===g});
  lbOpen(a.map(function(x){return x.querySelector("img").src}),Math.max(0,a.indexOf(btn)))}
// ---------- (30.12, właściciel) zdjęcia w środku tekstu ----------
// Linia „[zdjęcie 2]” w treści = w tym miejscu 2. zdjęcie wpisu. To samo w scripts/tawerna.mjs (strona dla Google) i aktualnosci/news.js (rozmowy na stronie gry).
var ZDRE=/^\s*\[zdj[eę]cie\s+(\d{1,2})\]\s*$/i;
function zdjOk(z){return (z||[]).filter(function(u){return /^https:\/\/cdn\.grypopolsku\.pl\//.test(u)})}
function zdjW(s,z){var w={},kod=false;String(s||"").split("\n").forEach(function(l){if(/^\s*```\s*$/.test(l)){kod=!kod;return}var m=!kod&&ZDRE.exec(l);if(m&&z[m[1]-1])w[m[1]-1]=1});return w}
// rozmiar znany z poprzedniej wizyty („tw.gi”, klucz „#adres”) – miejsce na zdjęcie jest od razu
function zdjHtml(z,n){var u=z&&z[n-1],r=u&&GI&&/^(\d+)x(\d+)$/.exec(GI["#"+u]||"");
  return u?'<div class="twgal n1 twzt"><button type="button" class="twgi" data-gal="0" aria-label="Powiększ zdjęcie '+n+'"><img src="'+esc(u)+'" alt="Zdjęcie '+n+'" loading="lazy"'+(r?' style="width:'+r[1]+'px;aspect-ratio:'+r[1]+'/'+r[2]+'"':'')+'></button></div>':""}
// pole pisania: na miniaturze przycisk „W tekst” – wstawia zdjęcie pod linijką, w której stoi kursor (drugi klik przenosi je w nowe miejsce)
function zdjBtn(i){return '<button type="button" class="twwt" data-zw="'+i+'" title="Wstaw to zdjęcie w tekst, pod linijkę z kursorem">'+(i+1)+' · W tekst</button>'}
function zdjInfo(a){return a.length?'<span class="twzh">Zdjęcie ma być przy wybranym kroku? Kliknij w tekst na końcu tego kroku, a potem „W tekst” na zdjęciu. Pozostałe pokażą się pod wpisem.'+(a.length>1?" Kolejność zmienisz strzałkami ‹ ›"+(matchMedia("(pointer:coarse)").matches?".":" albo przeciągając zdjęcie myszką."):"")+'</span>':""}
function zdjPole(el){var b=el&&(el.id==="twbox"?el:el.closest("[data-tx],#twbox"));return b?(b.id==="twbox"?$("twb"):b.querySelector("textarea")):null}
function zdjStan(box){var ta=zdjPole(box);if(!ta)return;var w=zdjW(ta.value,[1,1,1,1,1,1,1,1]);box.querySelectorAll("[data-zw]").forEach(function(b){var i=+b.getAttribute("data-zw"),t=(i+1)+(w[i]?" · ✓ w tekście":" · W tekst");if(b.textContent!==t)b.textContent=t;b.classList.toggle("on",!!w[i])})}
function zdjNr(l){var m=ZDRE.exec(l);return m?+m[1]:0}
function zdjWstaw(btn){var ta=zdjPole(btn);if(!ta)return;var n=+btn.getAttribute("data-zw")+1,v=ta.value,L=v.split("\n"),i=v.slice(0,ta.selectionEnd).split("\n").length-1,tag="[zdjęcie "+n+"]",k=0,j;
  if(zdjNr(L[i])===n){ta.focus({preventScroll:true});return}
  for(j=0;j<=i;j++)if(/^\s*```\s*$/.test(L[j]))k++;
  if(k%2)for(j=i+1;j<L.length;j++)if(/^\s*```\s*$/.test(L[j])){i=j;break}   // kursor w oknie do kopiowania – zdjęcie pod oknem, nie w poleceniu
  if(!v.trim()){L=[tag];i=-1}else L.splice(i+1,0,tag);
  var przed=L.slice(0,i+1).filter(function(l){return zdjNr(l)!==n}),po=L.slice(i+2).filter(function(l){return zdjNr(l)!==n}),c=przed.concat(tag).join("\n").length;
  ta.value=przed.concat(tag,po).join("\n");ta.focus({preventScroll:true});ta.setSelectionRange(c,c);ta.dispatchEvent(new Event("input",{bubbles:true}))}
// usunięte zdjęcie znika też z tekstu, a numery kolejnych zmniejszają się o 1
function zdjUsun(ta,i){if(!ta)return;var v=ta.value,n=v.split("\n").filter(function(l){return zdjNr(l)!==i+1}).map(function(l){var m=zdjNr(l);return m>i+1?"[zdjęcie "+(m-1)+"]":l}).join("\n");if(n!==v){ta.value=n;ta.dispatchEvent(new Event("input",{bubbles:true}))}}
// (30.12, właściciel) zmiana kolejności zdjęć: strzałki ‹ › na miniaturze (też telefon) albo przeciąganie myszką – we wpisie, odpowiedzi, projekcie i przy edycji
function zdjStrz(i,n){function b(k,z,t){return '<button type="button" class="twpr '+k+'" data-zp="'+z+'" title="Przesuń '+t+'" aria-label="Przesuń zdjęcie '+(i+1)+' '+t+'"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(z<0?"M15 5l-7 7 7 7":"M9 5l7 7-7 7")+'"/></svg></button>'}
  return (i?b("l",-1,"w lewo"):"")+(i<n-1?b("p",1,"w prawo"):"")}
function zdjMin(g){return [].slice.call(g.querySelectorAll(".twth"))}
// Miejsca na zdjęcia w tekście zostają, a wstawione zdjęcia idą w nie po kolei (1. miejsce = pierwsze wstawione zdjęcie…):
// zamiana zdjęć 1 i 2 zamienia je też w tekście, a przesunięcie zdjęcia spoza tekstu zmienia tylko numery – reszta zostaje przy swoich krokach.
function zdjNumery(ta,z,d,n){if(!ta)return;var k=[],nr={},v=ta.value,st=zdjW(v,new Array(n).fill(1)),byly=Object.keys(st).map(Number).sort(function(a,b){return a-b}),i,kod=false;
  for(i=0;i<n;i++)k.push(i);k.splice(d,0,k.splice(z,1)[0]);
  var teraz=byly.map(function(x){return k.indexOf(x)}).sort(function(a,b){return a-b});byly.forEach(function(x,j){nr[x+1]=teraz[j]+1});
  var w=v.split("\n").map(function(l){if(/^\s*```\s*$/.test(l))kod=!kod;var m=kod?0:zdjNr(l);return nr[m]&&nr[m]!==m?"[zdjęcie "+nr[m]+"]":l}).join("\n");
  if(w!==v){var a=ta.selectionStart,b=ta.selectionEnd;ta.value=w;ta.setSelectionRange(a,b);ta.dispatchEvent(new Event("input",{bubbles:true}))}}
function zdjPrzes(g,z,d){var x=g.id==="twimgs"?[S.imgs,imgsPaint]:g._z&&g._z();if(!x||z===d||z<0||d<0||d>=x[0].length||g.querySelector(".twcnt"))return false;
  zdjNumery(zdjPole(g),z,d,x[0].length);x[0].splice(d,0,x[0].splice(z,1)[0]);x[1]();return true}
function zdjKrok(b){var th=b.closest(".twth"),g=th.parentNode,z=zdjMin(g).indexOf(th),o=+b.getAttribute("data-zp");if(!zdjPrzes(g,z,z+o))return;
  var n=zdjMin(g)[z+o],f=n&&(n.querySelector('[data-zp="'+o+'"]')||n.querySelector("[data-zp]"));if(f)f.focus({preventScroll:true})}   // kolejny klik / Enter przesuwa to samo zdjęcie dalej
document.addEventListener("dragstart",function(e){if(e.target.closest&&e.target.closest(".twth"))e.preventDefault()});
document.addEventListener("pointerdown",function(e){if(e.pointerType==="touch"||e.button!==0||!e.target.closest)return;
  var th=e.target.closest(".twth"),g=th&&th.parentNode;if(!th||e.target.closest("button")||!th.querySelector("[data-zp]")||g.querySelector(".twcnt"))return;
  var z=zdjMin(g).indexOf(th),po=th.nextSibling,r=th.getBoundingClientRect(),x0=e.clientX,y0=e.clientY,du=null,H=document.documentElement;
  function rusz(v){if(!th.isConnected||!v.buttons){koniec();return}
    var x=v.clientX,y=v.clientY;if(!du){if(Math.abs(x-x0)+Math.abs(y-y0)<6)return;
      du=th.cloneNode(true);du.className+=" twprd";du.style.cssText="left:"+r.left+"px;top:"+r.top+"px;width:"+r.width+"px;height:"+r.height+"px";document.body.appendChild(du);th.classList.add("twprt");H.classList.add("twprz")}
    du.style.transform="translate("+(x-x0)+"px,"+(y-y0)+"px)";
    var l=zdjMin(g),i=l.indexOf(th);l.some(function(t,j){if(t===th)return false;var q=t.getBoundingClientRect();if(x<q.left||x>q.right||y<q.top||y>q.bottom)return false;g.insertBefore(th,j>i?t.nextSibling:t);return true})}
  function koniec(v){["pointermove","pointerup","pointercancel"].forEach(function(n,i){document.removeEventListener(n,i?koniec:rusz)});
    if(!du)return;du.remove();th.classList.remove("twprt");H.classList.remove("twprz");if(!th.isConnected)return;
    var d=zdjMin(g).indexOf(th);g.insertBefore(th,po);if(v&&v.type==="pointerup")zdjPrzes(g,z,d)}
  document.addEventListener("pointermove",rusz);document.addEventListener("pointerup",koniec);document.addEventListener("pointercancel",koniec)});
function lbOpen(a,i){var o=document.createElement("div");o.className="twlb";o.setAttribute("role","dialog");o.setAttribute("aria-label","Zdjęcie");
  function show(){o.innerHTML='<img src="'+esc(a[i])+'" alt="">'+(a.length>1?'<button type="button" class="p" aria-label="Poprzednie">‹</button><button type="button" class="n" aria-label="Następne">›</button><span>'+(i+1)+' / '+a.length+'</span>':'')+'<button type="button" class="x" aria-label="Zamknij">✕</button>'}
  function end(){o.remove();document.removeEventListener("keydown",kd)}function kd(e){if(e.key==="Escape")end();else if(e.key==="ArrowLeft"&&a.length>1){i=(i+a.length-1)%a.length;show()}else if(e.key==="ArrowRight"&&a.length>1){i=(i+1)%a.length;show()}}
  o.onclick=function(e){var t=e.target;if(t.classList.contains("p")){i=(i+a.length-1)%a.length;show()}else if(t.classList.contains("n")){i=(i+1)%a.length;show()}else if(t.tagName!=="IMG")end()};
  document.addEventListener("keydown",kd);show();document.body.appendChild(o)}
// po nowym wpisie automat od razu przygotowuje jego stronę dla Google (jak przy innych zmianach na stronie)
function odswiez(){try{if(sb&&sb.functions)sb.functions.invoke("odswiez",{body:{}}).catch(function(){})}catch(e){}}

// ---------- (15.12) formatowanie wpisów ----------
// (23.12, właściciel) przyciski formatowania (fmtBar) TYLKO w projektach – w temacie projektu i w formularzu projektu; zwykłe wpisy i odpowiedzi bez nich.
// Wyświetlanie zostaje wspólne, żeby starsze wpisy z listami wyglądały tak jak dotąd.
// **pogrubienie**, *kursywa*, „## nagłówek”, listy „- ” i „1. ”, zwijany fragment „[zwijane: Tytuł] … [/zwijane]”. Tekst bez tych znaczków – jak dawniej (tx).
var FMRE=/(^|\n)[ \t]*(#{2,3}[ \t]|[-*•][ \t]|\d{1,2}[.)][ \t]|\[\/?zwijane|\[zdj[eę]cie[ \t]+\d|```)|\*\*[^*\n]+\*\*|(^|[\s(])\*[^*\s][^*\n]*\*/i;
function fmtIn(h){return h.split(/(<[^>]+>)/).map(function(p,i){if(i%2)return p;return p.replace(/\*\*([^*\n]+?)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s).,!?:;]|$)/g,"$1<i>$2</i>")}).join("")}
// (24.12) okno do kopiowania: tekst między liniami „```” – dokładnie tak, jak wpisany (bez skracania linków), z przyciskiem „Kopiuj”.
// Przycisk tylko pod wpisami ekipy strony i twórców (rolę wpisuje baza) – gracz nie podsunie innym polecenia do Konsoli jednym kliknięciem.
var KODROLE={admin:1,mod:1,dev:1,opiekun:1};
function kodOk(x){return !!(x&&KODROLE[x.rola])}
function kodHtml(l,ok){var t=l.join("\n").replace(/^\n+|\s+$/g,"");return t?'<div class="twkod"><code>'+esc(t)+'</code>'+(ok?'<button type="button" data-act="kodkop">Kopiuj</button>':'')+'</div>':""}
function kodMoge(){var r=role();if(!r&&!G.ready&&MEC)return !!(MEC.mod||MEC.dev);return !!KODROLE[r]}
function kodBtn(){return kodMoge()?'<button type="button" class="twic" data-fmt="kod" title="Okno do kopiowania (np. polecenie do Konsoli)" aria-label="Wstaw okno do kopiowania">'+CI.kod+'</button>':''}
function kodKop(b){var c=b.parentNode.querySelector("code"),t=c.textContent;
  function ok(){b.textContent="Skopiowano ✓";b.classList.add("ok");clearTimeout(b._t);b._t=setTimeout(function(){b.textContent="Kopiuj";b.classList.remove("ok")},1800)}
  function nie(){var s=getSelection(),z=document.createRange();z.selectNodeContents(c);s.removeAllRanges();s.addRange(z);toast("Zaznaczyłem tekst. Skopiuj go przez Ctrl+C.")}
  if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,nie);else nie()}
function fmt(s,kop,z){s=String(s==null?"":s);if(!FMRE.test(s))return tx(s);
  var out="",par=[],lst=null,zw=0,kod=null;
  function fp(){if(par.length){out+='<p>'+par.map(function(x){return fmtIn(tx(x))}).join("<br>")+'</p>';par=[]}}
  function fl(){if(lst){out+='</'+lst+'>';lst=null}}
  s.replace(/\r/g,"").split("\n").forEach(function(l){var m;
    if(/^\s*```\s*$/.test(l)){if(kod){out+=kodHtml(kod,kop);kod=null}else{fp();fl();kod=[]}return}
    if(kod){kod.push(l);return}
    if((m=ZDRE.exec(l))){fp();fl();out+=zdjHtml(z,+m[1]);return}
    if((m=l.match(/^\s*\[zwijane:?\s*([^\]]*)\]\s*$/i))){fp();fl();out+='<details class="twzw"><summary>'+fmtIn(tx(m[1].trim()||"Więcej"))+'</summary>';zw++;return}
    if(/^\s*\[\/zwijane\]\s*$/i.test(l)){fp();fl();if(zw){zw--;out+='</details>'}return}
    if((m=l.match(/^\s*#{2,3}\s+(.+)$/))){fp();fl();out+='<h3>'+fmtIn(tx(m[1]))+'</h3>';return}
    if((m=l.match(/^\s*[-*•]\s+(.+)$/))){fp();if(lst!=="ul"){fl();out+='<ul>';lst="ul"}out+='<li>'+fmtIn(tx(m[1]))+'</li>';return}
    if((m=l.match(/^\s*(\d{1,2})[.)]\s+(.+)$/))){fp();if(lst!=="ol"){fl();out+='<ol'+(+m[1]>1?' start="'+(+m[1])+'"':'')+'>';lst="ol"}out+='<li>'+fmtIn(tx(m[2]))+'</li>';return}
    if(!l.trim()){fp();fl();return}
    fl();par.push(l)});
  if(kod)out+=kodHtml(kod,kop);
  fp();fl();while(zw-->0)out+='</details>';
  return '<div class="twf">'+out+'</div>'}
function fmtPlain(s){return String(s==null?"":s).replace(/^[ \t]*```[ \t]*$/gm,"").replace(/^[ \t]*\[(\/?zwijane|zdj[eę]cie[ \t]+\d)[^\]\n]*\][ \t]*$/gim,"").replace(/^[ \t]*#{2,3}[ \t]+/gm,"").replace(/\*\*([^*\n]+?)\*\*/g,"$1").replace(/\n{3,}/g,"\n\n").trim()}   // podgląd na liście
var FMB=[["b","<b>B</b>","Pogrubienie: **tekst**"],["i","<i>I</i>","Kursywa: *tekst*"],["h","H","Nagłówek: ## Tytuł"],["ul","•","Lista: - punkt"],["ol","1.","Lista numerowana: 1. punkt"],["zw","⊟","Zwijany fragment"]];
function fmtBar(){return '<span class="twfmt" role="toolbar" aria-label="Formatowanie tekstu">'+FMB.map(function(b){return '<button type="button" class="twfb" data-fmt="'+b[0]+'" title="'+esc(b[2])+'" aria-label="'+esc(b[2])+'">'+b[1]+'</button>'}).join("")+'</span>'}
function fmtDo(btn){var box=btn.closest("[data-tx],.twrfx,#twbox,.pjfm"),ta=box&&(box.id==="twbox"?$("twb"):box.querySelector("textarea"));if(!ta)return;
  if(box.id==="twbox")compOpen();if(box.classList.contains("twrfx")&&!box.classList.contains("on"))box.classList.add("on");
  var k=btn.getAttribute("data-fmt"),a=ta.selectionStart,b=ta.selectionEnd,v=ta.value,sel=v.slice(a,b),ins,c0,c1;
  if(k==="b"||k==="i"){var mk=k==="b"?"**":"*",w=sel||"tekst";ins=mk+w+mk;c0=a+mk.length;c1=c0+w.length}
  else if(k==="zw"){var w2=sel||"Treść widoczna po rozwinięciu";ins=(a&&v[a-1]!=="\n"?"\n":"")+"[zwijane: Tytuł]\n"+w2+"\n[/zwijane]\n";c0=a+ins.indexOf("Tytuł");c1=c0+5}
  else if(k==="kod"){var w3=sel||"wklej tutaj polecenie",pr=a&&v[a-1]!=="\n"?"\n":"";ins=pr+"```\n"+w3+"\n```\n";c0=a+pr.length+4;c1=c0+w3.length}
  else{var ls=v.lastIndexOf("\n",a-1)+1,blok=v.slice(ls,b),nb=blok.split("\n").map(function(x,i){return (k==="h"?"## ":k==="ul"?"- ":(i+1)+". ")+x}).join("\n");
    ta.value=v.slice(0,ls)+nb+v.slice(b);ta.focus();ta.setSelectionRange(ls+nb.length,ls+nb.length);ta.dispatchEvent(new Event("input",{bubbles:true}));return}
  ta.value=v.slice(0,a)+ins+v.slice(b);ta.focus();ta.setSelectionRange(c0,c1);ta.dispatchEvent(new Event("input",{bubbles:true}))}
// ---------- (15.12) TEMAT PROJEKTU – rodzaj „projekt”: zakłada DEV dla gry swojej grupy (funkcja „tawerna-projekt” + baza), przypięty przy grze,
// karta z wersją z katalogu, odpowiedzi „🐞 Błąd” ze stanem (zmienia autor tematu – tawerna_blad), „📦 Wydanie” dopisuje baza po nowej wersji w katalogu.
function pjMoge(){var r=role();if(!r&&!G.ready&&typeof MEC!=="undefined"&&MEC&&MEC.dev)return true;return r==="dev"||r==="admin"||r==="mod"}
function rzKeys(edycja){return Object.keys(RZ).filter(function(k){return k!=="projekt"||(edycja&&isMod())})}   // (22.12) projekt zakłada się tylko w działach „Projekty…” (osobny formularz)
function fnBlad(r){if(!r||!r.error)return r&&r.data;return (r.error.context&&r.error.context.json?r.error.context.json().catch(function(){return{}}):Promise.resolve({})).then(function(j){throw new Error(j&&j.error||r.error.message||"Błąd serwera")})}
function pjLicz(){var c={o:0,n:0,r:0,a:0};(S.odp||[]).forEach(function(x){if(x.typ==="blad"){if(x.stan==="otwarty")c.o++;else c.n++}else if(x.typ==="wydanie")c.r++;else if(x.typ==="nowosc")c.a++});return c}
function pjOk(o){var f=S.pjf||"";return !f||(f==="otw"?o.typ==="blad"&&o.stan==="otwarty":f==="nap"?o.typ==="blad"&&o.stan!=="otwarty":f==="akt"?o.typ==="nowosc":o.typ==="wydanie")}
function pjLab(o){if(o.typ==="wydanie")return '<span class="pjl rel">📦 Wydanie'+(o.wersja?" "+esc(o.wersja):"")+'</span>';if(o.typ==="nowosc")return '<span class="pjl akt">📝 Aktualność'+(o.wersja?" · "+esc(o.wersja):"")+'</span>';if(o.typ!=="blad")return "";
  return o.stan==="naprawiony"?'<span class="pjl fix">✅ Naprawione'+(o.wersja?" w "+esc(o.wersja):"")+'</span>':o.stan==="nieodtw"?'<span class="pjl nie">🔁 Nie da się odtworzyć</span>':'<span class="pjl bug">🐞 Błąd · otwarty</span>'}
// (16.12) karta projektu jak strona gry (zmiany.js): wersja / „Co nowego” / status od razu po zatwierdzeniu, zanim automat przebuduje katalog
var PJZ={};
function pjSwieze(k){if(!k||PJZ[k])return;PJZ[k]=1;var A="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
  fetch("/katalog-czas.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){if(!j||!j.t)return null;
    return Promise.all([gryLoad(),fetch("https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/approved_changes_od",{method:"POST",headers:{apikey:A,Authorization:"Bearer "+A,"Content-Type":"application/json"},body:JSON.stringify({p_od:String(j.t)})}).then(function(r){return r.ok?r.json():null})]).then(function(x){return x[1]})})
  .then(function(rows){if(!rows||!rows.length)return;var ch={};
    rows.forEach(function(r){var d=r&&r.data||{};if((r.kind==="modedit"||r.kind==="edit")&&d.key===k&&!d.sp)(d.changes||[]).forEach(function(c){if(c&&c.field)ch[c.field]={to:c.to,t:r.created_at}})});
    var g=gra(k);if(!g||!Object.keys(ch).length)return;var zm=0;
    function v(f){return ch[f]?String(ch[f].to==null?"":ch[f].to).trim():null}
    var nv=v("ver"),ns=v("status"),nz=v("zmiany"),nzv=v("zmianyV"),ni=v("img");
    if(nv!==null&&nv!=="—"&&nv!==g.ver){g.ver=nv;g.upd=v("upd")||ch.ver.t||g.upd;zm=1}
    if(ns&&ns!==g.st){g.st=ns;zm=1}
    if(nz!==null&&nz!==g.zm){g.zm=nz;g.zmV=nzv||g.ver;zm=1}else if(nzv&&nzv!==g.zmV){g.zmV=nzv;zm=1}
    if(ni&&/^https:\/\//.test(ni)&&ni!==g.img){g.img=ni;zm=1}
    if(!zm||!S.wpis||S.wpis.gra!==k)return;var el=document.querySelector("section.pjc");if(el)el.outerHTML=pjCard(S.wpis)}).catch(function(){})}
function pjCard(w){var k=w.gra;pjSwieze(k);var g=pjG(k)||{},c=pjLicz(),ver=g.ver||"",upd=g.upd&&!isNaN(new Date(g.upd))?new Date(g.upd).toLocaleDateString("pl-PL"):"",u="/gra/"+encodeURIComponent(k)+"/";
  return '<section class="pjc">'+(g.img?'<a class="pjim" href="'+u+'"><img src="'+esc(g.img)+'" alt="" loading="lazy"></a>':'')+'<div class="pjci">'+
    '<div class="pjh">📦 Temat projektu <span class="n"><i class="pjdot">·</i> prowadzi <b>'+esc(w.author||"twórca")+'</b>'+badge(w)+'</span></div>'+
    '<h2><a href="'+u+'">'+esc(g.n||graNazwa(k))+'</a></h2>'+
    '<div class="pjr">'+(ver?'<span class="pjp">Wersja <b>'+esc(ver)+'</b>'+(upd?' · '+upd:'')+'</span>':'')+(g.st?'<span class="pjp">'+esc(g.st)+'</span>':'')+
      '<button type="button" class="pjp bug'+(S.pjf==="otw"?" on":"")+'" data-pjf="otw" title="Pokaż otwarte błędy">🐞 Otwarte błędy: '+c.o+'</button>'+
      '<button type="button" class="pjp ok'+(S.pjf==="nap"?" on":"")+'" data-pjf="nap" title="Pokaż naprawione">✅ Naprawione: '+c.n+'</button></div>'+
    '<div class="pjb"><a class="pob" href="'+u+'" title="Pobieranie na stronie gry – tam jest też wynik sprawdzenia pliku">⬇ Pobierz'+(ver?" "+esc(ver):"")+'</a>'+(GRY&&gra(k)||PJG[k]?obsBtn(k):'')+'<a class="twsmall pjall" href="'+dzUrl(k)+'" data-nav="g:'+esc(k)+'">Wszystkie wpisy o grze</a></div></div>'+
    (g.zm&&g.zmV&&g.zmV===ver?'<details class="pjzm"><summary>📝 Co nowego w wersji '+esc(ver)+'</summary><p>'+esc(g.zm).replace(/\n/g,"<br>")+'</p></details>':'')+
    '</section>'}   // (15.12) bez dopisku „Wersja i Co nowego biorą się z karty gry…” (prośba właściciela)
function pjChips(){var c=pjLicz();if(!c.o&&!c.n&&!c.r&&!c.a)return "";
  return '<div class="pjbugs">'+[["","Wszystkie"],["otw","🐞 Otwarte błędy ("+c.o+")"],["nap","✅ Naprawione ("+c.n+")"],["wyd","📦 Wydania ("+c.r+")"]].concat(c.a?[["akt","📝 Aktualności ("+c.a+")"]]:[]).map(function(x){return '<button type="button" class="pjch'+((S.pjf||"")===x[0]?" on":"")+'" data-pjf="'+x[0]+'" aria-pressed="'+((S.pjf||"")===x[0])+'">'+x[1]+'</button>'}).join("")+'</div>'}
function pjBlad(b){var id=+b.getAttribute("data-id"),st=b.getAttribute("data-s")||null,o=S.odp.find(function(x){return x.id===id});if(!o)return;
  var g=S.wpis&&S.wpis.gra?gra(S.wpis.gra):null,p=st==="naprawiony"?dialog("Naprawione w wersji…","Wpisz numer wersji, w której jest poprawka (możesz zostawić puste).",{input:"np. "+(g&&g.ver?g.ver:"2.1"),ok:"Zapisz"}):Promise.resolve("");
  p.then(function(v){if(v===null)return;v=String(v||"").trim().slice(0,30);
    return sb.rpc("tawerna_blad",{p_odp:id,p_stan:st,p_wersja:v||null}).then(function(r){if(r.error)throw r.error;o.typ=st?"blad":null;o.stan=st;o.wersja=st==="naprawiony"?(v||null):null;drawThread();
      toast(!st?"To już nie jest zgłoszenie błędu.":st==="naprawiony"?"Oznaczono jako naprawione ✅":st==="nieodtw"?"Oznaczono: nie da się odtworzyć.":"Błąd jest otwarty 🐞")})}).catch(function(e){toast("Nie udało się: "+plErr(e),true)})}
// ---------- (22.12) PROJEKTY TWÓRCÓW – własny projekt spolszczenia dla każdego zalogowanego (bez plików na naszym serwerze, tylko link autora).
// Kolumna pj wpisu: {etap: trakcie|testy|gotowe, proc, wer, link, nazwa, plat, co, zm}; puste pj = projekt DEV-a z katalogu (jak dotąd).
// Dwa działy: „Projekty w trakcie” (?projekty=w-trakcie: tłumaczenie i testy) i „Projekty ukończone” (?projekty=ukonczone) – po „Gotowe” projekt przechodzi sam.
// Lista: RPC tawerna_projekty (pamięć „tw.pjl”), zmiany autora: RPC tawerna_projekt_zapisz. SQL: repo bota tawerna/projekty-tworcow.sql.
var PJE={trakcie:"W trakcie",testy:"Testy",gotowe:"Gotowe"},PJCO={napisy:"Napisy",dubbing:"Dubbing",grafiki:"Grafiki"},PJPL=["PC","NES / Famicom","Nintendo SNES","Nintendo 64","Nintendo NDS","Nintendo 3DS","Nintendo Switch","Nintendo Wii","Nintendo GameCube","Game Boy Advance","Game Boy / GBC","Sony PSX","Sony PS2","Sony PS3","Sony PSP","Xbox","Xbox 360","Dreamcast","Sega Mega Drive","Amiga","Android","Java (telefony)","Meta Quest"];
var PJILE=25,PJS={f:"",s:"akt",n:PJILE},PJL=store("tw.pjl")||null,PJL_T=0,PJL_P=null;
function pjD(){return S.view==="feed"&&!S.tryb&&!S.gra?S.pjd||"":""}
function pjUrl(d){return "/tawerna/?projekty="+PJD[d].u}
function pjPlk(p){p=String(p||"").split(",")[0].trim();return ({"Game Boy Advance":"GBA","Game Boy / GBC":"Game Boy","NES / Famicom":"NES","Sega Mega Drive":"Mega Drive","Java (telefony)":"Java","PC Steam":"PC"})[p]||p.replace(/^(Sony|Nintendo) /,"")}
function pjKafel(n,kl){var h=hue(n),w=String(n||"?").replace(/[^\p{L}\p{N} ]/gu,"").split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return x.charAt(0)}).join("").toUpperCase();   // gra spoza katalogu: kolorowy kafelek z nazwą zamiast okładki
  return '<span class="pjkf '+kl+(kl==="duzy"&&String(n).length>28?" dl":"")+'" style="background:linear-gradient(135deg,hsl('+h+',45%,20%),hsl('+((h+35)%360)+',50%,38%) 60%,hsl('+((h+75)%360)+',60%,58%))" aria-hidden="true">'+esc(kl==="duzy"?n:w)+'</span>'}
function pjHost(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return ""}}
function pjStoi(t){var d=(Date.now()-new Date(t))/864e5;if(!(d>=90))return "";var m=Math.floor(d/30.4);return "Bez zmian od "+(m<12?m+" "+pl(m,"miesiąca","miesięcy","miesięcy"):"ponad roku")}
// wiersz listy z danych bazy i katalogu – w pamięci trzymamy gotowe wiersze, więc po F5 lista jest od razu (bez czekania na spolszczenia.json)
function pjWiersz(r){var p=r.pj,g=r.gra?pjG(r.gra)||GH[r.gra]||null:null,x={id:r.id,u:wUrl(r),a:r.author||"Gracz",uid:r.user_id,dev:r.rola==="dev"||r.ranga==="DEV",bl:+r.bledy||0,od:+r.odpowiedzi||0,k:r.kiedy,c:r.created_at};
  if(p){x.n=g?g.n:p.nazwa;x.img=g&&g.img||"";x.pl=p.plat;x.e=p.etap;x.p=+p.proc||0;x.v=p.wer||""}
  else{var st=g&&g.st||"";x.n=g?g.n:graNazwa(r.gra);x.img=g&&g.img||"";x.pl=g&&g.pl||"";x.v=g&&g.ver||"";x.e=/^(W trakcie|Zapowiedź)$/.test(st)?"trakcie":/^(Testy|Beta|Korekta)$/.test(st)?"testy":"gotowe";x.p=g&&+g.prog||0;if(g&&g.upd&&new Date(g.upd)>new Date(x.k))x.k=new Date(g.upd).toISOString()}
  return x}
function pjLaduj(swieze){if(!sb)return Promise.reject(new Error("Tawerna jest chwilowo niedostępna."));if(PJL_P)return PJL_P;if(!swieze&&PJL_T&&Date.now()-PJL_T<15000)return Promise.resolve(PJL);
  PJL_P=Promise.all([sb.rpc("tawerna_projekty"),gryLoad()]).then(function(a){PJL_P=null;if(a[0].error)throw a[0].error;PJL=(a[0].data||[]).map(pjWiersz).sort(function(x,y){return new Date(y.k)-new Date(x.k)});PJL_T=Date.now();store("tw.pjl",PJL.slice(0,120));return PJL},function(e){PJL_P=null;throw e});return PJL_P}
function pjNazwa(k){var id=+String(k).slice(2),x=(PJL||[]).find(function(y){return y.id===id});if(x)return x.n;var w=S.wpis;return w&&w.id===id&&w.pj?w.pj.nazwa:""}
function renderProj(){var c=$("twc"),d=pjD();if(!c||!d)return;document.title=graNazwa(PJK[d])+" – Tawerna – GryPoPolsku.pl";
  c.innerHTML='<a class="twback" href="/tawerna/" data-nav="">← Wszystkie wpisy</a>'+gameHead(PJK[d],true)+szBox("twszm")+'<div class="twchips"><button type="button" class="twchip" data-nav="">Dla Ciebie</button><span id="twchdz" class="twchdz">'+dzChips()+'</span></div><div id="pjform"></div><div id="pjlist"></div>';
  var ch=c.querySelector(".twchips"),on=ch&&ch.querySelector(".twchip.on");if(on&&ch.scrollWidth>ch.clientWidth)ch.scrollLeft=Math.max(0,on.offsetLeft-ch.offsetLeft-(ch.clientWidth-on.offsetWidth)/2);   // telefon: wybrany dział widać w całości
  if(!PJL)$("pjlist").innerHTML='<div class="twsk"></div><div class="twsk"></div>';else pjRys();
  if(S.pjnowy)pjNowy();
  pjLaduj().then(function(){if(pjD())pjRys()},function(e){var l=$("pjlist");if(l&&pjD()&&!PJL)l.innerHTML='<div class="twempty"><b>Nie udało się wczytać projektów</b>'+esc(plErr(e))+'</div>'})}
function pjRys(){var l=$("pjlist"),d=pjD();if(!l||!d)return;
  var W=(PJL||[]).filter(function(x){return (x.e==="gotowe")===(d==="g")}),F=[["","Wszystkie",W.length]];
  if(d==="t")[["trakcie","Tłumaczenie"],["testy","Testy"]].forEach(function(f){var n=W.filter(function(x){return x.e===f[0]}).length;if(n)F.push([f[0],f[1],n])});
  else{var m={};W.forEach(function(x){var k=pjPlk(x.pl);if(k)m[k]=(m[k]||0)+1});Object.keys(m).sort(function(a,b){return m[b]-m[a]||a.localeCompare(b)}).forEach(function(k){F.push([k,k,m[k]])})}
  if(!F.some(function(f){return f[0]===PJS.f}))PJS.f="";
  if(!W.length){put(l,'<div class="twempty"><b>'+(d==="t"?"Na razie nikt nie prowadzi tu tłumaczenia":"Nie ma jeszcze ukończonych projektów")+'</b>'+(d==="t"?"Tłumaczysz grę? Załóż pierwszy projekt – pokażesz postępy i znajdziesz chętnych do testów.":"Gdy twórca ustawi etap „Gotowe”, projekt pojawi się tutaj.")+'</div>');return}
  var V=W.filter(function(x){return !PJS.f||(d==="t"?x.e:pjPlk(x.pl))===PJS.f}).sort(function(a,b){return PJS.s==="nowe"?new Date(b.c)-new Date(a.c):PJS.s==="az"?String(a.n).localeCompare(String(b.n),"pl"):new Date(b.k)-new Date(a.k)}),zo=V.length-PJS.n;
  put(l,'<div class="pjfil"><div class="pjfc">'+(F.length>2?F.map(function(f){return '<button type="button" class="pjch'+(PJS.f===f[0]?" on":"")+'" data-pjfil="'+esc(f[0])+'" aria-pressed="'+(PJS.f===f[0])+'">'+esc(f[1])+' '+f[2]+'</button>'}).join(""):'')+'</div>'+
      '<label class="pjso"><span class="twsr">Kolejność</span><select id="pjso">'+[["akt","Ostatnio aktualizowane"],["nowe","Najnowsze projekty"],["az","Nazwa A–Z"]].map(function(s){return '<option value="'+s[0]+'"'+(PJS.s===s[0]?" selected":"")+'>'+s[1]+'</option>'}).join("")+'</select></label></div>'+
    '<div class="pjtab"><div class="pjth" aria-hidden="true"><span>Projekt</span><span>'+(d==="t"?"Etap":"Wersja")+'</span><span title="Otwarte błędy">🐞</span><span title="Odpowiedzi">💬</span><span>Ostatnio</span></div>'+
    V.slice(0,PJS.n).map(function(x){var st=x.e!=="gotowe"?pjStoi(x.k):"",kd=ago(x.k);
      return '<a class="pjrw" href="'+x.u+'"><span class="pjrg">'+(x.img?'<img class="pjkf" src="'+esc(imgAbs(x.img))+'" alt="" loading="lazy">':pjKafel(x.n,""))+'<span class="pjrt"><b>'+esc(x.n)+'</b><span class="pjra">'+(x.pl?'<span class="pjpf">'+esc(pjPlk(x.pl))+'</span>':'')+'<span class="pjau">'+esc(x.a)+'</span>'+(x.dev?'<span class="devb">DEV</span>':'')+(st?'<span class="pjst">'+st+'</span>':'')+'<span class="pjtel">💬 '+x.od+' · '+kd+'</span></span></span></span>'+
        '<span class="pjre">'+(x.e==="trakcie"?'<span class="pjrp"><i class="pjbar"><i style="width:'+x.p+'%"></i></i><b>'+x.p+'%</b></span>':'<span class="pjet '+x.e+'">'+PJE[x.e]+'</span>'+(x.v?'<small>'+esc(x.v)+'</small>':''))+'</span>'+
        '<span class="pjrn'+(x.bl?" b":" z")+'" title="Otwarte błędy">'+x.bl+'</span><span class="pjrn'+(x.od?"":" z")+'" title="Odpowiedzi">'+x.od+'</span><span class="pjrd">'+kd+'</span></a>'}).join("")+
    (zo>0?'<button type="button" class="pjwi" data-act="pjwiecej">Pokaż więcej ('+zo+')</button>':'')+'</div>')}
function imgAbs(u){return /^(https?:|\/)/.test(u)?u:"/"+u}
document.addEventListener("change",function(e){if(e.target&&e.target.id==="pjso"){PJS.s=e.target.value;PJS.n=PJILE;pjRys()}});
// ---------- formularz: nowy projekt / aktualność i postęp / nowa wersja / edycja ----------
function pjPole(l,h,x){return '<div class="pjp1"'+(x||"")+'><div class="pjlb">'+l+'</div>'+h+'</div>'}
function pjForma(el,V,o){var T=o.tryb,N=T==="nowy",pg=null,GP0="Podpowiemy gry z katalogu. Jeśli Twojej tam nie ma, wpisz po prostu jej pełną nazwę.";
  function on(k){return el.querySelector('[data-p="'+k+'"]')}
  function grH(){if(V.gra||V.jest){var g=V.gra?gra(V.gra)||{n:V.nazwa}:null,n=g?g.n:V.nazwa;
      return '<div class="pjgs">'+(g&&g.img?'<img class="pjkf" src="'+esc(imgAbs(g.img))+'" alt="">':pjKafel(n,""))+'<b>'+esc(n)+'</b><button type="button" data-f="grx" aria-label="Zmień grę">✕</button></div>'}
    // (22.12, właściciel) jedno pole: wpisana nazwa od razu się liczy, gry z katalogu to tylko podpowiedź (było: trzeba było kliknąć „Wpisz własną nazwę”)
    return '<div class="twgpick"><input class="twin" data-p="szuk" type="text" maxlength="110" autocomplete="off" placeholder="Zacznij pisać nazwę gry…" aria-label="Nazwa gry" value="'+esc(V.nazwa||"")+'"><div class="twglist" hidden></div></div><p class="pjpd" data-b="gp" role="status">'+GP0+'</p>'}
  function etH(){return '<div class="pjfs" role="radiogroup" aria-label="Etap">'+Object.keys(PJE).map(function(k){return '<button type="button" class="pjfb '+k+(V.etap===k?" on":"")+'" role="radio" aria-checked="'+(V.etap===k)+'" data-et="'+k+'">'+PJE[k]+'</button>'}).join("")+'</div>'}
  function coH(){return '<div class="pjfs">'+Object.keys(PJCO).map(function(k){var a=V.co.indexOf(k)>=0;return '<button type="button" class="pjfb gotowe'+(a?" on":"")+'" aria-pressed="'+a+'" data-co="'+k+'">'+(a?"✓ ":"")+PJCO[k]+'</button>'}).join("")+'</div>'}
  function plH(){var l=PJPL.slice();if(V.plat&&l.indexOf(V.plat)<0)l.unshift(V.plat);return '<select class="twin" data-p="plat" aria-label="Platforma">'+l.map(function(p){return '<option'+(p===V.plat?" selected":"")+'>'+esc(p)+'</option>'}).join("")+'</select>'}
  // (22.12, właściciel) zdjęcia w opisie projektu i w aktualności – jak w zwykłym wpisie (do 4, galeria pod tekstem, też Ctrl+V); tylko autor (baza przyjmuje zdjęcia z jego folderu)
  if(!V.imgs)V.imgs=[];
  // te same ikonki co w zwykłym wpisie: zdjęcie, emoji, film YouTube (film tylko w opisie projektu)
  function tB(y){return '<div class="twfmtw pjtb">'+fmtBar()+kodBtn()+'<span class="pjfz">'+(o.foto?'<label class="twic twfile" title="Dodaj zrzuty ekranu (do 4) – możesz też wkleić przez Ctrl+V">'+CI.img+'<input type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="Dodaj zdjęcia (do 4)"></label>'+camBtn():'')+'<button type="button" class="twic twemo" data-act="emoji" title="Emoji" aria-label="Wstaw emoji" aria-haspopup="true">'+CI.emo+'</button>'+
    (y?'<button type="button" class="twic'+(V.yt?' on':'')+'" data-f="yt" title="Film YouTube" aria-label="Dodaj film YouTube" aria-expanded="'+!!V.yt+'">'+CI.yt+'</button>':'')+'</span></div>'}
  function imR(){var g=el.querySelector(".pjgal"),l=el.querySelector(".pjfz .twfile");if(!g)return;g.innerHTML=V.imgs.map(function(x,i){return '<span class="twth"><img src="'+esc(x.src)+'" alt="Zdjęcie '+(i+1)+'"><button type="button" data-f="imgx" data-id="'+i+'" aria-label="Usuń zdjęcie '+(i+1)+'">✕</button>'+zdjStrz(i,V.imgs.length)+'</span>'}).join("");g._z=function(){return [V.imgs,imR]};
    if(l){var f=V.imgs.length>=MAXZ;l.classList.toggle("off",f);l.querySelector("input").disabled=f}}
  el._add=o.foto?function(a){var m=MAXZ-V.imgs.length,g=el.querySelector(".pjgal"),za=a.length>m;if(!a.length||!g||g.querySelector(".twcnt"))return;err(za?"Najwyżej "+MAXZ+" zdjęcia.":"");a=a.slice(0,m);if(!a.length)return;
    g.insertAdjacentHTML("beforeend",'<span class="twcnt">Przygotowuję zdjęcia…</span>');
    a.reduce(function(p,f){return p.then(function(){return imgPrep(f).then(function(x){V.imgs.push(x)},function(e){err(esc(e.message))})})},Promise.resolve()).then(imR)}:null;
  el.onchange=function(e){var i=e.target;if(i.type==="file"){var a=[].slice.call(i.files||[]);i.value="";if(el._add)el._add(a)}};
  var pola={gra:pjPole("Gra",'<div data-b="gra">'+grH()+'</div>'),plat:pjPole("Platforma",plH(),' data-b="plat"'),etap:pjPole("Etap",'<div data-b="etap">'+etH()+'</div>',' data-b="et"'),
    proc:pjPole("Postęp",'<div class="pjsl"><input type="range" min="0" max="100" step="1" data-p="proc" aria-label="Postęp w procentach" value="'+V.proc+'"><b>'+V.proc+'%</b></div>',' data-b="proc"'),
    plik:'<div data-b="plik"><div class="pjf2">'+pjPole("Wersja",'<input class="twin" data-p="wer" maxlength="30" autocomplete="off" placeholder="np. 0.8" aria-label="Wersja" value="'+esc(V.wer)+'">')+pjPole('Link do pobrania <small>(Mega, Dysk Google…)</small>','<input class="twin" data-p="link" type="url" maxlength="500" autocomplete="off" placeholder="https://…" aria-label="Link do pobrania" value="'+esc(V.link)+'">')+'</div></div>',
    co:pjPole("Co tłumaczysz",'<div data-b="colist">'+coH()+'</div>',' data-b="co"'),
    opis:pjPole("Opis",''+tB(1)+'<textarea class="twin" data-p="opis" maxlength="10000" rows="5" aria-label="Opis projektu" placeholder="Co już działa?&#10;Co jeszcze zostało?&#10;Jak zainstalować albo jak można pomóc?">'+esc(V.opis||"")+'</textarea><input class="twin pjyt" data-p="yt" type="text" maxlength="200" autocomplete="off" placeholder="Link do filmu YouTube" aria-label="Link do filmu YouTube" value="'+esc(V.yt||"")+'"'+(V.yt?'':' hidden')+'><div class="twimgin pjgal"></div>'),
    txt:pjPole(T==="wersja"?'Co nowego w tej wersji <small>(opcjonalnie)</small>':'Aktualność <small>(opcjonalnie)</small>',tB()+'<textarea class="twin" data-p="txt" maxlength="3000" rows="4" aria-label="Aktualność" placeholder="'+(T==="wersja"?"Co poprawiłeś, co doszło?":"np. Skończyłem rozdział 3, zostały napisy końcowe")+'">'+esc(V.txt||"")+'</textarea><div class="twimgin pjgal"></div>'+(T==="wersja"?'':'<p class="pjpd">Obserwujący dostaną 🔔 tylko wtedy, gdy coś tu napiszesz, dodasz wersję albo ukończysz projekt.</p>'))};
  var uk={nowy:["gra","plat","etap","proc","plik","co","opis"],postep:["etap","proc","plik","txt"],wersja:["plik","txt"],edycja:["np","co","opis"]}[T];
  pola.np=function(){return '<div class="'+(V.gra?"":"pjf2")+'">'+(V.gra?"":pola.nazwa)+pola.plat+'</div>'};
  pola.nazwa=pjPole("Nazwa gry",'<input class="twin" data-p="nazwa" maxlength="110" autocomplete="off" aria-label="Nazwa gry" value="'+esc(V.nazwa||"")+'">');
  el.innerHTML=(o.tytul?'<h2>'+o.tytul+'</h2>':'')+(o.opis?'<p class="pjfo">'+o.opis+'</p>':'')+uk.map(function(k){return k==="np"?pola.np():pola[k]}).join("")+'<p class="twerr" hidden></p><div class="pjfk"><p>'+(N?'<span data-b="tyt"></span>':'')+'</p><button type="button" class="twsmall" data-f="nie">Anuluj</button><button type="button" class="twpub" data-f="tak">'+o.ok+'</button></div>';
  var er=el.querySelector(".twerr");
  function err(m){er.innerHTML=m;er.hidden=!m;if(m)er.scrollIntoView({block:"nearest"})}
  function nz(){return V.gra?(gra(V.gra)||{n:V.nazwa}).n:String(V.nazwa||"").replace(/\s+/g," ").trim()}
  function uklad(){var b=function(k){return el.querySelector('[data-b="'+k+'"]')},p=b("proc"),q=b("plik"),kt=!!V.kat;
    if(p)p.hidden=kt||V.etap!=="trakcie";if(q&&T!=="wersja")q.hidden=kt||V.etap==="trakcie";["et","co","plat"].forEach(function(k){var x=b(k);if(x)x.hidden=kt});
    var t=b("tyt");if(t)t.textContent=nz()?"Tytuł ułoży się sam: „"+nz()+" PL – projekt spolszczenia”":""}
  function czytaj(){var sz=on("szuk");if(sz)V.nazwa=sz.value;["nazwa","plat","wer","link","opis","txt","yt"].forEach(function(k){var x=on(k);if(x)V[k]=x.value});var s=on("proc");if(s){V.proc=+s.value;s.nextSibling.textContent=V.proc+"%"}if(o.zmiana)o.zmiana(V)}
  function grRys(fok){el.querySelector('[data-b="gra"]').innerHTML=grH();var s=on("szuk")||on("nazwa");if(s&&fok)s.focus({preventScroll:true});uklad()}
  // DEV / ADMIN przy grze z katalogu: projekt z katalogu (wersja i Pobierz z karty gry), jeśli to gra jego grupy; inaczej zwykły projekt twórcy
  function sprKat(){V.kat=false;err("");if(!V.gra||!pjMoge()||!sb)return Promise.resolve();var k=V.gra;
    return sb.functions.invoke("tawerna-projekt",{body:{gra:k}}).then(function(r){if(V.gra!==k)return;if(!r.error){V.kat=true;return}
      var st=r.error.context&&r.error.context.status;if(st===409)return r.error.context.json().catch(function(){return {}}).then(function(j){V.zajeta=j.id||1;err('Ta gra ma już temat projektu'+(j.id?' – <a href="/tawerna/?w='+(+j.id)+'">otwórz go</a>':'')+'.')})},function(){}).then(function(){if(V.gra===k)uklad()})}
  function wybierz(k){var g=gra(k);if(!g)return;V.gra=k;V.nazwa=g.n;V.zajeta=0;var p=String(g.pl||"").split(",")[0].trim();if(p==="PC Steam")p="PC";if(p){V.plat=p;var b=el.querySelector('[data-b="plat"]');if(b){var h=b.hidden;b.outerHTML=pjPole("Platforma",plH(),' data-b="plat"'+(h?" hidden":""))}}grRys();czytaj();return sprKat()}
  // wpisana dokładna nazwa gry z katalogu (na tej samej platformie) = ta gra, bez klikania w podpowiedź
  function dopasuj(){if(!N||V.gra||!on("szuk"))return Promise.resolve();return gryLoad().then(function(m){if(V.gra||!on("szuk"))return;var q=slug(V.nazwa||"").replace(/-/g," "),k=q&&Object.keys(m).find(function(x){var p=String(m[x].pl||"").split(",")[0].trim();return m[x].q===q&&(p===V.plat||p==="PC Steam"&&V.plat==="PC")});if(k)return wybierz(k)})}
  function szukaj(i){var l=i.nextSibling,q=slug(i.value).replace(/-/g," ").trim();var h=el.querySelector('[data-b="gp"]');if(q.length<2){l.hidden=true;if(h)h.textContent=GP0;return}
    gryLoad().then(function(m){if(!i.isConnected)return;if(slug(i.value).replace(/-/g," ").trim()!==q)return;var w=q.split(" "),a=[];for(var k in m)if(w.every(function(p){return m[k].q.indexOf(p)>=0}))a.push(m[k]);
      a.sort(function(A,B){return (A.q.indexOf(q)===0?0:1)-(B.q.indexOf(q)===0?0:1)||A.n.length-B.n.length});a=a.slice(0,8);
      if(h)h.textContent=a.length?"Jeśli to jedna z tych gier, wybierz ją z listy. Inaczej zostanie wpisana nazwa.":"Tej gry nie ma w katalogu – zostanie wpisana nazwa.";if(!a.length){l.hidden=true;l.innerHTML="";return}
      l.innerHTML=a.map(function(x){return '<button type="button" data-g="'+esc(x.k)+'">'+(x.img?'<img src="'+esc(imgAbs(x.img))+'" alt="" loading="lazy">':'')+'<span>'+esc(x.n)+(x.pl?' <small>· '+esc(pjPlk(x.pl))+'</small>':'')+'</span></button>'}).join("")+'<button type="button" data-f="wlasna"><span>✏️ Zostaw wpisaną nazwę: <b>'+esc(i.value.trim())+'</b></span></button>';l.hidden=false})}
  function blad(){var L=String(V.link||"").trim(),W=String(V.wer||"").trim();if(T==="nowy"&&V.zajeta)return "Ta gra ma już temat projektu.";
    if((N||T==="edycja")&&nz().length<2)return "Wpisz nazwę gry.";
    if(!V.kat&&L&&!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(:\d+)?([\/?#][^\s<>"'\\]*)?$/i.test(L))return "Link musi być pełnym adresem zaczynającym się od https://";
    if(!V.kat&&T==="wersja"&&(!W||!L))return "Podaj numer wersji i link do pobrania.";
    if(!V.kat&&V.etap==="gotowe"&&(!W||!L))return "Ukończony projekt musi mieć wersję i link do pobrania.";
    if(!V.kat&&(N||T==="edycja")&&!V.co.length)return "Zaznacz, co tłumaczysz.";
    if((N||T==="edycja")&&String(V.opis||"").trim().length<30)return "Napisz krótki opis projektu (co najmniej 30 znaków).";
    if(String(V.yt||"").trim()&&!ytId(V.yt))return "To nie wygląda na link do filmu YouTube.";
    if((T==="postep"||T==="wersja")&&V.imgs.length&&!String(V.txt||"").trim())return "Napisz też krótko, co widać na zdjęciach.";return ""}
  el.oninput=function(e){czytaj();if(e.target.getAttribute("data-p")==="szuk"){clearTimeout(pg);var i=e.target;pg=setTimeout(function(){szukaj(i)},80)}uklad();if(!er.hidden&&!V.zajeta)err("")};
  el.onkeydown=function(e){var t=e.target;if(t.getAttribute&&t.getAttribute("data-p")==="szuk"){var l=t.nextSibling,b=[].slice.call(l.querySelectorAll("button")),i=b.findIndex(function(x){return x.classList.contains("on")});
      if((e.key==="ArrowDown"||e.key==="ArrowUp")&&b.length){e.preventDefault();i=(i+(e.key==="ArrowDown"?1:-1)+b.length)%b.length;b.forEach(function(x,j){x.classList.toggle("on",j===i)})}
      else if(e.key==="Enter"){e.preventDefault();if(!l.hidden&&i>=0)b[i].click();else l.hidden=true}else if(e.key==="Escape"&&!l.hidden){e.stopPropagation();l.hidden=true}}};
  el.addEventListener("focusout",function(e){var t=e.target;if(t.getAttribute&&t.getAttribute("data-p")==="szuk")setTimeout(function(){if(t.isConnected&&document.activeElement!==t){t.nextSibling.hidden=true;dopasuj()}},180)});
  el.onclick=function(e){var b=e.target.closest("button");if(!b||!el.contains(b))return;if(b.hasAttribute("data-fmt")){e.preventDefault();e.stopPropagation();fmtDo(b);return}if(b.hasAttribute("data-zp")){e.stopPropagation();zdjKrok(b);return}var f=b.getAttribute("data-f"),g=b.getAttribute("data-g"),et=b.getAttribute("data-et"),co=b.getAttribute("data-co");e.stopPropagation();
    if(g){wybierz(g);return}
    if(et){V.etap=et;el.querySelector('[data-b="etap"]').innerHTML=etH();czytaj();uklad();err("");return}
    if(co){var i=V.co.indexOf(co);if(i>=0)V.co.splice(i,1);else V.co.push(co);el.querySelector('[data-b="colist"]').innerHTML=coH();czytaj();err("");return}
    if(f==="grx"){V.gra="";V.nazwa="";V.kat=false;V.zajeta=0;err("");grRys(true);czytaj();return}
    if(f==="wlasna"){b.closest(".twglist").hidden=true;return}
    if(f==="nie"){o.nie();return}
    if(f==="yt"){var yi=on("yt");yi.hidden=!yi.hidden;if(yi.hidden)yi.value="";czytaj();b.classList.toggle("on",!yi.hidden);b.setAttribute("aria-expanded",!yi.hidden);(yi.hidden?on("opis"):yi).focus();return}
    if(f==="imgx"){V.imgs.splice(+b.getAttribute("data-id"),1);imR();return}
    if(f==="tak"){czytaj();b.disabled=true;dopasuj().then(function(){if(V.zajeta){b.disabled=false;return}var m=blad();if(m){b.disabled=false;err(esc(m));return}if(el.querySelector(".pjgal .twcnt")){b.disabled=false;err("Zdjęcia jeszcze się przygotowują – spróbuj za chwilę.");return}err("");var t0=b.textContent,nw=V.imgs.filter(function(x){return !x.url}).length,k=0;b.textContent="Zapisuję…";
      return V.imgs.slice().reduce(function(p,x){return p.then(function(){if(x.url)return;b.textContent="Wgrywam zdjęcie "+(++k)+"/"+nw+"…";return imgUpload(x).then(function(u){x.url=u})})},Promise.resolve()).then(function(){b.textContent="Zapisuję…";return o.tak(V,nz(),V.imgs.map(function(x){return x.url}))}).catch(function(x){b.disabled=false;b.textContent=t0;err("Nie udało się: "+esc(plErr(x)))})})}};
  uklad();imR();if(N&&V.gra)gryLoad().then(function(){if(el.isConnected){grRys();sprKat()}})}
function pjDane(V,n){return {etap:V.etap,proc:V.proc,wer:String(V.wer||"").trim(),link:String(V.link||"").trim(),nazwa:n,plat:V.plat,co:V.co}}
function pjdKey(){var u=me();return "tw.pjf."+(u?u.id:"")}
function pjNowy(gk){if(!me()){login();return}var d=pjD();if(!d){S.pjnowy=true;if(gk)S.pjgra=gk;navTo("pjt");return}S.pjnowy=true;
  var el=$("pjform");if(!el)return;var V=store(pjdKey())||{gra:"",nazwa:"",plat:"PC",etap:"trakcie",proc:0,wer:"",link:"",co:["napisy"],opis:""};V.kat=false;V.zajeta=0;V.imgs=[];if(!Array.isArray(V.co))V.co=[];
  document.body.classList.add("pjfon");el.className="pjfm";var l=$("pjlist");if(l)l.hidden=true;
  pjForma(el,V,{tryb:"nowy",tytul:"📦 Załóż projekt",opis:"Projekt pojawi się od razu na liście. Wszystko możesz później zmienić. Naraz możesz prowadzić 2 nieukończone projekty.",ok:"Opublikuj projekt",foto:true,
    zmiana:function(v){if(!me())return;store(pjdKey(),v.gra||v.nazwa||v.opis||v.link||v.wer||v.yt?{yt:v.yt,gra:v.gra,nazwa:v.nazwa,plat:v.plat,etap:v.etap,proc:v.proc,wer:v.wer,link:v.link,co:v.co,opis:v.opis}:null)},
    nie:function(){store(pjdKey(),null);pjZamknij()},
    tak:function(v,n,zd){var row={rodzaj:"projekt",gra:v.gra||null,tytul:n.slice(0,110)+" PL – projekt spolszczenia",tresc:v.opis.trim(),yt:ytId(v.yt)||null,zdjecia:zd};if(!v.kat)row.pj=pjDane(v,n);
      return sb.from("tawerna_wpisy").insert(row).select().single().then(function(r){if(r.error)throw r.error;store(pjdKey(),null);S.pjnowy=false;document.body.classList.remove("pjfon");PJL_T=0;pmNowy(r.data);GRYTOP=null;odswiez();toast("Projekt opublikowany! 🎉");S.cameFromFeed=true;go(wUrl(r.data),true)})}});
  el.scrollIntoView({block:"start",behavior:"smooth"})}
function pjZamknij(){S.pjnowy=false;document.body.classList.remove("pjfon");var el=$("pjform"),l=$("pjlist");if(el){el.innerHTML="";el.className="";el.oninput=el.onclick=el.onkeydown=el.onchange=el._add=null}if(l)l.hidden=false}
// okienka autora w temacie projektu
function pjOkno(t){var w=S.wpis;if(!w||!w.pj||!sb)return;var p=w.pj,V={gra:w.gra||"",nazwa:p.nazwa,plat:p.plat,etap:p.etap,proc:+p.proc||0,wer:p.wer||"",link:p.link||"",co:(p.co||[]).slice(),opis:w.tresc,txt:"",yt:t==="edycja"&&w.yt?"https://youtu.be/"+w.yt:"",imgs:t==="edycja"?(w.zdjecia||[]).map(function(u){return {src:u,url:u}}):[]};
  if(t==="wersja"&&V.etap==="trakcie")V.etap="testy";
  var ed=t==="edycja",o=document.createElement("div");   // (22.12, właściciel) edycja w miejscu wpisu, na całą szerokość – jak zwykły wpis; okienko tylko dla krótkich zmian (postęp, wersja)
  if(ed){var st=document.querySelector("#wpis .pjed");if(st){st.querySelector("textarea").focus();return}o.className="pjed pjfm";o._w=w.id}
  else{o.className="twov pjov";o.innerHTML='<div class="twdlg pjfm" role="dialog" aria-modal="true" aria-label="Projekt"></div>'}
  function end(){document.removeEventListener("keydown",kd,true);emoClose();o.remove();var a=$("wpis");if(ed&&a)a.classList.remove("pjedtr")}function kd(e){if(e.key==="Escape"&&!document.querySelector(".twemop"))end()}
  if(ed){if(!pjWstaw(o))return}else{document.addEventListener("keydown",kd,true);document.body.appendChild(o)}
  pjForma(ed?o:o.firstChild,V,{tryb:t,tytul:{postep:"📝 Aktualność i postęp",wersja:"📦 Nowa wersja",edycja:""}[t],ok:"Zapisz",nie:end,foto:w.user_id===(me()||{}).id,
    opis:t==="wersja"&&p.etap==="trakcie"?"Projekt przejdzie na etap „Testy”.":t==="postep"&&p.etap!=="gotowe"?"Po ustawieniu „Gotowe” projekt sam przejdzie do działu „Projekty ukończone”.":"",
    tak:function(v,n,zd){var ch=t==="edycja"?{plat:v.plat,co:v.co}:{etap:v.etap,proc:v.proc,wer:v.wer.trim(),link:v.link.trim()};if(t==="edycja"&&!w.gra)ch.nazwa=n;if(t==="postep"&&v.etap==="trakcie"){delete ch.wer;delete ch.link}
      return sb.rpc("tawerna_projekt_zapisz",{p_id:w.id,p_pj:ch,p_tresc:t==="edycja"?v.opis.trim():null,p_nowosc:t==="edycja"?null:v.txt.trim()||null}).then(function(r){if(r.error)throw r.error;
        // zdjęcia i film zapisują się osobno: przy edycji w temacie, przy aktualności w nowej odpowiedzi; błąd zdjęć nie cofa zapisanego tekstu (i nie dodaje aktualności drugi raz)
        var q=t==="edycja"?(zd.join()!==(w.zdjecia||[]).join()||(ytId(v.yt)||null)!==(w.yt||null)?sb.from("tawerna_wpisy").update({zdjecia:zd,yt:ytId(v.yt)||null}).eq("id",w.id):null):zd.length&&r.data&&r.data.odp?sb.from("tawerna_odp").update({zdjecia:zd}).eq("id",r.data.odp):null;
        return q?q.then(function(x){if(x.error)r.zle=x.error;return r},function(x){r.zle=x;return r}):r}).then(function(r){end();PJL_T=0;var kon=p.etap!=="gotowe"&&r.data&&r.data.pj&&r.data.pj.etap==="gotowe";
        toast(kon?"Gratulacje! 🎉 Projekt jest teraz w „Projekty ukończone”.":t==="wersja"?"Nowa wersja dodana 📦":r.data&&r.data.odp?"Aktualność dodana – obserwujący dostaną 🔔.":"Zapisano zmiany.");if(r.zle)toast("Tekst zapisany, ale nie udało się dołączyć zdjęć lub filmu: "+plErr(r.zle),true);
        if(S.view==="watek"&&S.wid===w.id)renderThread()})}});
  if(ed){var ta=o.querySelector("textarea"),ros=function(){var y=window.scrollY;ta.style.height="auto";ta.style.height=Math.min(ta.scrollHeight+2,Math.max(280,Math.round(innerHeight*.8)))+"px";if(window.scrollY!==y)window.scrollTo(0,y)};
    ta.classList.add("twedta");ta.addEventListener("input",ros);ros();var a=$("wpis"),y=a.getBoundingClientRect().top;if(y<0||y>innerHeight*.5)a.scrollIntoView({block:"start",behavior:"smooth"});ta.focus({preventScroll:true})}}
// formularz edycji w ramce wpisu (treść wpisu schowana na czas edycji); przerysowanie wątku go nie kasuje – patrz drawThread
function pjWstaw(o){var a=$("wpis"),b=a&&a.querySelector(".twbody");if(!b)return false;a.classList.add("pjedtr");b.appendChild(o);return true}
// „Dodaj do katalogu” – zwykły formularz „Dodaj spolszczenie” wypełniony danymi projektu (szkic gp_adddraft, czyta go strona główna)
function pjKatalog(){var w=S.wpis,p=w&&w.pj;if(!p)return;var st=null;try{st=JSON.parse(localStorage.getItem("gp_adddraft")||"null")}catch(e){}
  var n=w.gra?graNazwa(w.gra):p.nazwa,inny=st&&st.f_game&&st.f_game!==n;
  (inny?dialog("Zastąpić rozpoczęte zgłoszenie?","W „Dodaj spolszczenie” masz niewysłany szkic: "+st.f_game+". Zastąpić go danymi tego projektu?",{ok:"Zastąp"}):Promise.resolve(true)).then(function(ok){if(!ok)return;
    var c=p.co||[],d=c.indexOf("dubbing")>=0;
    try{localStorage.setItem("gp_adddraft",JSON.stringify({f_game:n,f_link:p.link||"",f_link2:"",f_author:w.author||"",f_type:d?(c.indexOf("napisy")>=0?"Dubbing + napisy":"Dubbing"):"Napisy",f_status:PJE[p.etap],f_ver:p.wer||"",f_prog:String(p.proc||0),f_prem:"",f_platform:p.plat,f_genre:"",f_lore:"",f_gr:"",f_note:"Projekt w Tawernie: https://grypopolsku.pl"+wUrl(w),f_opis:"",f_img:"",f_steam:""}))}catch(e){}
    location.href="/#/dodaj"})}
// karta projektu twórcy (nad wpisem)
function pjCardT(w){var p=w.pj,g=w.gra?pjG(w.gra)||GH[w.gra]||null:null,n=g?g.n:p.nazwa,c=pjLicz(),u=me()||(MEC&&!G.ready?{id:MEC.u}:null),moj=!!u&&u.id===w.user_id,k="p:"+w.id,h=pjHost(p.link),mapl=p.link&&h&&p.etap!=="trakcie",
    os=S.odp.filter(function(o){return o.typ==="wydanie"||o.typ==="nowosc"}).map(function(o){return o.created_at}).concat(p.zm||[],w.created_at).sort(function(a,b){return new Date(b)-new Date(a)})[0],stoi=p.etap!=="gotowe"?pjStoi(os):"";
  var ty=w.gra?'<a href="/gra/'+encodeURIComponent(w.gra)+'/">'+esc(n)+'</a>':esc(n);
  return '<section class="pjc">'+(g&&g.img?'<a class="pjim" href="/gra/'+encodeURIComponent(w.gra)+'/"><img src="'+esc(imgAbs(g.img))+'" alt="" loading="lazy"></a>':'<span class="pjim">'+pjKafel(n,"duzy")+'</span>')+'<div class="pjci">'+
    '<div class="pjh">📦 Temat projektu <span class="n"><i class="pjdot">·</i> prowadzi <b>'+esc(w.author||"twórca")+'</b><span class="pjtw">TWÓRCA</span></span></div><h2>'+ty+'</h2>'+
    '<div class="pjr">'+(p.etap!=="trakcie"&&p.wer?'<span class="pjp">Wersja <b>'+esc(p.wer)+'</b></span>':'')+(p.etap==="trakcie"?'':'<span class="pjet '+p.etap+'">'+PJE[p.etap]+'</span>')+'<span class="pjp">'+esc(p.plat)+'</span><span class="pjp">'+(p.co||[]).map(function(x){return PJCO[x]||""}).join(", ")+'</span>'+
      '<button type="button" class="pjp bug'+(S.pjf==="otw"?" on":"")+'" data-pjf="otw" title="Pokaż otwarte błędy">🐞 Otwarte błędy: '+c.o+'</button>'+(c.n?'<button type="button" class="pjp ok'+(S.pjf==="nap"?" on":"")+'" data-pjf="nap" title="Pokaż naprawione">✅ Naprawione: '+c.n+'</button>':'')+(stoi?'<span class="pjp pjst">'+stoi+'</span>':'')+'</div>'+
    (p.etap==="trakcie"?'<div class="pjpt"><div><span>Postęp tłumaczenia</span><b>'+(+p.proc||0)+'%</b></div><i class="pjbar"><i style="width:'+(+p.proc||0)+'%"></i></i></div>':'')+
    '<div class="pjb">'+(mapl?'<a class="pob" href="'+esc(p.link)+'" target="_blank" rel="nofollow ugc noopener noreferrer">⬇ Pobierz'+(p.wer?" "+esc(p.wer):"")+' ↗</a>':'')+(moj?'':obsBtn(k))+(w.gra?'<a class="twsmall pjall" href="'+dzUrl(w.gra)+'" data-nav="g:'+esc(w.gra)+'">Wszystkie wpisy o grze</a>':'')+'</div></div>'+
    (moj||isMod()?'<div class="pjau2">'+(moj?'<button type="button" class="twpub" data-act="pjokno" data-t="postep">📝 Aktualność i postęp</button><button type="button" class="twsmall" data-act="pjokno" data-t="wersja">📦 Nowa wersja</button>':'')+'<button type="button" class="twsmall" data-act="pjokno" data-t="edycja">Edytuj projekt</button>'+(moj&&mapl?'<button type="button" class="twsmall" data-act="pjkat">Dodaj do katalogu</button>':'')+'</div>':'')+'</section>'}
// ---------- (2.01.2027) PROŚBY O SPOLSZCZENIA – dział „d:prosby” ----------
// Jedna gra na jedną platformę = jedna prośba (pilnuje baza), reszta graczy klika „Też czekam” = zwykły kciuk w górę (serca wpisu). Czeka = osoba, która prosi + kciuki.
// Kolumna pr wpisu: {nazwa, plat, k}; tytuł układa baza („Prośba o spolszczenie: …”). Lista: RPC tawerna_prosby (pamięć „tw.prl”). SQL: repo bota tawerna/prosby.sql.
// Czy spolszczenie już jest, sprawdzamy w katalogu po nazwie i platformie (proKat); 🔔 „jest już spolszczenie” wysyła funkcja Supabase „powiadomienia-ulubione”.
// Adres ?nowa=<nazwa> otwiera formularz z wpisaną nazwą (link z pustej wyszukiwarki katalogu).
var PROL=null,PROL_T=0,PROL_P=null,PROS={f:"",s:"czeka",n:PJILE,nowe:0},PROCH="";   // PROCH = karta prośby narysowana w wątku (podmiana tylko przy zmianie)
(function(){var c=store("tw.prl");if(!c||!Array.isArray(c.l))return;PROL=c.l;if(c.u!==(MEC&&MEC.u||""))PROL.forEach(function(x){x.m=false})})();
function proD(){return S.view==="feed"&&!S.tryb&&S.gra===PRO}
function proJa(){return (me()||{}).id||(!G.ready&&MEC&&MEC.u)||""}
function proIle(n){return n===1?"Czeka 1 osoba":pl(n,"","Czekają "+n+" osoby","Czeka "+n+" osób")}
function proKlucz(n,p){return slug(n)+"|"+slug(p)}
function proPlat(g,p){return String(g||"").split(",").some(function(x){x=x.trim();return x===p||x==="PC Steam"&&p==="PC"})}
// s: mamy = spolszczenie do pobrania, of = gra ma oficjalną polską wersję, tlum = w trakcie tłumaczenia / zapowiedziane
function proStan(g){return g.of?"of":/^(W trakcie|Zapowiedź)$/.test(g.st)?"tlum":"mamy"}
function proKat(n,p){if(!GRY)return null;var q=slug(n).replace(/-/g," "),o=null,W={mamy:3,of:2,tlum:1};if(!q)return null;
  for(var k in GRY){var g=GRY[k];if(g.q!==q||!proPlat(g.pl,p))continue;var s=proStan(g);if(!o||W[s]>W[o.s])o={k:k,s:s,img:g.img}}return o}
var PROSN={mamy:"✓ Mamy spolszczenie",of:"✓ Jest polska wersja",tlum:"🛠️ W trakcie tłumaczenia"};
function proSt(x){return x.s?'<span class="prst '+x.s+'">'+PROSN[x.s]+'</span>':""}
function proWiersz(r){var p=r.pr||{},k=proKat(p.nazwa,p.plat);return {id:r.id,u:wUrl(r),a:r.author||"Gracz",uid:r.user_id,dev:r.rola==="dev"||r.ranga==="DEV",n:p.nazwa||r.tytul,pl:p.plat||"",cz:1+(+r.serca||0),m:!!r.moje,od:+r.odpowiedzi||0,c:r.created_at,s:k?k.s:"",g:k?k.k:"",img:k?k.img:""}}
function proZapisz(){if(PROL)store("tw.prl",{u:proJa(),l:PROL.slice(0,150)})}
function proLaduj(swieze){if(!sb)return Promise.reject(new Error("Tawerna jest chwilowo niedostępna."));if(PROL_P)return PROL_P;if(!swieze&&PROL_T&&Date.now()-PROL_T<15000)return Promise.resolve(PROL);
  PROL_P=Promise.all([sb.rpc("tawerna_prosby"),gryLoad()]).then(function(a){PROL_P=null;if(a[0].error)throw a[0].error;PROL=(a[0].data||[]).map(proWiersz);PROL_T=Date.now();PROL.forEach(function(x){S.mojeS["w"+x.id]=x.m});proZapisz();return PROL},function(e){PROL_P=null;throw e});return PROL_P}
// prośba z wpisu (wątek, lista wpisów) w tej samej postaci co wiersz tabeli
function proZ(w){var z=(PROL||[]).find(function(x){return x.id===w.id})||{},p=w.pr||{},n=p.nazwa||z.n||String(w.tytul||"").replace(/^Prośba o spolszczenie: /,""),pt=p.plat||z.pl||"",k=proKat(n,pt);
  return {id:w.id,uid:w.user_id,n:n,pl:pt,cz:1+(+w.serca||0),m:!!(S.mojeS["w"+w.id]||w.moje_serce),s:k?k.s:GRY?"":z.s||"",g:k?k.k:GRY?"":z.g||"",img:k?k.img:GRY?"":z.img||""}}
function proBtn(x,l){var moja=!!x.uid&&x.uid===proJa(),on=moja||x.m;
  if(x.g&&x.s!=="tlum")return '<a class="prob jest" href="/gra/'+encodeURIComponent(x.g)+'/">Zobacz grę →</a>';
  return '<button type="button" class="prob'+(on?" on":"")+'" data-act="proczekam" data-id="'+x.id+'" data-n="'+x.cz+'"'+(l?' data-l="1"':'')+' aria-pressed="'+on+'"'+(moja?' disabled title="To Twoja prośba"':' title="'+(on?"Cofnij":"Też chcę zagrać w to po polsku")+'"')+'>'+proBtnW(moja,on,l?x.cz:0)+'</button>'}
function proBtnW(moja,on,n){return (on?IC.serceOn:IC.serce)+'<span>'+(moja?"Twoja prośba":on?"Czekasz":"Też czekam")+'</span>'+(n?'<b title="'+proIle(n)+'">'+n+'</b>':'')}   // n = liczba w przycisku (lista wpisów)
function proKlik(b){var u=me();if(!u){login();return}var id=+b.getAttribute("data-id"),on=b.getAttribute("aria-pressed")==="true",n0=+b.getAttribute("data-n")||1,nr=(S.kcNr=(S.kcNr||0)+1);S.kcO=S.kcO||{};S.kcO["w"+id]=nr;
  function rysuj(v,n){document.querySelectorAll('.prob[data-id="'+id+'"]').forEach(function(x){x.classList.toggle("on",v);x.setAttribute("aria-pressed",v);x.setAttribute("data-n",n);x.title=v?"Cofnij":"Też chcę zagrać w to po polsku";x.innerHTML=proBtnW(false,v,x.getAttribute("data-l")?n:0)});
    document.querySelectorAll('[data-proi="'+id+'"]').forEach(function(x){x.textContent=proIle(n)});document.querySelectorAll('[data-pron="'+id+'"]').forEach(function(x){x.textContent=n});
    S.mojeS["w"+id]=v;(PROL||[]).forEach(function(x){if(x.id===id){x.m=v;x.cz=n}});proZapisz();
    function set(x){x.serca=n-1;x.glosy=n-1;return x}if(S.wpis&&S.wpis.id===id)set(S.wpis);S.rows.forEach(function(x){if(x.id===id){set(x);x.moje_serce=v}});
    pmWpis(id,function(x,e,th){set(x);if(!th)x.moje_serce=v;e.s=(e.s||[]).filter(function(q){return q!=="w"+id});if(v)e.s.push("w"+id);return x});thZapisz()}
  rysuj(!on,Math.max(1,n0+(on?-1:1)));
  sb.rpc("tawerna_kciuk",{p_obiekt:"w",p_id:id,p_k:on?0:1}).then(function(r){if(r.error)throw r.error;if(S.kcO["w"+id]!==nr)return;rysuj(!on,1+(+r.data.g||0));
    if(!on)toast("Dopisano Cię do czekających. Dostaniesz 🔔, gdy spolszczenie pojawi się w katalogu.")}).catch(function(e){if(S.kcO["w"+id]===nr)rysuj(on,n0);toast("Nie udało się zapisać: "+plErr(e),true)})}
// ---- lista ----
function renderProsby(){var c=$("twc");if(!c)return;document.title=graNazwa(PRO)+" – Tawerna – GryPoPolsku.pl";
  c.innerHTML='<a class="twback" href="/tawerna/" data-nav="">← Wszystkie wpisy</a>'+gameHead(PRO,true)+szBox("twszm")+'<div class="twchips"><button type="button" class="twchip" data-nav="">Dla Ciebie</button><span id="twchdz" class="twchdz">'+dzChips()+'</span></div><div id="proform"></div><div id="prolist"></div>';
  var ch=c.querySelector(".twchips"),on=ch&&ch.querySelector(".twchip.on");if(on&&ch.scrollWidth>ch.clientWidth)ch.scrollLeft=Math.max(0,on.offsetLeft-ch.offsetLeft-(ch.clientWidth-on.offsetWidth)/2);
  if(!PROL)$("prolist").innerHTML='<div class="twsk"></div><div class="twsk"></div>';else proRys();
  if(S.pronowy)proNowa();
  proLaduj().then(function(){if(proD())proRys()},function(e){var l=$("prolist");if(l&&proD()&&!PROL)l.innerHTML='<div class="twempty"><b>Nie udało się wczytać próśb</b>'+esc(plErr(e))+'</div>'})}
function proRys(){var l=$("prolist");if(!l||!proD())return;var W=(PROL||[]).slice(),jest=function(x){return x.s==="mamy"||x.s==="of"},m={},F=[["","Wszystkie",W.length]],J=W.filter(jest).length;
  if(!W.length){put(l,'<div class="twempty"><b>Nie ma jeszcze żadnej prośby</b>Brakuje Ci spolszczenia do jakiejś gry? Kliknij „Poproś o spolszczenie”.</div>');return}
  W.forEach(function(x){var k=pjPlk(x.pl);m[k]=(m[k]||0)+1});var pk=Object.keys(m).sort(function(a,b){return m[b]-m[a]||a.localeCompare(b)});if(pk.length>1)pk.forEach(function(k){F.push([k,k,m[k]])});
  if(J)F.push(["jest","✓ Już są",J]);if(!F.some(function(f){return f[0]===PROS.f}))PROS.f="";
  // gotowe na końcu (chyba że wybrano „Już są”); świeżo dodana prośba na górze, żeby było ją widać
  var V=W.filter(function(x){return !PROS.f||(PROS.f==="jest"?jest(x):pjPlk(x.pl)===PROS.f)}).sort(function(a,b){return (b.id===PROS.nowe)-(a.id===PROS.nowe)||jest(a)-jest(b)||(PROS.s==="nowe"?0:PROS.s==="az"?String(a.n).localeCompare(String(b.n),"pl"):b.cz-a.cz)||new Date(b.c)-new Date(a.c)}),zo=V.length-PROS.n;
  put(l,'<div class="pjfil"><div class="pjfc">'+(F.length>1?F.map(function(f){return '<button type="button" class="pjch'+(PROS.f===f[0]?" on":"")+'" data-profil="'+esc(f[0])+'" aria-pressed="'+(PROS.f===f[0])+'">'+esc(f[1])+' '+f[2]+'</button>'}).join(""):'')+'</div>'+
      '<label class="pjso"><span class="twsr">Kolejność</span><select id="proso">'+[["czeka","Najbardziej wyczekiwane"],["nowe","Najnowsze"],["az","Nazwa A–Z"]].map(function(s){return '<option value="'+s[0]+'"'+(PROS.s===s[0]?" selected":"")+'>'+s[1]+'</option>'}).join("")+'</select></label></div>'+
    '<div class="pjtab protab"><div class="pjth" aria-hidden="true"><span>Gra</span><span title="Ile osób czeka">Czeka</span><span title="Odpowiedzi">💬</span><span></span></div>'+
    V.slice(0,PROS.n).map(function(x){return '<div class="pjrw'+(x.id===PROS.nowe?" nowa":"")+'" data-w="'+x.id+'"><div class="pjrg">'+(x.img?'<img class="pjkf" src="'+esc(imgAbs(x.img))+'" alt="" loading="lazy">':pjKafel(x.n,""))+
      '<span class="pjrt"><a class="prou" href="'+x.u+'">'+esc(x.n)+'</a><span class="pjra"><span class="pjpf">'+esc(pjPlk(x.pl))+'</span>'+(proSt(x)||'<span class="pjau">prosi '+esc(x.a)+' · '+ago(x.c).replace(/ /g,"\u00a0")+'</span>'+(x.dev?'<span class="devb">DEV</span>':''))+(x.od?'<span class="pjtel">💬 '+x.od+'</span>':'')+'</span></span></div>'+
      '<span class="prosl"><b data-pron="'+x.id+'" title="Tyle osób czeka">'+x.cz+'</b><small data-proi="'+x.id+'">'+proIle(x.cz)+'</small></span><span class="pjrn'+(x.od?"":" z")+'" title="Odpowiedzi">'+x.od+'</span>'+proBtn(x)+'</div>'}).join("")+
    (zo>0?'<button type="button" class="pjwi" data-act="prowiecej">Pokaż więcej ('+zo+')</button>':'')+'</div>')}
document.addEventListener("change",function(e){if(e.target&&e.target.id==="proso"){PROS.s=e.target.value;PROS.n=PJILE;proRys()}});
// ---- formularz: nowa prośba / edycja ----
function proForma(el,V,o){var pg=null,PL=PJPL.slice();if(V.pl&&PL.indexOf(V.pl)<0)PL.unshift(V.pl);
  el.innerHTML=(o.tytul?'<h2>'+o.tytul+'</h2><p class="pjfo">Prośbę zobaczą twórcy i inni gracze. To nie obietnica, że spolszczenie powstanie: każdy twórca sam wybiera, co tłumaczy.</p>':'')+
    (o.stala?'':'<div class="pjf2 prof2">'+pjPole("Gra",'<input class="twin" data-p="n" type="text" maxlength="100" autocomplete="off" placeholder="Wpisz pełną nazwę gry…" aria-label="Nazwa gry" value="'+esc(V.n)+'">')+
      pjPole("Platforma",'<select class="twin" data-p="p" aria-label="Platforma">'+PL.map(function(p){return '<option'+(p===V.pl?" selected":"")+'>'+esc(p)+'</option>'}).join("")+'</select>')+'</div><div class="propod" role="status"></div>')+
    pjPole('Kilka słów o grze <small>(opcjonalnie)</small>','<textarea class="twin" data-p="t" maxlength="1000" rows="3" aria-label="Kilka słów o grze" placeholder="Np. link do gry na Steamie, ile jest w niej tekstu albo dlaczego warto ją przetłumaczyć.">'+esc(V.t||"")+'</textarea>')+
    '<p class="twerr" hidden></p><div class="pjfk"><p></p><button type="button" class="twsmall" data-f="nie">Anuluj</button><button type="button" class="twpub" data-f="tak"></button></div>';
  var er=el.querySelector(".twerr"),pod=el.querySelector(".propod"),ok=el.querySelector('[data-f="tak"]');
  function on(k){return el.querySelector('[data-p="'+k+'"]')}
  function czytaj(){["n","p","t"].forEach(function(k){var x=on(k);if(x)V[k==="p"?"pl":k]=x.value});V.n=String(V.n||"").replace(/\s+/g," ").trim();if(o.zmiana)o.zmiana(V)}
  function err(m){er.innerHTML=m;er.hidden=!m;if(m)er.scrollIntoView({block:"nearest"})}
  // zanim powstanie nowa prośba: czy ta gra już jest na liście albo w katalogu (ta sama nazwa i platforma = nie dodajemy drugi raz)
  function blok(){if(o.stala||!V.n)return "";var k=proKlucz(V.n,V.pl),z=(PROL||[]).find(function(x){return x.id!==o.id&&proKlucz(x.n,x.pl)===k}),g=proKat(V.n,V.pl);
    if(g)return (g.s==="tlum"?"Ta gra jest już w trakcie tłumaczenia":g.s==="of"?"Ta gra ma już polską wersję":"To spolszczenie już mamy")+': <a href="/gra/'+encodeURIComponent(g.k)+'/">'+esc(gra(g.k).n)+'</a>';
    return z?'Ta gra jest już na liście. Kliknij przy niej „Też czekam”.':""}
  function podp(){if(!pod)return;var q=slug(V.n).replace(/-/g," ").trim();if(q.length<2){pod.innerHTML="";return}var w=q.split(" "),tr=function(n){var s=" "+slug(n).replace(/-/g," ");return w.every(function(x){return s.indexOf(x)>=0})},
      kol=function(f){return function(a,b){return (slug(f(a)).replace(/-/g," ").indexOf(q)===0?0:1)-(slug(f(b)).replace(/-/g," ").indexOf(q)===0?0:1)||f(a).length-f(b).length}},
      P=(PROL||[]).filter(function(x){return x.id!==o.id&&!(x.g&&x.s!=="tlum")&&tr(x.n)}).sort(kol(function(x){return x.n})).slice(0,3),K=[];
    if(GRY)for(var k in GRY)if(w.every(function(x){return GRY[k].q.indexOf(x)>=0}))K.push(GRY[k]);K=K.sort(kol(function(x){return x.n})).slice(0,4);
    pod.innerHTML=(P.length?'<div class="prog"><b>Ktoś już o to prosi</b>'+P.map(function(x){return '<div class="prow">'+pjKafel(x.n,"")+'<span><a href="'+x.u+'">'+esc(x.n)+'</a><small>'+esc(pjPlk(x.pl))+' · <span data-proi="'+x.id+'">'+proIle(x.cz)+'</span></small></span>'+proBtn(x)+'</div>'}).join("")+'</div>':'')+
      (K.length?'<div class="prog"><b>Mamy w katalogu</b>'+K.map(function(x){return '<a class="prow" href="/gra/'+encodeURIComponent(x.k)+'/">'+(x.img?'<img class="pjkf" src="'+esc(imgAbs(x.img))+'" alt="" loading="lazy">':pjKafel(x.n,""))+'<span><b>'+esc(x.n)+'</b><small>'+esc(pjPlk(x.pl))+' · '+PROSN[proStan(x)].replace(/^\S+ /,"")+'</small></span><i>Zobacz →</i></a>'}).join("")+'</div>':'')}
  function przycisk(){ok.textContent=me()||!G.ready&&maTok()?o.ok:"Zaloguj się i dodaj"}
  el._konto=przycisk;el._podp=function(){podp()};przycisk();
  el.oninput=function(e){czytaj();err("");if(e.target.getAttribute("data-p")!=="t"){clearTimeout(pg);pg=setTimeout(podp,120)}};
  el.onkeydown=function(e){if(e.key==="Enter"&&e.target.getAttribute&&e.target.getAttribute("data-p")==="n"){e.preventDefault();on("t").focus()}};
  el.onclick=function(e){var b=e.target.closest("[data-f]");if(!b)return;e.stopPropagation();if(b.getAttribute("data-f")==="nie"){o.nie();return}
    czytaj();if(!o.stala&&V.n.length<2){err("Wpisz nazwę gry.");on("n").focus();return}
    if(!me()){if(o.logowanie)o.logowanie(V);login();return}
    ok.disabled=true;ok.textContent="Zapisuję…";
    (o.stala?Promise.resolve():Promise.all([gryLoad(),proLaduj().catch(function(){})])).then(function(){var m=blok();if(m){podp();ok.disabled=false;przycisk();err(m);return}
      return o.tak(V)}).catch(function(x){ok.disabled=false;przycisk();err("Nie udało się: "+esc(plErr(x)))})};
  if(pod){podp();Promise.all([gryLoad(),proLaduj().catch(function(){})]).then(function(){if(el.isConnected)podp()})}}
function proNowa(){if(!proD()){S.pronowy=true;S.gra=PRO;S.tryb="";S.rodzaj="";S.roz=false;S.pjd="";S.view="feed";history.pushState({tw:1},"",feedUrl());route(true);return}
  var el=$("proform");if(!el)return;S.pronowy=true;var d=store("tw.prof")||{},naz=String(S.pronaz||"").replace(/\s+/g," ").trim().slice(0,100),V=naz&&naz!==d.n?{n:naz,pl:"PC",t:""}:{n:d.n||naz,pl:d.pl||"PC",t:d.t||""};
  document.body.classList.add("pjfon");el.className="pjfm proform";
  proForma(el,V,{tytul:"🙏 Poproś o spolszczenie",ok:"Dodaj prośbę",id:0,
    zmiana:function(v){store("tw.prof",v.n||v.t?{n:v.n,pl:v.pl,t:v.t}:null)},
    logowanie:function(v){store("tw.prof",{n:v.n,pl:v.pl,t:v.t});history.replaceState({tw:1},"",feedUrl()+"?nowa="+encodeURIComponent(v.n))},   // po zalogowaniu formularz wraca z tym, co było wpisane
    nie:proZamknij,
    tak:function(v){return sb.from("tawerna_wpisy").insert({gra:PRO,rodzaj:"dyskusja",tytul:("Prośba o spolszczenie: "+v.n).slice(0,150),tresc:String(v.t||"").trim(),pr:{nazwa:v.n,plat:v.pl}}).select().single().then(function(r){if(r.error)throw r.error;
      var x=r.data;pmNowy(x);GRYTOP=null;PROS.nowe=x.id;PROS.f="";PROS.n=PJILE;PROL=(PROL||[]).filter(function(y){return y.id!==x.id}).concat(proWiersz(x));proZapisz();proZamknij();proRys();
      toast("Prośba dodana 🙏 Dostaniesz 🔔, gdy spolszczenie pojawi się w katalogu.");var w=document.querySelector('.protab [data-w="'+x.id+'"]');if(w)w.scrollIntoView({block:"center",behavior:"smooth"})})}});
  el.scrollIntoView({block:"start",behavior:"smooth"});var i=el.querySelector('[data-p="n"]');if(i&&!V.n&&!matchMedia("(pointer:coarse)").matches)i.focus({preventScroll:true})}
function proZamknij(){S.pronowy=false;S.pronaz="";store("tw.prof",null);document.body.classList.remove("pjfon");if(/[?&]nowa=/.test(location.search))history.replaceState({tw:1},"",feedUrl());var el=$("proform");if(el){el.innerHTML="";el.className="";el.oninput=el.onclick=el.onkeydown=null}}
// ---- strona prośby ----
function proCard(w){var x=proZ(w),n=x.n;return '<section class="pjc prokar">'+(x.img?'<a class="pjim" href="/gra/'+encodeURIComponent(x.g)+'/"><img src="'+esc(imgAbs(x.img))+'" alt=""></a>':'<span class="pjim">'+pjKafel(n,"duzy")+'</span>')+'<div class="pjci">'+
    '<div class="pjh">🙏 Prośba o spolszczenie</div><h2>'+(x.g?'<a href="/gra/'+encodeURIComponent(x.g)+'/">'+esc(n)+'</a>':esc(n))+'</h2>'+
    '<div class="pjr"><span class="pjp">'+esc(x.pl)+'</span><span class="pjp" data-proi="'+x.id+'">'+proIle(x.cz)+'</span>'+proSt(x)+'</div>'+
    '<div class="pjb">'+proBtn(x)+'<a class="twsmall pjall" href="'+dzUrl(PRO)+'" data-nav="g:'+PRO+'">Wszystkie prośby</a></div></div></section>'}
function proEdytuj(){var w=S.wpis,a=$("wpis"),b=a&&a.querySelector(".twbody");if(!w||!w.pr||!b||b.querySelector(".pjed"))return;var el=document.createElement("div");el.className="pjfm pjed proform";el._w=w.id;
  proForma(el,{n:w.pr.nazwa,pl:w.pr.plat,t:w.tresc||""},{id:w.id,ok:"Zapisz",stala:!isMod()&&(+w.serca||0)>0,nie:function(){el.remove();a.classList.remove("pjedtr")},
    tak:function(v){return sb.from("tawerna_wpisy").update({tresc:String(v.t||"").trim(),pr:{nazwa:v.n,plat:v.pl}}).eq("id",w.id).select().single().then(function(r){if(r.error)throw r.error;el.remove();a.classList.remove("pjedtr");
      pmWpis(w.id,function(x){var y=wPam(r.data);y.moje_serce=x.moje_serce;return y});S.wpis=r.data;PROL_T=0;PROL=(PROL||[]).map(function(x){return x.id===w.id?Object.assign(proWiersz(r.data),{m:x.m}):x});proZapisz();document.title=r.data.tytul+" – Tawerna – GryPoPolsku.pl";history.replaceState({tw:1},"",wUrl(r.data));drawThread();toast("Zapisano zmiany.")})}});
  a.classList.add("pjedtr");b.appendChild(el);var t=el.querySelector("textarea");if(t)t.focus({preventScroll:true})}
// karta prośby na zwykłej liście wpisów: „Też czekam” zamiast kciuków
function proAkcja(w){var x=proZ(w);return proBtn(x,true)}
// ---------- wątek ----------
function renderThread(){var c=$("twc");if(!c)return;if(S.pjw!==S.wid){S.pjw=S.wid;S.pjf=""}var pre=$("twth"),keep=pre&&pre.getAttribute("data-pre")==="1"&&+document.body.getAttribute("data-w")===S.wid?pre.innerHTML:null;
  c.innerHTML='<a class="twback" href="'+feedUrl()+'" data-act="wstecz">← Tawerna</a><div id="twth">'+(keep?keep:'<div class="twsk" style="height:200px"></div><div class="twsk"></div>')+'</div>';
  var id=S.wid,tc=pm("tw.t","w"+id),tj=null;   // (2.12) wątek od razu z pamięci, baza w tle – przerysowanie tylko przy zmianie
  if(tc&&tc.wpis&&tc.wpis.id===id&&pmMoje(tc)){S.wpis=tc.wpis;S.odp=tc.odp||[];S.mojeG=tc.g||{};(tc.s||[]).forEach(function(x){S.mojeS[x]=true});document.title=S.wpis.tytul+" – Tawerna – GryPoPolsku.pl";drawThread();tj=thJson()}
  if(!sb)return;
  Promise.all([sb.from("tawerna_wpisy").select("*").eq("id",id).maybeSingle(),sb.from("tawerna_odp").select("*").eq("wpis_id",id).order("created_at",{ascending:true}).limit(1000),
    sb.rpc("tawerna_moje_glosy",{p_wpis:id}).then(function(r){return r},function(){return{data:[]}}),gryLoad()]).then(function(a){if(S.view!=="watek"||S.wid!==id)return;
    if(a[0].error)throw a[0].error;if(!a[0].data){$("twth").innerHTML='<div class="twempty"><b>Nie ma takiego wpisu</b>Mógł zostać usunięty przez autora albo moderatora.</div>';document.title="Tawerna – GryPoPolsku.pl";return}
    S.wpis=a[0].data;S.odp=a[1].data||[];S.mojeG={};(a[2].data||[]).forEach(function(g){S.mojeG[g.obiekt+g.obiekt_id]=g.glos});
    var want=wUrl(S.wpis);if(location.pathname!==want&&!/[?&]w=/.test(location.search))history.replaceState({tw:1},"",want+location.hash);
    document.title=S.wpis.tytul+" – Tawerna – GryPoPolsku.pl";
    return Promise.all([lvLoad([S.wpis.user_id].concat(S.odp.map(function(o){return o.user_id}))),mojeSerca("w",[id]),mojeSerca("o",S.odp.map(function(o){return o.id}))]).then(function(){if(!tj||tj!==thJson())drawThread();else{if(S.wpis.gra===PRO&&S.wpis.pr){var pc=document.querySelector("#twth .prokar"),ph=proCard(S.wpis);if(pc&&PROCH!==ph){PROCH=ph;pc.outerHTML=ph}return}var h=document.querySelector("#twth .twhg");if(h&&S.wpis.gra&&S.wpis.rodzaj!=="projekt"){var n=gameHead(S.wpis.gra,false);if(h.outerHTML!==n)h.outerHTML=n}}})}).catch(function(e){$("twth").innerHTML='<div class="twempty"><b>Nie udało się wczytać wpisu</b>'+esc(plErr(e))+'</div>'})}
// menu „⋯” z rzadziej używanymi przyciskami (Usuń, Zgłoś, Przypnij) – mniej przycisków pod każdą odpowiedzią, zwłaszcza na telefonie
function dd(items){return items?'<span class="twdd"><button type="button" class="twab" data-act="dd" aria-label="Więcej opcji" aria-expanded="false" title="Więcej">⋯</button><span class="twddm" hidden>'+items+'</span></span>':''}
function ddClose(except){document.querySelectorAll(".twddm").forEach(function(m){if(m!==except&&!m.hidden){m.hidden=true;var b=m.previousSibling;if(b)b.setAttribute("aria-expanded","false")}})}
function canEdit(x){var u=me();return !!u&&(x.user_id===u.id||isMod())}
function thJson(){var w=S.wpis||{},s=[];if(S.mojeS["w"+w.id])s.push("w"+w.id);(S.odp||[]).forEach(function(o){if(S.mojeS["o"+o.id])s.push("o"+o.id)});
  return JSON.stringify({u:me()?me().id:"",wpis:S.wpis,odp:S.odp,g:S.mojeG,s:s})}
function drawThread(){var w=S.wpis,t=$("twth");if(!w||!t)return;try{pm("tw.t","w"+w.id,JSON.parse(thJson()),25)}catch(e){}/* (2.12) do pamięci */var u=me(),mineW=u&&w.user_id===u.id,pj=w.rodzaj==="projekt",canSol=u&&!pj&&w.gra!==PRO&&(mineW||isMod()),pjMod=pj&&u&&(mineW||isMod());
  var top=[],kids={},byId={};S.odp.forEach(function(o){byId[o.id]=o});
  S.odp.forEach(function(o){var p=o.parent_id,guard=0;while(p&&byId[p]&&byId[p].parent_id&&guard++<20)p=byId[p].parent_id;if(p&&byId[p])(kids[p]=kids[p]||[]).push(o);else top.push(o)});
  var solO=w.rozwiazanie_id&&byId[w.rozwiazanie_id];if(solO)top=top.filter(function(o){return o!==solO});
  var topW=pj&&S.pjf?top.filter(pjOk):top;   // (15.12) filtr w temacie projektu (błędy / wydania)
  if(pj&&(S.pjf==="wyd"||S.pjf==="akt"))topW=topW.slice().reverse();   // (20.12, właściciel) zakładka „Wydania” od najnowszej wersji (reszta rozmowy – po kolei)
  function one(o,rep){var sol=o.id===w.rozwiazanie_id;
    return '<div class="twa'+(rep?" rep":"")+(o.typ==="wydanie"||o.typ==="nowosc"?" pjrel":o.typ==="blad"&&o.stan!=="otwarty"?" pjfx":"")+'" id="odp-'+o.id+'"><div class="twam">'+
      '<div class="twau">'+autor(o)+pjLab(o)+(o.trafne?'<span class="twtraf" title="ADMIN uznał to zgłoszenie za trafne">🏅 Trafne</span>':'')+'<span class="d">· '+ago(o.created_at)+'</span>'+(o.edited_at?'<span class="twed">(edytowano)</span>':'')+'</div>'+
      '<div class="twtx" data-tx="o'+o.id+'">'+fmt(o.tresc,kodOk(o),zdjOk(o.zdjecia))+'</div>'+galHtml(o.zdjecia,o.tresc)+   // (2.12) zdjęcia w odpowiedzi
      '<div class="twact">'+kcBtn("o",o,S.mojeG["o"+o.id])+'<button type="button" class="twab" data-act="odpodp" data-id="'+o.id+'">'+IC.odp+'Odpowiedz</button>'+
      (canSol?'<button type="button" class="twab'+(sol?" ok":"")+'" data-act="rozw" data-id="'+o.id+'">'+IC.ok+(sol?"Cofnij rozwiązanie":"To rozwiązanie")+'</button>':'')+
      dd((pjMod&&o.typ!=="wydanie"&&o.typ!=="nowosc"?(o.typ!=="blad"?'<button type="button" data-act="pjbl" data-s="otwarty" data-id="'+o.id+'">🐞 Oznacz jako błąd</button>':
        (o.stan!=="naprawiony"?'<button type="button" data-act="pjbl" data-s="naprawiony" data-id="'+o.id+'">✅ Naprawione w…</button>':'')+(o.stan!=="nieodtw"?'<button type="button" data-act="pjbl" data-s="nieodtw" data-id="'+o.id+'">🔁 Nie da się odtworzyć</button>':'')+
        (o.stan!=="otwarty"?'<button type="button" data-act="pjbl" data-s="otwarty" data-id="'+o.id+'">↩ Otwórz ponownie</button>':'')+'<button type="button" data-act="pjbl" data-s="" data-id="'+o.id+'">✕ To nie błąd</button>'):'')+
        (canEdit(o)?'<button type="button" data-act="edo" data-id="'+o.id+'">'+IC.ed+'Edytuj</button><button type="button" data-act="delo" data-id="'+o.id+'">'+IC.del+'Usuń</button>':pjMod?'<button type="button" data-act="delo" data-id="'+o.id+'">'+IC.del+'Usuń (Twój temat)</button>':'')+
      trBtn("o",o,u)+(u&&o.user_id!==u.id?'<button type="button" data-act="zglos" data-o="o" data-id="'+o.id+'">'+IC.flag+'Zgłoś</button>':''))+
      '</div><div id="rf-'+o.id+'"></div></div></div>'}
  // (30.12, właściciel) jak karty na stronie gry: odpowiedź = karta (.twog), a odpowiedzi na nią w ciemniejszym bloku w środku (.twod); to samo w scripts/tawerna.mjs
  function grp(o){var k=kids[o.id]||[];return '<div class="twog'+(o.typ==="wydanie"||o.typ==="nowosc"?" rel":"")+'">'+one(o,false)+(k.length?'<div class="twod">'+k.map(function(x){return one(x,true)}).join("")+'</div>':'')+'</div>'}
  var samo=!!solO&&!pj&&!top.length;   // wszystko pod rozwiązaniem – nagłówek „Odpowiedzi” nad nim, nie pusty pod spodem
  var g=w.gra?gra(w.gra):null,ped=t.querySelector(".pjed");   // (22.12) otwarta edycja projektu zostaje z wpisanym tekstem
  var pro=w.gra===PRO&&!!w.pr;t.innerHTML=(pro?PROCH=proCard(w):pj&&w.pj?pjCardT(w):pj&&w.gra?pjCard(w):w.gra?gameHead(w.gra,false):'')+'<article class="twp'+(w.przypiety?" pin":"")+'" id="wpis"><div class="twbody">'+
    '<div class="twmeta">'+(w.przypiety?'<span class="twpinl">'+IC.pin+(w.gra&&!w.przypiety_wszedzie?' Przypięte przy '+(/^news:/.test(w.gra)?"artykule":"grze"):' Przypięte')+'</span>':'')+(w.gra===PRO?'':'<span class="twrz r-'+esc(w.rodzaj)+'">'+esc(RZ[w.rodzaj]||w.rodzaj)+'</span>')+gaChip(w)+(w.rozwiazanie_id?'<span class="twok">✓ Rozwiązane</span>':'')+(w.trafne?'<span class="twtraf" title="ADMIN uznał to zgłoszenie za trafne">🏅 Trafne zgłoszenie</span>':'')+'</div>'+
    '<div class="twau">'+autor(w)+'<span class="d">· '+ago(w.created_at)+'</span>'+(w.edited_at?'<span class="twed">(edytowano)</span>':'')+'</div>'+
    (w.bez_tytulu||pro?'<h1 class="twsr">'+esc(w.tytul)+'</h1>':'<h1 data-tx="t">'+esc(w.tytul)+'</h1>')+(w.tresc?'<div class="twtx" data-tx="w">'+fmt(lkTekst(w),kodOk(w),zdjOk(w.zdjecia))+'</div>':'<div class="twtx" data-tx="w"></div>')+galHtml(w.zdjecia,w.tresc)+(w.yt?ytBox(w.yt):'')+lkBox(w)+
    '<div class="twact">'+(pro?'':kcBtn("w",w,S.mojeG["w"+w.id]))+zapBtn(w.id)+shBtn(wUrl(w),w.tytul)+
    (canEdit(w)?'<button type="button" class="twab" '+(w.pj?'data-act="pjokno" data-t="edycja"':pro?'data-act="proedytuj"':'data-act="edw"')+'>'+IC.ed+'Edytuj</button>':'')+
    dd((canEdit(w)&&!(pro&&+w.serca>0&&!isMod())?'<button type="button" data-act="delw">'+IC.del+'Usuń wpis</button>':'')+
    (isMod()?(w.przypiety?'<button type="button" data-act="pin" data-p="0">'+IC.pin+'Odepnij</button>'+(w.gra?(w.przypiety_wszedzie?'<button type="button" data-act="pin" data-p="1">'+IC.pin+'Tylko przy '+(/^news:/.test(w.gra)?"artykule":"grze")+'</button>':'<button type="button" data-act="pin" data-p="2">'+IC.pin+'Przypnij też na głównej</button>'):''):
      w.gra?'<button type="button" data-act="pin" data-p="1">'+IC.pin+'Przypnij przy '+(/^news:/.test(w.gra)?"artykule":"grze")+'</button><button type="button" data-act="pin" data-p="2">'+IC.pin+'Przypnij przy '+(/^news:/.test(w.gra)?"artykule":"grze")+' i na głównej</button>':
      '<button type="button" data-act="pin" data-p="2">'+IC.pin+'Przypnij na górze</button>'):'')+   // (2.12) przypinanie przy grze albo wszędzie
    trBtn("w",w,u)+(u&&!mineW?'<button type="button" data-act="zglos" data-o="w" data-id="'+w.id+'">'+IC.flag+'Zgłoś</button>':''))+'</div></div></article>'+
    '<div id="twrf0" class="twrf twbox twrfx"></div>'+   // (2.12) pole odpowiedzi jak na X: od razu pod wpisem, nad odpowiedziami
    (samo?'<div class="twbox twans" id="odpowiedzi"><h3>Odpowiedzi ('+S.odp.length+')</h3></div>':'')+(solO?'<div class="twbox twsolbox" id="rozwiazanie"><div class="twsolh">'+IC.ok+'Rozwiązanie · ta odpowiedź pomogła</div>'+grp(solO)+'</div>':'')+
    (samo?'':'<div class="twbox twans" id="odpowiedzi"><h3>Odpowiedzi ('+S.odp.length+')</h3>'+(pj?pjChips():'')+(mineW&&!w.rozwiazanie_id&&S.odp.length&&w.rodzaj==="pomoc"?'<p style="margin:6px 0 0">Któraś odpowiedź pomogła? Kliknij przy niej <b style="color:var(--ok)">✓ To rozwiązanie</b> – inni od razu ją zobaczą.</p>':'')+
    topW.map(grp).join("")+(pj&&S.pjf&&!topW.length?'<p class="pjnic">Nic tu jeszcze nie ma.</p>':'')+'</div>');
  if(ped&&ped._w===w.id)pjWstaw(ped);
  replyForm($("twrf0"),null);
  var h=location.hash.match(/^#odp-(\d+)$/);if(h){var el=$("odp-"+h[1]);if(el){el.scrollIntoView({block:"center"});el.classList.add("hl")}}else if(location.hash==="#odpowiedzi"){var o=$("odpowiedzi");if(o)o.scrollIntoView()}}
function replyForm(box,parent){if(!box)return;var u=me();
  if(!parent&&box.id==="twrf0")return replyFormX(box);
  if(parent&&(u||czekaSesja()))return replyFormX(box,parent);   // (2.12) odpowiedź na odpowiedź – ten sam wygląd, wysuwa się
  if(!u){box.innerHTML='<div class="twlog"><p>Zaloguj się, żeby odpowiedzieć.</p><button type="button" class="twpub" data-act="zaloguj">Zaloguj się</button></div>';return}
  var k="tw.r."+u.id+"."+S.wid+"."+(parent||0),d=store(k)||"";
  box.innerHTML='<textarea class="twin" maxlength="10000" placeholder="'+(parent?"Twoja odpowiedź…":"Napisz odpowiedź…")+'" aria-label="Odpowiedź">'+esc(d)+'</textarea><p class="twerr" hidden></p><div class="twrow"><button type="button" class="twic twemo" data-act="emoji" title="Emoji" aria-label="Wstaw emoji" aria-haspopup="true" style="margin-right:auto">'+CI.emo+'</button>'+(parent?'<button type="button" class="twsmall" data-act="rfx">Anuluj</button>':'')+'<button type="button" class="twpub" data-act="wyslij" data-p="'+(parent||"")+'">Odpowiedz</button></div>';
  var ta=box.querySelector("textarea");ta.oninput=function(){store(k,ta.value.trim()?ta.value:null)};if(parent)ta.focus()}
// (2.12) jak na X: jedna linijka „Napisz odpowiedź…” ze zdjęciem i przyciskiem; po kliknięciu rozwija się (do kogo, emoji, większe pole)
function replyFormX(box,parent){var cp=me()?null:cpPam(),u=me()||(cp?{id:cp.u}:null),w=S.wpis||{};   // (16.12) przed sprawdzeniem sesji – pole z pamięci (tw.cp), nie „Zaloguj się”
  if(!u&&czekaSesja()){box.innerHTML='<div class="twrfx-r"><span class="twrfx-zal">Sprawdzam logowanie…</span><span class="twpub" style="visibility:hidden" aria-hidden="true">Zaloguj się</span></div>';return}
  if(!u){box.innerHTML='<div class="twrfx-r"><span class="twrfx-zal">Zaloguj się, żeby odpowiedzieć.</span><button type="button" class="twpub" data-act="zaloguj">Zaloguj się</button></div>';return}
  var k="tw.r."+u.id+"."+S.wid+"."+(parent||0),d=store(k)||"",nick=cp?cp.n||"":G.nick?G.nick():"",a=cp?cp.a||null:G.avatar?G.avatar():null,
    komu=parent?((S.odp||[]).find(function(o){return o.id===parent})||{}).author:w.author,dis=d.trim()?'':' disabled';
  if(parent)box.className="twrf twbox twrfx twrfx-z";
  box.innerHTML='<div class="twrfx-r">'+av(a,nick)+'<div class="twrfx-p"><div class="twrfx-k"><span>Odpowiadasz <b>'+esc(komu||"autorowi")+'</b></span></div>'+
    '<textarea class="twin" rows="1" maxlength="10000" placeholder="'+(parent?"Twoja odpowiedź…":"Napisz odpowiedź…")+'" aria-label="Odpowiedź">'+esc(d)+'</textarea><div class="twimgin twrfi"></div></div>'+
    (parent?'':'<button type="button" class="twpub twrfx-b" data-act="wyslij" data-p=""'+dis+'>Odpowiedz</button>')+'</div><p class="twerr" hidden></p>'+
    '<div class="twrfx-t"><div class="twrow"><span class="twrfx-ik"><label class="twic twfile twrfz" title="Zdjęcia (do 4)">'+CI.img+'<input type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="Dodaj zdjęcia"></label>'+camBtn()+
      '<button type="button" class="twic twemo" data-act="emoji" title="Emoji" aria-label="Wstaw emoji" aria-haspopup="true">'+CI.emo+'</button>'+kodBtn()+(w.rodzaj==="projekt"?fmtBar():'')+'</span>'+
    (!parent&&w.rodzaj==="projekt"&&w.user_id!==u.id?'<button type="button" class="twsmall twbug" data-act="bugtg" aria-pressed="false" title="Zaznacz, jeśli zgłaszasz błąd w spolszczeniu – autor oznaczy go jako naprawiony">🐞 Zgłaszam błąd</button>':'')+
    (parent?'<button type="button" class="twsmall" data-act="rfx">Anuluj</button>':'')+
    '<button type="button" class="twpub" data-act="wyslij" data-p="'+(parent||"")+'"'+dis+'>Odpowiedz</button></div></div>';
  var ta=box.querySelector("textarea"),bt=box.querySelectorAll('[data-act="wyslij"]');
  function rosnij(){var h0=ta.offsetHeight;ta.style.height="auto";var h=Math.min(Math.max(ta.scrollHeight+2,box.classList.contains("on")?72:0),400);ta.style.height=h0+"px";void ta.offsetHeight;ta.style.height=h+"px"}   // płynnie z obecnej wysokości
  box._imgs=[];var fi=box.querySelector(".twrfz input"),gal=box.querySelector(".twrfi"),er=box.querySelector(".twerr");
  function stan(){var ok=!!ta.value.trim()||box._imgs.length>0;bt.forEach(function(b){b.disabled=!ok})}
  // (2.12) zdjęcia w odpowiedzi jak na X – do 4, zmniejszane w przeglądarce (imgPrep), wgrywane przy wysyłaniu
  box._paint=function(){gal.innerHTML=box._imgs.map(function(x,i){return '<span class="twth"><img src="'+x.src+'" alt="Zdjęcie '+(i+1)+'"><button type="button" data-act="rimgx" data-id="'+i+'" aria-label="Usuń zdjęcie">✕</button>'+zdjStrz(i,box._imgs.length)+'</span>'}).join("");gal._z=function(){return [box._imgs,box._paint]};
    var l=box.querySelector(".twrfz");l.classList.toggle("off",box._imgs.length>=MAXZ);fi.disabled=box._imgs.length>=MAXZ;stan()};
  fi.onchange=function(){var a=[].slice.call(fi.files||[]);fi.value="";box._add(a)};
  box._add=function(a){var miejsce=MAXZ-box._imgs.length;if(!a.length)return;box.classList.add("on");
    if(a.length>miejsce){er.textContent="Najwyżej "+MAXZ+" zdjęcia w jednej odpowiedzi.";er.hidden=false;a=a.slice(0,miejsce)}else er.hidden=true;
    gal.insertAdjacentHTML("beforeend",'<span class="twcnt">Przygotowuję zdjęcia…</span>');
    a.reduce(function(p,f){return p.then(function(){return imgPrep(f).then(function(x){box._imgs.push(x)},function(e2){er.textContent=e2.message;er.hidden=false})})},Promise.resolve()).then(box._paint)};
  ta.oninput=function(){store(k,ta.value.trim()?ta.value:null);stan();rosnij()};
  ta.onfocus=function(){if(!box.classList.contains("on")){box.classList.add("on");rosnij()}};
  // (2.12) klik obok pustego pola – zwija się jak pole nowego wpisu (odpowiedź pod odpowiedzią – chowa się jak „Anuluj”)
  box.addEventListener("focusout",function(){setTimeout(function(){if(!box.isConnected||box.contains(document.activeElement)||document.querySelector(".twemop,.twov"))return;
    if(ta.value.trim()||box._imgs.length)return;
    if(parent){box.classList.add("zw");setTimeout(function(){if(box.isConnected&&!ta.value.trim()){box.innerHTML="";box.className=""}},220);return}
    if(box.classList.contains("on")){box.classList.remove("on");rosnij();er.hidden=true}},160)});
  if(parent){requestAnimationFrame(function(){requestAnimationFrame(function(){box.classList.add("on");rosnij();ta.focus()})})}   // wysuwa się jak pole nowego wpisu
  else if(d){box.classList.add("on");rosnij()}}
// (2.12) Ctrl+V ze zdjęciem (Lightshot, Print Screen, „Kopiuj obraz”) – jak na X: w polu odpowiedzi i w polu nowego wpisu
document.addEventListener("paste",function(e){var t=e.target;if(!t||!t.closest)return;var cd=e.clipboardData;if(!cd)return;
  var pl=[].slice.call(cd.files||[]).filter(function(f){return /^image\//.test(f.type)});
  if(!pl.length)pl=[].slice.call(cd.items||[]).filter(function(i){return i.kind==="file"&&/^image\//.test(i.type)}).map(function(i){return i.getAsFile()}).filter(Boolean);
  if(!pl.length)return;
  pl=pl.map(function(f,i){return f.name&&f.name!=="image.png"?f:new File([f],"zrzut-"+(i+1)+"."+((f.type.split("/")[1])||"png"),{type:f.type})});
  if(t.id==="twczt"){e.preventDefault();czFoto(pl[0]);return}   // (3.12) zdjęcie wklejone w czacie
  var rb=t.closest(".twrfx");if(rb&&rb._add){e.preventDefault();rb._add(pl);return}
  var pb=t.closest(".pjfm");if(pb&&pb._add){e.preventDefault();pb._add(pl);return}   // (22.12) formularz projektu
  var eb=t.closest("[data-tx]");if(eb&&eb._add){e.preventDefault();eb._add(pl);return}   // (23.12) edycja wpisu / odpowiedzi
  if(t.closest("#twbox")){e.preventDefault();compOpen();imgsAdd(pl)}});
function sendReply(btn){var box=btn.closest(".twrf")||btn.closest("[id^=rf-]"),ta=box.querySelector("textarea"),e=box.querySelector(".twerr"),p=+btn.getAttribute("data-p")||null,v=ta.value.trim(),im=(box._imgs||[]).slice();
  if(!v&&!im.length){e.textContent="Wpisz treść odpowiedzi albo dodaj zdjęcie.";e.hidden=false;return}var u=me();if(!u){login();return}
  btn.disabled=true;btn.textContent="Wysyłam…";
  // najpierw zdjęcia (funkcja „tawerna-zdjecie” → R2), potem odpowiedź z ich adresami
  im.reduce(function(pr,x,i){return pr.then(function(){if(x.url)return;btn.textContent="Wgrywam zdjęcie "+(i+1)+"/"+im.length+"…";return imgUpload(x).then(function(url){x.url=url})})},Promise.resolve()).then(function(){btn.textContent="Wysyłam…";
  var row={wpis_id:S.wid,parent_id:p,tresc:v,zdjecia:im.map(function(x){return x.url})};if(box.querySelector(".twbug.on"))row.typ="blad";   // (15.12) zgłoszenie błędu w temacie projektu
  return sb.from("tawerna_odp").insert(row).select().single()}).then(function(r){if(r.error)throw r.error;
    store("tw.r."+u.id+"."+S.wid+"."+(p||0),null);S.odp.push(r.data);S.wpis.odpowiedzi=S.odp.length;var sw=S.wpis;pmWpis(sw.id,function(x){x.odpowiedzi=sw.odpowiedzi;x._kt=ktZ(S.odp);return x});lvLoad([u.id]).then(function(){drawThread();var el=$("odp-"+r.data.id);if(el){el.scrollIntoView({block:"center",behavior:"smooth"});el.classList.add("hl")}})
  }).catch(function(x){btn.disabled=false;btn.textContent="Odpowiedz";
    // (2.12) odpowiedź, na którą odpowiadasz, została w międzyczasie usunięta (np. autor ją poprawił, usuwając i pisząc od nowa):
    // tekst przenosimy do pola na górze, wątek wczytujemy na nowo
    if(p&&/parent_id_fkey|foreign key/i.test(String(x&&x.message||x))){store("tw.r."+u.id+"."+S.wid+".0",v);store("tw.r."+u.id+"."+S.wid+"."+p,null);
      toast("Ta odpowiedź została przed chwilą usunięta albo zmieniona. Twój tekst jest w polu na górze – możesz wysłać go jeszcze raz.",true);renderThread();return}
    e.textContent="Nie udało się wysłać: "+plErr(x);e.hidden=false})}

// ---------- okienko (zamiast okienek przeglądarki) ----------
function dialog(title,text,opts){return new Promise(function(res){var o=document.createElement("div");o.className="twov";
  o.innerHTML='<div class="twdlg" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h3>'+esc(title)+'</h3>'+(text?'<p>'+esc(text)+'</p>':'')+(opts.input?'<textarea class="twin" maxlength="500" placeholder="'+esc(opts.input)+'" style="min-height:80px"></textarea>':'')+'<div class="twrow"><button type="button" class="twsmall" data-k="0">Anuluj</button><button type="button" class="twpub" data-k="1">'+esc(opts.ok||"OK")+'</button></div></div>';
  function end(v){document.removeEventListener("keydown",kd);o.remove();res(v)}function kd(e){if(e.key==="Escape")end(null)}
  o.onclick=function(e){if(e.target===o)end(null);var k=e.target.closest("[data-k]");if(!k)return;if(k.getAttribute("data-k")==="1"){var ta=o.querySelector("textarea");end(ta?ta.value:true)}else end(null)};
  document.addEventListener("keydown",kd);document.body.appendChild(o);var f=o.querySelector("textarea")||o.querySelector("[data-k='1']");f.focus()})}

// (10.12) ADMIN: nowy dział / edycja działu (ikona, nazwa, opis, schowanie) – adres działu = nazwa bez polskich znaków
function dzForm(k){if(!isAdmin())return;var d=k?gra(k):null,o=document.createElement("div");o.className="twov";
  o.innerHTML='<div class="twdlg twdzdlg" role="dialog" aria-modal="true" aria-label="'+(d?"Edytuj dział":"Nowy dział")+'"><h3>'+(d?"Edytuj dział":"Nowy dział")+'</h3>'+
    '<div class="twdzr"><label class="twdzf twdzfi">Ikona<input class="twin" id="dzi" maxlength="8" value="'+esc(d?d.ik:"💬")+'"></label><label class="twdzf">Nazwa<input class="twin" id="dzn" maxlength="40" value="'+esc(d?d.n:"")+'" placeholder="np. Darmowe gry"></label></div>'+
    '<label class="twdzf">Opis – widać go w nagłówku działu<textarea class="twin" id="dzo" maxlength="300" rows="3" placeholder="O czym się tu pisze?">'+esc(d?d.opis:"")+'</textarea></label>'+
    (d&&d.wirt?'':d?'<label class="twdzch"><input type="checkbox" id="dzu"> Schowaj dział (znika z menu, wpisy zostają)</label>':'<p class="twdza" id="dza"></p>')+
    '<p class="twerr" id="dze" hidden></p><div class="twrow"><button type="button" class="twsmall" data-k="0">Anuluj</button><button type="button" class="twpub" data-k="1">'+(d?"Zapisz":"Utwórz dział")+'</button></div></div>';
  function end(){document.removeEventListener("keydown",kd);o.remove()}function kd(e){if(e.key==="Escape")end()}
  function adr(){return slug($("dzn").value).slice(0,40).replace(/-+$/,"")}
  function err(m){var e=$("dze");e.textContent=m;e.hidden=false}
  o.oninput=function(){var a=$("dza");if(a)a.textContent=adr()?"Adres: grypopolsku.pl/tawerna/d/"+adr()+"/":""};
  o.onclick=function(e){if(e.target===o){end();return}var b=e.target.closest("[data-k]");if(!b)return;if(b.getAttribute("data-k")!=="1"){end();return}
    var n=$("dzn").value.replace(/\s+/g," ").trim(),ik=$("dzi").value.trim()||"💬",op=$("dzo").value.replace(/\s+/g," ").trim(),s2=d?d.slug:adr();
    if(n.length<2)return err("Nazwa musi mieć co najmniej 2 znaki.");if(!s2||s2.length<2)return err("Nazwa musi mieć litery albo cyfry.");if(!d&&DZ&&DZ["d:"+s2])return err("Dział o takim adresie już jest.");
    var row={nazwa:n,ikona:ik.slice(0,8),opis:op.slice(0,300)};if(d&&d.wirt)row.slug=d.slug;else if(d)row.ukryty=!!($("dzu")&&$("dzu").checked);else{row.slug=s2;row.kolejnosc=(DZL.length+1)*10}
    b.disabled=true;(d&&d.wirt?sb.from("tawerna_dzialy").upsert(row,{onConflict:"slug"}):d?sb.from("tawerna_dzialy").update(row).eq("slug",d.slug):sb.from("tawerna_dzialy").insert(row)).then(function(r){if(r.error)throw r.error;end();
      return dzLoad().then(function(){renderLeft();toast(d?"Zapisano dział „"+n+"”.":"Dział „"+n+"” gotowy.");if(!d)navTo("g:d:"+s2);else if(S.view==="feed"&&dzTen()===k)dzOdswiez()})})
      .catch(function(e2){b.disabled=false;err("Nie udało się: "+plErr(e2))})};
  document.addEventListener("keydown",kd);document.body.appendChild(o);var u0=$("dzu");if(u0&&d&&d.ukryty)u0.checked=true;$("dzn").focus();o.oninput()}

// ---------- edycja / usuwanie / rozwiązanie / przypięcie / zgłoszenie ----------
function editInline(kind,id){var x=kind==="w"?S.wpis:S.odp.find(function(o){return o.id===id});if(!x)return;var el=document.querySelector('[data-tx="'+(kind==="w"?"w":"o"+id)+'"]');if(!el)return;
  var h=kind==="w"?document.querySelector('[data-tx="t"]'):null,moje=x.user_id===(me()||{}).id,ILE=kind==="w"?MAXW:MAXZ;
  // (5.12) przy edycji wpisu (z tytułem) można też zmienić rodzaj – np. Dyskusja → Zapowiedzi
  var rzr=h&&!(x.rodzaj==="projekt"&&!isMod())?'<div class="twrow twedrz" role="radiogroup" aria-label="Rodzaj wpisu" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">'+rzKeys(true).map(function(k){return '<button type="button" class="twrb r-'+k+(x.rodzaj===k?" on":"")+'" role="radio" aria-checked="'+(x.rodzaj===k)+'" data-edrz="'+k+'" title="'+esc(RZD[k])+'">'+RZ[k]+'</button>'}).join("")+'</div>':'';
  el.innerHTML=rzr+(h?'<input class="twin t" maxlength="150" value="'+esc(x.tytul)+'" aria-label="Tytuł" style="margin-bottom:8px">':'')+(S.wpis&&S.wpis.rodzaj==="projekt"?'<div class="twfmtw">'+fmtBar()+'</div>':'')+'<textarea class="twin" maxlength="10000" aria-label="Treść">'+esc(x.tresc)+'</textarea><div class="twimgin twedim"></div><p class="twerr" hidden></p>'+
    // (23.12) te same ikonki co w polu odpowiedzi: zdjęcia i aparat (tylko autor – baza przyjmuje zdjęcia wyłącznie z jego folderu) + emoji
    '<div class="twrow twedb"><span class="twedik">'+(moje?'<label class="twic twfile" title="Zdjęcia (do '+ILE+')">'+CI.img+'<input type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="Dodaj zdjęcia"></label>'+camBtn():'')+
    '<button type="button" class="twic twemo" data-act="emoji" title="Emoji" aria-label="Wstaw emoji" aria-haspopup="true">'+CI.emo+'</button>'+kodBtn()+'</span><button type="button" class="twsmall" data-act="edx">Anuluj</button><button type="button" class="twpub" data-act="edsave" data-k="'+kind+'" data-id="'+id+'">Zapisz</button></div>';
  el.style.whiteSpace="normal";if(h)h.style.display="none";
  // zdjęcia przy edycji: obecne jako miniatury z ✕, nowe zmniejszane od razu i wgrywane przy „Zapisz”
  var ga=el.nextElementSibling;if(ga&&ga.classList.contains("twgal"))ga.style.display="none";
  el._imgs=(x.zdjecia||[]).map(function(u){return {src:u,url:u}});var im=el.querySelector(".twedim"),fi=el.querySelector(".twedik .twfile input"),er=el.querySelector(".twerr");
  el._paint=function(){im.innerHTML=el._imgs.map(function(z,i){return '<span class="twth"><img src="'+esc(z.src)+'" alt="Zdjęcie '+(i+1)+'"><button type="button" data-edim="'+i+'" aria-label="Usuń zdjęcie '+(i+1)+'">✕</button>'+zdjStrz(i,el._imgs.length)+zdjBtn(i)+'</span>'}).join("")+zdjInfo(el._imgs);im._z=function(){return [el._imgs,el._paint]};zdjStan(el);if(fi){fi.disabled=el._imgs.length>=ILE;fi.parentNode.classList.toggle("off",fi.disabled)}};
  el._add=moje?function(a){var m=ILE-el._imgs.length;if(!a.length||im.querySelector(".twcnt"))return;er.hidden=a.length<=m;if(a.length>m)er.textContent="Najwyżej "+ILE+(ILE>4?" zdjęć.":" zdjęcia.");a=a.slice(0,m);if(!a.length)return;
    im.insertAdjacentHTML("beforeend",'<span class="twcnt">Przygotowuję zdjęcia…</span>');
    a.reduce(function(p,f){return p.then(function(){return imgPrep(f).then(function(z){el._imgs.push(z)},function(e2){er.textContent=e2.message;er.hidden=false})})},Promise.resolve()).then(el._paint)}:null;
  if(fi)fi.onchange=function(){var a=[].slice.call(fi.files||[]);fi.value="";el._add(a)};
  el._paint();
  el.onclick=function(ev){var ix=ev.target.closest&&ev.target.closest("[data-edim]");if(ix){ev.preventDefault();if(!im.querySelector(".twcnt")){el._imgs.splice(+ix.getAttribute("data-edim"),1);zdjUsun(eta,+ix.getAttribute("data-edim"));el._paint()}return}
    var r=ev.target.closest&&ev.target.closest("[data-edrz]");if(!r)return;el.querySelectorAll("[data-edrz]").forEach(function(q){var on=q===r;q.classList.toggle("on",on);q.setAttribute("aria-checked",on)})};
  // (15.12) pole edycji od razu na całą treść (bez rozciągania), rośnie przy pisaniu; powyżej ~80% ekranu przewijane
  var eta=el.querySelector("textarea");function edGrow(){var y=window.scrollY;eta.style.height="auto";eta.style.height=Math.min(eta.scrollHeight+2,Math.max(240,Math.round(innerHeight*.8)))+"px";if(window.scrollY!==y)window.scrollTo(0,y)}
  eta.classList.add("twedta");eta.addEventListener("input",function(){edGrow();zdjStan(el)});edGrow();eta.focus({preventScroll:true})}
function editSave(b){var kind=b.getAttribute("data-k"),id=+b.getAttribute("data-id"),el=b.closest("[data-tx]"),ta=el.querySelector("textarea"),ti=el.querySelector("input.t"),e=el.querySelector(".twerr"),im=(el._imgs||[]).slice(),x0=(kind==="w"?S.wpis:S.odp.find(function(o){return o.id===id}))||{};
  if(el.querySelector(".twedim .twcnt"))return;   // zdjęcia jeszcze się przygotowują
  var upd={tresc:ta.value.trim()},rzb=el.querySelector("[data-edrz].on"),rzOld=kind==="w"&&S.wpis?S.wpis.rodzaj:null;if(rzb&&RZ[rzb.getAttribute("data-edrz")])upd.rodzaj=rzb.getAttribute("data-edrz");
  if(ti){upd.tytul=ti.value.trim();if(upd.tytul.length<3){e.textContent="Tytuł musi mieć co najmniej 3 znaki.";e.hidden=false;return}}
  else if(!upd.tresc&&!im.length){e.textContent="Odpowiedź nie może być pusta.";e.hidden=false;return}
  b.disabled=true;b.textContent="Zapisuję…";
  im.reduce(function(p,z,i){return p.then(function(){if(z.url)return;b.textContent="Wgrywam zdjęcie "+(i+1)+"/"+im.length+"…";return imgUpload(z).then(function(u){z.url=u})})},Promise.resolve()).then(function(){b.textContent="Zapisuję…";
  var zd=im.map(function(z){return z.url});if(JSON.stringify(zd)!==JSON.stringify(x0.zdjecia||[]))upd.zdjecia=zd;
  return sb.from(kind==="w"?"tawerna_wpisy":"tawerna_odp").update(upd).eq("id",id).select().single()}).then(function(r){if(r.error)throw r.error;
    if(kind==="w"){pmWpis(id,function(x){var y=wPam(r.data);y.moj_glos=x.moj_glos;y.moje_serce=x.moje_serce;return y});S.wpis=r.data;document.title=r.data.tytul+" – Tawerna – GryPoPolsku.pl";history.replaceState({tw:1},"",wUrl(r.data));
      if(upd.rodzaj&&upd.rodzaj!==rzOld)try{sb.functions.invoke("tawerna-discord",{body:{popraw:id}}).catch(function(){})}catch(z){}}   // nowy rodzaj także na Discordzie
    else{var i=S.odp.findIndex(function(o){return o.id===id});if(i>=0)S.odp[i]=r.data}
    drawThread();toast("Zapisano zmiany.")}).catch(function(x){b.disabled=false;b.textContent="Zapisz";e.textContent="Nie udało się zapisać: "+plErr(x);e.hidden=false})}
function delOne(kind,id){dialog(kind==="w"?"Usunąć ten wpis?":"Usunąć tę odpowiedź?",kind==="w"?"Razem z wpisem znikną wszystkie odpowiedzi. Tego nie da się cofnąć.":"Tego nie da się cofnąć.",{ok:"Usuń"}).then(function(ok){if(!ok)return;
  sb.from(kind==="w"?"tawerna_wpisy":"tawerna_odp").delete().eq("id",id).then(function(r){if(r.error)throw r.error;
    if(kind==="w"){(S.usun=S.usun||{})[id]=1;pmWpis(id,function(){return null});if(S.wpis&&S.wpis.user_id===(me()||{}).id)pfLicz(-1);toast("Wpis usunięty.");GRYTOP=null;PJL_T=0;var wp=S.wpis;if(PJL)PJL=PJL.filter(function(x){return x.id!==id});if(PROL){PROL=PROL.filter(function(x){return x.id!==id});proZapisz()}go(wp&&wp.gra===PRO?dzUrl(PRO):wp&&wp.rodzaj==="projekt"?pjUrl(wp.pj&&wp.pj.etap!=="gotowe"?"t":"g"):"/tawerna/",true)}else{var us={};us[id]=1;for(var zm=true;zm;){zm=false;S.odp.forEach(function(o){if(!us[o.id]&&us[o.parent_id]){us[o.id]=1;zm=true}})}   // (22.12) baza usuwa całą gałąź, także głębsze odpowiedzi
      S.odp=S.odp.filter(function(o){return !us[o.id]});if(us[S.wpis.rozwiazanie_id])S.wpis.rozwiazanie_id=null;S.wpis.odpowiedzi=S.odp.length;var sw=S.wpis;pmWpis(sw.id,function(x){x.odpowiedzi=sw.odpowiedzi;x._kt=ktZ(S.odp);x.rozwiazanie_id=sw.rozwiazanie_id;return x});drawThread();toast("Odpowiedź usunięta.")}
  }).catch(function(e){toast("Nie udało się usunąć: "+plErr(e),true)})})}
// (20.12) 🏅 „Trafne zgłoszenie” – ADMIN / moderator nagradza wpis lub odpowiedź (+10 pkt, 🔔, licznik zgłoszeń; RPC tawerna_trafne)
function trBtn(k,x,u){return isMod()&&u&&x.user_id&&x.user_id!==u.id&&x.rola!=="bot"?'<button type="button" data-act="trafne" data-o="'+k+'" data-id="'+x.id+'">'+(x.trafne?'↩ Cofnij „Trafne zgłoszenie”':'🏅 Trafne zgłoszenie (+10 pkt)')+'</button><a href="/#/moderacja/gracz/'+esc(x.user_id)+'">'+li("zgl")+'Karta gracza</a>':''}
function trafne(k,id){var x=k==="w"?S.wpis:S.odp.find(function(o){return o.id===id});if(!x||!sb)return;var on=!x.trafne;
  sb.rpc("tawerna_trafne",{p_obiekt:k,p_id:id,p_on:on}).then(function(r){if(r.error)throw r.error;x.trafne=r.data||null;if(k==="w")pmWpis(id,function(y){y.trafne=x.trafne;return y});drawThread();
    toast(on?"🏅 Nagrodzone: autor dostał +10 pkt i powiadomienie.":"Cofnięto „Trafne zgłoszenie” (punkty zabrane).")}).catch(function(e){toast("Nie udało się: "+plErr(e),true)})}
function setSol(id){var w=S.wpis,nv=w.rozwiazanie_id===id?null:id;
  sb.rpc("tawerna_rozwiazanie",{p_wpis:w.id,p_odp:nv}).then(function(r){if(r.error)throw r.error;w.rozwiazanie_id=nv;var so=nv&&S.odp.find(function(o){return o.id===nv});pmWpis(w.id,function(x,e,th){x.rozwiazanie_id=nv;if(!th&&so){e.sol=e.sol||{};e.sol[nv]={id:so.id,user_id:so.user_id,author:so.author,rola:so.rola,ranga:so.ranga,tresc:so.tresc}}return x});drawThread();toast(nv?"Oznaczono jako rozwiązanie ✓":"Cofnięto rozwiązanie.");if(nv){var el=$("odp-"+nv);if(el)el.scrollIntoView({block:"center",behavior:"smooth"})}}).catch(function(e){toast("Nie udało się: "+plErr(e),true)})}
// (2.12) tryb: 0 = odepnij, 1 = tylko przy grze/artykule, 2 = przy grze i na głównej (wpis bez gry: zawsze na głównej)
function pin(tryb){var w=S.wpis,tak=tryb>0,wsz=tryb===2;sb.rpc("tawerna_przypnij",{p_wpis:w.id,p_tak:tak,p_wszedzie:wsz}).then(function(r){if(r.error)throw r.error;w.przypiety=tak;w.przypiety_wszedzie=tak&&wsz;pmWpis(w.id,function(x){x.przypiety=tak;x.przypiety_wszedzie=tak&&wsz;return x});drawThread();
  toast(!tak?"Wpis odpięty.":!w.gra||wsz?"Wpis przypięty na górze Tawerny"+(w.gra?" i przy "+(/^news:/.test(w.gra)?"artykule.":"grze."):"."):"Wpis przypięty na górze przy "+(/^news:/.test(w.gra)?"artykule.":"grze."))}).catch(function(e){toast("Nie udało się: "+plErr(e),true)})}
function przyp(w){return !!w.przypiety&&(!!graD()||!w.gra||w.przypiety_wszedzie!==false)}   // lista z bazy liczy to sama; wpisy z innych widoków (profil, obserwowane) – tu
function zglos(o,id){dialog("Zgłoś moderatorom","Napisz krótko, co jest nie tak (np. piractwo, spam, obrażanie). Zgłoszenie widzą tylko ADMIN i moderatorzy.",{ok:"Wyślij zgłoszenie",input:"Powód (opcjonalnie)"}).then(function(v){if(v===null)return;
  sb.rpc("tawerna_zglos",{p_obiekt:o,p_id:id,p_powod:String(v||"")}).then(function(r){if(r.error)throw r.error;toast("Dzięki! Moderatorzy rzucą okiem.")}).catch(function(e){toast("Nie udało się wysłać: "+plErr(e),true)})})}
function shClose(){var p=document.querySelector(".twshp");if(p)p.remove()}
function udost(btn){var u=btn.getAttribute("data-u"),t=btn.getAttribute("data-t")||"Tawerna – GryPoPolsku.pl",full=location.origin+u;
  if(document.querySelector(".twshp")){shClose();return}
  if(navigator.share&&matchMedia("(pointer:coarse)").matches){navigator.share({title:t,url:full}).catch(function(){});return}
  var e=encodeURIComponent,L=[["X","https://x.com/intent/post?text="+e(t)+"&url="+e(full)],["Facebook","https://www.facebook.com/sharer/sharer.php?u="+e(full)],["WhatsApp","https://wa.me/?text="+e(t+" "+full)],["Reddit","https://www.reddit.com/submit?url="+e(full)+"&title="+e(t)]];
  var p=document.createElement("div");p.className="twshp";p.setAttribute("role","menu");
  p.innerHTML='<button type="button" role="menuitem" data-sh="kopiuj">'+IC.link+'Kopiuj link <small>(np. na Discorda)</small></button>'+L.map(function(x){return '<a role="menuitem" href="'+x[1]+'" target="_blank" rel="noopener">'+IC.udost+'Udostępnij na '+x[0]+'</a>'}).join("");
  document.body.appendChild(p);var r=btn.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight,x=Math.max(8,Math.min(r.left,document.documentElement.clientWidth-w-8)),y=r.bottom+6;
  if(y+h>window.innerHeight-8&&r.top-h-6>8)y=r.top-h-6;p.style.left=(x+window.pageXOffset)+"px";p.style.top=(y+window.pageYOffset)+"px";
  p.addEventListener("click",function(ev){var k=ev.target.closest("[data-sh]");if(k){kopiuj(u)}setTimeout(shClose,0)})}
document.addEventListener("mousedown",function(e){if(e.target.closest&&!e.target.closest(".twshp,.twsh"))shClose()},true);
addEventListener("resize",shClose);
function kopiuj(u){var full=location.origin+u;function ok(){toast("Skopiowano link do wpisu.")}
  if(navigator.share&&matchMedia("(max-width:760px)").matches){navigator.share({url:full}).catch(function(){});return}
  if(navigator.clipboard)navigator.clipboard.writeText(full).then(ok,function(){toast(full)});else toast(full)}

// ---------- nawigacja bez przeładowania ----------
// (22.12) „Wstecz” z wpisu po „Pokaż więcej wpisów”: lista wraca w całości i w tym samym miejscu (wcześniej zostawało pierwsze 20 wpisów)
function go(url,push){if(OKP!==/^\/okazje(\/|$|\?|#)/.test(url)){location.href=url;return}
  if(push&&S.view==="feed"&&S.rows.length>ILE&&S.tryb!=="czas"&&!pjD())S.snap={u:feedUrl(),kto:(me()||{}).id||"",rows:S.rows,od:S.od,k:S.koniec};if(push)history.pushState({tw:1},"",url);readUrl();route(true)}
function route(scroll){shell();hdrPri();var szi=$("twsz");if(szi&&document.activeElement!==szi){szi.value=S.view==="feed"&&S.tryb==="szukaj"?S.q||"":"";var szx=szi.parentNode.querySelector(".twszx");if(szx)szx.hidden=!szi.value}if(S.view==="watek"){if(scroll)window.scrollTo(0,0);renderThread()}   /* (2.12) najpierw na górę, potem wątek – z pamięci rysuje się od razu i sam przewija do #odp-… z powiadomienia */else{document.title=(S.gra?graNazwa(S.gra)+" – ":"")+"Tawerna – GryPoPolsku.pl";renderFeed();if(scroll){var c=$("tw");if(c&&window.pageYOffset>c.offsetTop)window.scrollTo(0,Math.max(0,c.offsetTop-12))}}var f=$("twfab");if(f){f.style.display=S.view==="feed"?"":"none";f.setAttribute("aria-label",pjD()?"Załóż projekt":proD()?"Poproś o spolszczenie":"Napisz wpis")}if(!pjD()&&!(proD()&&S.pronowy))document.body.classList.remove("pjfon")}
function navTo(spec){S.ptab="w";S.pjd="";if(spec!=="pjt"&&spec!=="pjg")S.pjnowy=false;S.pronowy=false;S.pronaz="";PROS.nowe=0;PROS.f="";PROS.n=PJILE;PJS.f="";PJS.n=PJILE;if(/^g:/.test(spec)&&pjZk(spec.slice(2)))spec="pj"+pjZk(spec.slice(2));if(spec==="roz"){S.roz=!S.roz;S.tryb=""}else if(spec==="rozall"){S.roz=true;S.gra="";S.rodzaj="";S.tryb=""}else if(spec==="rall"){S.rodzaj="";S.tryb=""}else if(spec==="pjt"||spec==="pjg"){S.pjd=spec.slice(2);S.rodzaj="";S.gra="";S.tryb="";S.roz=false}else if(spec.indexOf("p:")===0){S.tryb="osoba";S.prof=spec.slice(2);S.rodzaj="";S.gra=""}else if(spec===""){S.rodzaj="";S.gra="";S.tryb="";S.roz=false}else if(TRYB[spec]){S.tryb=spec;S.rodzaj="";S.gra="";S.roz=false}else if(spec.indexOf("r:")===0){S.rodzaj=spec.slice(2);S.tryb="";S.gra=graD()}else if(spec.indexOf("g:")===0){S.gra=spec.slice(2);S.tryb="";S.rodzaj="";S.roz=false;if(S.gra==="d:darmowe-gry"){S.gra="d:okazje";S.okd=1}}
  S.view="feed";S.comp=false;var fu=feedUrl();if(OKP!==/^\/okazje\//.test(fu)){location.href=fu+(S.okd&&S.okd!==1?"":S.okd?"#za-darmo":"");return}history.pushState({tw:1},"",fu);route(true)}

document.addEventListener("click",function(e){var t=e.target;if(!t.closest||!$("tw"))return;
  if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey){return}
  var yt=t.closest(".twyt");if(yt&&!yt.querySelector("iframe")){e.preventDefault();e.stopPropagation();var f=document.createElement("iframe");f.src="https://www.youtube-nocookie.com/embed/"+yt.getAttribute("data-yt")+"?autoplay=1&rel=0";f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.setAttribute("allowfullscreen","");f.title="Film YouTube";yt.innerHTML="";yt.appendChild(f);return}
  var zpb=t.closest("[data-zp]");if(zpb){e.preventDefault();e.stopPropagation();zdjKrok(zpb);return}
  var zwb=t.closest("[data-zw]");if(zwb){e.preventDefault();e.stopPropagation();zdjWstaw(zwb);return}
  var gi=t.closest(".twgi");if(gi){e.preventDefault();e.stopPropagation();galOpen(gi);return}
  // zdjęcie w czacie – to samo okienko co zdjęcia we wpisach (strzałki = pozostałe zdjęcia z tej rozmowy)
  var ci=t.closest(".twczmi");if(ci){e.preventDefault();e.stopPropagation();var cw=[].slice.call((ci.closest(".twczp")||document).querySelectorAll(".twczmi"));lbOpen(cw.map(function(x){return x.href}),Math.max(0,cw.indexOf(ci)));return}
  var hs=t.closest("[data-tag]");if(hs&&hs.closest("#tw")){e.preventDefault();e.stopPropagation();szIdz("#"+hs.getAttribute("data-tag"),true);window.scrollTo(0,0);return}
  var nav=t.closest("[data-nav]");if(nav&&nav.closest("#tw,.twfab,#twbn,#twczp")){e.preventDefault();e.stopPropagation();var ns=nav.getAttribute("data-nav");
    // widoki tylko dla zalogowanych: o logowaniu decydujemy przy kliknięciu (kafelki rysują się, zanim wróci sesja)
    if(TRYB[ns]&&ns!=="czas"&&ns!=="szukaj"&&!me()&&!czekaSesja()){login();return}navTo(ns);return}
  var ptb=t.closest("[data-ptab]");if(ptb){S.ptab=ptb.getAttribute("data-ptab");history.replaceState({tw:1},"",feedUrl());document.querySelectorAll("[data-ptab]").forEach(function(b){b.classList.toggle("on",b===ptb)});$("twlist").innerHTML='<div class="twsk"></div>';profList();return}
  var srt=t.closest("[data-sort]");if(srt){S.sort=srt.getAttribute("data-sort");store("tw.sort",S.sort==="gorace"||S.sort==="bez"?null:S.sort);history.replaceState({tw:1},"",feedUrl());renderFeed();return}
  var rz=t.closest("[data-rz]");if(rz){S.rz=rz.getAttribute("data-rz");S.rzSet=true;document.querySelectorAll("[data-rz]").forEach(function(b){var on=b===rz;b.classList.toggle("on",on);b.setAttribute("aria-checked",on)});var d=store(dKey())||{};d.rz=S.rz;store(dKey(),d);var rb=document.querySelector(".twrzb");if(rb){rb.className="twic twrzb r-"+S.rz;rb.querySelector("span").textContent=RZ[S.rz]}return}
  var gko=t.closest("[data-gko]");if(gko){var kk=gko.getAttribute("data-gko");if(ME.obs.indexOf(kk)<0)toggleObs(kk);else toast(jestDz(kk)?"Już obserwujesz ten dział.":"Już obserwujesz tę grę.");return}
  var gk=t.closest("[data-gk]");if(gk){S.graSel=gk.getAttribute("data-gk");var t0=$("twt"),b0=$("twb"),y0=$("twy");var d2={t:t0.value,b:b0.value,y:y0?y0.value:"",rz:S.rz,g:S.graSel};store(dKey(),d2);renderComp();simSoon();return}
  var fb=t.closest("[data-fmt]");if(fb&&fb.closest("#tw")){e.preventDefault();fmtDo(fb);return}   // (15.12) formatowanie
  var pjf=t.closest("[data-pjf]");if(pjf&&S.view==="watek"){var nf=pjf.getAttribute("data-pjf");S.pjf=S.pjf===nf?"":nf;drawThread();var oa=$("odpowiedzi");if(oa&&pjf.closest(".pjc"))oa.scrollIntoView({behavior:"smooth",block:"start"});return}
  var prf=t.closest("[data-profil]");if(prf){PROS.f=prf.getAttribute("data-profil");PROS.n=PJILE;proRys();return}
  var pfl=t.closest("[data-pjfil]");if(pfl){PJS.f=pfl.getAttribute("data-pjfil");PJS.n=PJILE;pjRys();return}
  var a=t.closest("[data-act]");
  if(!t.closest(".twddm")&&!(a&&a.getAttribute("data-act")==="dd"))ddClose(null);
  if(a&&a.closest(".twddm"))ddClose(null);
  if(a){var act=a.getAttribute("data-act"),id=+a.getAttribute("data-id");if(a.tagName==="A"&&act!=="kopiuj")e.preventDefault();
    switch(act){
      case "imgx":S.imgs.splice(id,1);zdjUsun($("twb"),id);imgsPaint();return;
      case "dznowy":dzForm(null);return;
      case "dzedytuj":dzForm(a.getAttribute("data-g"));return;
      case "rimgx":var rb=a.closest(".twrf");if(rb&&rb._imgs){rb._imgs.splice(id,1);rb._paint()}return;
      case "dd":var m=a.nextSibling;ddClose(m);m.hidden=!m.hidden;a.setAttribute("aria-expanded",String(!m.hidden));return;
      case "zap":e.preventDefault();e.stopPropagation();toggleZap(id);return;
      case "obs":toggleObs(a.getAttribute("data-g"));return;
      case "obsdodaj":var ob=$("twobox");if(ob){ob.hidden=!ob.hidden;var oi=$("twog");if(!ob.hidden&&oi){oi.oninput=gpick;oi.onfocus=gpick;oi.onkeydown=gkey;oi.focus()}}return;
      case "nowy":openComp();return;case "zaloguj":login();return;case "wiecej":a.disabled=true;a.textContent="Wczytywanie…";loadMore(false);return;
      case "kodkop":e.preventDefault();e.stopPropagation();kodKop(a);return;
      case "anuluj":S.comp=false;S.imgs=[];S.graSel=graD();S.ytOn=false;store(dKey(),null);renderComp();return;
      case "cgra":compOpen();setTimeout(function(){var g=$("twg");if(g)g.focus()},200);return;
      case "crz":compOpen();setTimeout(function(){var r=document.querySelector("[data-rz].on")||document.querySelector("[data-rz]");if(r)r.focus()},200);return;case "publikuj":publish();return;
      case "yt":S.ytOn=true;S.comp=true;var d3={t:$("twt").value,b:$("twb").value,y:$("twy")?$("twy").value:"",rz:S.rz,g:S.graSel||""};store(dKey(),d3);renderComp();setTimeout(function(){var y=$("twy");if(y)y.focus()},0);return;
      case "grax":S.graSel="";var d4={t:$("twt").value,b:$("twb").value,y:$("twy")?$("twy").value:"",rz:S.rz,g:S.graSel||""};store(dKey(),d4);renderComp();return;
      case "kopiuj":e.preventDefault();e.stopPropagation();kopiuj(a.getAttribute("data-u"));return;
      case "udost":e.preventDefault();e.stopPropagation();udost(a);return;
      case "kciuk":e.preventDefault();e.stopPropagation();doKciuk(a);return;
      case "wstecz":e.preventDefault();if(history.state&&history.state.tw&&history.length>1&&S.cameFromFeed){history.back()}else go(feedUrl(),true);return;
      case "wyslij":sendReply(a);return;
      case "odpodp":var bx=$("rf-"+id);if(bx){if(bx.firstChild){bx.innerHTML="";bx.className=""}else{bx.className="twrf";replyForm(bx,id)}}return;
      case "rfx":var bb=a.closest(".twrf");bb.classList.add("zw");setTimeout(function(){bb.innerHTML="";bb.className=""},220);return;
      case "rozw":setSol(id);return;case "trafne":trafne(a.getAttribute("data-o"),id);return;case "pin":pin(+(a.getAttribute("data-p")||0));return;
      case "edw":editInline("w",S.wpis.id);return;case "edo":editInline("o",id);return;case "edx":drawThread();return;case "edsave":editSave(a);return;
      case "delw":delOne("w",S.wpis.id);return;case "delo":delOne("o",id);return;
      case "zglos":zglos(a.getAttribute("data-o"),id);return;
      case "pjbl":pjBlad(a);return;
      case "pronowa":proNowa();return;case "proczekam":e.preventDefault();e.stopPropagation();proKlik(a);return;case "proedytuj":proEdytuj();return;case "prowiecej":PROS.n+=PJILE;proRys();return;
      case "pjnowy":pjNowy();return;case "pjwiecej":PJS.n+=PJILE;pjRys();return;case "pjokno":pjOkno(a.getAttribute("data-t"));return;case "pjkat":pjKatalog();return;
      case "bugtg":var on=!a.classList.contains("on");a.classList.toggle("on",on);a.setAttribute("aria-pressed",String(on));return}}
  var card=t.closest(".twp.kl");if(card&&!t.closest("a,button,input,textarea")){e.preventDefault();S.cameFromFeed=true;go(card.getAttribute("data-href"),true);return}
  var lk=t.closest("a[href^='/tawerna/']");if(lk&&lk.closest("#tw")&&!lk.target){var h=lk.getAttribute("href");if(/^\/tawerna\/\d+/.test(h)){e.preventDefault();S.cameFromFeed=S.view==="feed";go(h,true)}}
});
document.addEventListener("keydown",function(e){if(e.key==="Escape")ddClose(null)});
window.addEventListener("popstate",function(){readUrl();S.powrot=true;route(false);S.powrot=false;["twsz","twszm"].forEach(function(id){var i=$(id);if(i){i.value=S.view==="feed"&&S.tryb==="szukaj"?S.q||"":"";var x=i.parentNode.querySelector(".twszx");if(x)x.hidden=!i.value}})});
// zmiana zalogowania / roli (news.js). Pierwsze zdarzenie po wczytaniu = sesja gotowa: tylko dorysowujemy rzeczy zależne od konta
// (pole wpisu, przyciski Edytuj/Usuń, „Moje wpisy”). Późniejsze zalogowanie/wylogowanie – wczytujemy na nowo (moje głosy). Wpisany tekst zostaje w szkicu.
var lastAuth=null;
function onAuth(){var u=me(),k=(u?u.id:"")+"|"+(role()||""),uid=u?u.id:"";if(k===lastAuth)return;
  var first=lastAuth===null,prevUid=lastAuth===null?null:lastAuth.split("|")[0];lastAuth=k;if(uid)store("tw.cp",{u:uid,n:G.nick?G.nick():"",a:G.avatar?G.avatar():null});   // (23.12) nick i zdjęcie do pamięci także bez pola wpisu – następnym razem odpowiedź od razu z polem
  if(!uid){pmCzysc();MEC=null;var prc=store("tw.prl");if(prc&&prc.u){store("tw.prl",null);if(PROL)PROL.forEach(function(x){x.m=false})}try{localStorage.removeItem("tw.me");localStorage.removeItem("tw.cp")}catch(e){}}
  renderLeft();renderBottom();meLoad().then(function(){renderBottom();loginPo();if(S.view==="feed"&&(S.tryb==="obs"||S.tryb==="zap"||((S.tryb==="profil"||S.tryb==="osoba")&&S.ptab==="z"))){S.tok=(S.tok||0)+1;S.rows=[];S.od=0;S.koniec=false;S.busy=false;loadMore(true)}});
  if(S.view==="feed"&&(S.tryb==="profil"||S.tryb==="pow"||S.tryb==="osoba")){renderFeed();return}
  if(pjD()){if(!uid&&S.pjnowy)pjZamknij();return}
  if(proD()){var pf=$("proform");if(pf&&pf._konto&&S.pronowy)pf._konto();if(PROL)proRys();if(!first&&prevUid!==uid)proLaduj(true).then(function(){if(proD())proRys()},function(){});return}   // (22.12) działy projektów nie zależą od konta (formularz zostaje, jak był)
  if(S.view==="feed"){if(!S.comp||!uid)renderComp();if(first||prevUid===uid){if(S.rows.length)drawList();else if(!S.busy&&!S.koniec)loadMore(true)}else{S.tok=(S.tok||0)+1;S.rows=[];S.od=0;S.koniec=false;S.busy=false;loadMore(true)}}
  else if(first||prevUid===uid){if(S.wpis)drawThread()}else renderThread()}
document.addEventListener("gp-auth",onAuth);

// ---------- (2.12) Czat jak na X: przycisk w prawym dolnym rogu, okienko z prywatnymi wiadomościami przy dolnej krawędzi ----------
// Jak na X: lista „Czat” z wyszukiwarką i „Nowa rozmowa”, kropka przy nieprzeczytanych, ˅ zwija okienko z powrotem do przycisku,
// ↗ otwiera pełną stronę wiadomości, okienko pamięta, czy było otwarte (w tej karcie). Na telefonie – cały ekran.
// Te same funkcje co zakładka WIADOMOŚCI: moje_rozmowy, rozmowa, wyslij_wiadomosc, wiadomosc_status, przeczytaj_rozmowe, wiadomosci_nowe.
// Pamięć „wm.c” wspólna ze stroną główną (kasowana po wylogowaniu). Blokowanie i usuwanie rozmów – na pełnej stronie wiadomości.
function czPusty(){return {open:false,z:null,list:null,msgs:null,p:null,avz:undefined,st:null,n:0,busy:false,err:"",draft:{},t:null,tok:0,q:"",nowa:false,nq:"",nl:null,img:null,menu:false,odp:null}}
var CZ=czPusty();
function czC(v){var u=me();if(!u)return null;try{var c=JSON.parse(localStorage.getItem("wm.c")||"null");if(!c||c.uid!==u.id)c={uid:u.id,list:null,conv:{}};if(v===undefined)return c;
  if(v.list)c.list=v.list;if(v.z){var rk0=c.conv[v.z]&&c.conv[v.z].rk;c.conv[v.z]={t:Date.now(),msgs:(v.msgs||[]).slice(-50),p:v.p,st:v.st,rk:v.rk||rk0};var ks=Object.keys(c.conv).sort(function(a,b){return c.conv[b].t-c.conv[a].t});ks.slice(10).forEach(function(x){delete c.conv[x]})}
  localStorage.setItem("wm.c",JSON.stringify(c))}catch(e){}return null}
function czStan(){try{if(CZ.open)sessionStorage.setItem("cz.s",JSON.stringify({u:me()&&me().id,z:CZ.z}));else sessionStorage.removeItem("cz.s")}catch(e){}}
// czas jak na X: „teraz”, „5 min”, „3 godz.”, „2 d.”, „4 t.”, potem data
function czIle(t){var s=(Date.now()-new Date(t).getTime())/1000;if(s<60)return "teraz";if(s<3600)return Math.floor(s/60)+" min";if(s<86400)return Math.floor(s/3600)+" godz.";
  if(s<7*86400)return Math.floor(s/86400)+" d.";if(s<60*86400)return Math.floor(s/604800)+" t.";return new Date(t).toLocaleDateString("pl-PL",{day:"numeric",month:"short"})}
function czSep(t){var d=new Date(t),n=new Date(),y=new Date(Date.now()-864e5),g=d.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"});
  if(d.toDateString()===n.toDateString())return "Dziś o "+g;if(d.toDateString()===y.toDateString())return "Wczoraj o "+g;
  return d.toLocaleDateString("pl-PL",{weekday:"short",day:"numeric",month:"short"})+(d.getFullYear()!==n.getFullYear()?" "+d.getFullYear():"")+" o "+g}
var IKC={czat:'<path d="M4.5 18.5 3 21l3.6-1.1A9 9 0 1 0 3 12c0 1.9.6 3.6 1.5 5"/>',dol:'<path d="m6 9 6 6 6-6"/>',full:'<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',nowa:'<path d="M12 5v14M5 12h14"/>',wstecz:'<path d="M19 12H5M12 19l-7-7 7-7"/>',szukaj:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'};
function czIk(k,w){return '<svg viewBox="0 0 24 24" width="'+(w||20)+'" height="'+(w||20)+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IKC[k]+'</svg>'}
function czBtn(){var u=me(),b=$("twcz");
  if(!u){if(b)b.remove();var pn=$("twczp");if(pn)pn.remove();CZ.open=false;return}
  if(!b){b=document.createElement("button");b.type="button";b.id="twcz";b.className="twcz";b.setAttribute("aria-label","Czat");
    b.innerHTML='<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/></svg><span class="twczn" hidden></span>';b.onclick=function(){czOtworz(true)};document.body.appendChild(b)}
  var mz=$("twmcz");if(mz){var bd=mz.querySelector(".twbd");if(CZ.n){if(!bd){bd=document.createElement("span");bd.className="twbd";mz.appendChild(bd)}bd.textContent=CZ.n>99?"99+":CZ.n}else if(bd)bd.remove()}
  var n=b.querySelector(".twczn");n.hidden=!CZ.n;n.textContent=CZ.n>99?"99+":CZ.n;b.title=CZ.n?"Czat – nowe wiadomości: "+CZ.n:"Czat";b.hidden=CZ.open}
// (5.12) licznik nowych wiadomości od razu z pamięci paska u góry („hdr.c”, wspólna z news.js), baza w tle
function czNowe(){if(!sb||!me())return;var u=me().id;try{var c=JSON.parse(localStorage.getItem("hdr.c")||"null");if(c&&c.u===u&&!CZ.n&&+c.msg){CZ.n=+c.msg;czBtn()}}catch(e){}
  sb.rpc("wiadomosci_nowe").then(function(r){if(r.error||!me()||me().id!==u)return;var n=+r.data||0;try{var c=JSON.parse(localStorage.getItem("hdr.c")||"null");if(c&&c.u===u){c.msg=n;localStorage.setItem("hdr.c",JSON.stringify(c))}}catch(e){}if(n!==CZ.n){CZ.n=n;czBtn()}},function(){})}
function czOtworz(on,z){if(!me()){login();return}CZ.bezFok=!!CZ.przyw;CZ.przyw=false;CZ.open=on!==false;var pn=$("twczp");
  if(!CZ.open){if(pn)pn.remove();clearInterval(CZ.t);CZ.t=null;czStan();czBtn();var b=$("twcz");if(b&&document.activeElement===document.body)b.focus();return}
  if(!pn){pn=document.createElement("section");pn.id="twczp";pn.className="twczp";pn.setAttribute("aria-label","Czat");document.body.appendChild(pn)}
  if(z!==undefined){CZ.z=z;CZ.nowa=false}
  var c=czC();if(c&&!CZ.list&&c.list)CZ.list=c.list;
  if(CZ.z&&!CZ.msgs){var cv=c&&c.conv[CZ.z];CZ.msgs=cv?cv.msgs:null;CZ.rk=(cv&&cv.rk)||{};CZ.rkz=CZ.z;CZ.p=cv?cv.p:null;CZ.st=cv?cv.st:null}
  czZnLoad();czStan();czRys(true);czLaduj(true);clearInterval(CZ.t);CZ.t=setInterval(function(){if(!document.hidden&&CZ.open&&!(window.GPNZ&&GPNZ.pomin("czat",6e4)))czLaduj(false)},8000);czBtn()}
function czHd(lewa,srodek,prawa){return '<header class="twczhd">'+lewa+'<div class="twczhm">'+srodek+'</div>'+prawa+
  '<a class="twczi" href="/#/profil/'+esc(me().id)+'/wiadomosci'+(CZ.z?"/"+esc(CZ.z):"")+'" title="Otwórz na pełnej stronie" aria-label="Otwórz na pełnej stronie">'+czIk("full",18)+'</a>'+
  '<button type="button" class="twczi" data-cz="zwin" title="Zwiń" aria-label="Zwiń czat">'+czIk("dol",20)+'</button></header>'}
// (5.12) Znajomi w czacie: rządek zdjęć pod wyszukiwarką, znajomi w „Nowa” i w wynikach szukania (bez rozmowy). Lista z pamięci „zn.c”, baza raz na otwarcie czatu.
var CZZN=null,CZZNT=0;
function czZnC(){var u=me();if(!u)return null;try{var c=JSON.parse(localStorage.getItem("zn.c")||"null");return c&&c.u===u.id&&c.d?(c.d.znajomi||[]):null}catch(e){return null}}
function czZnLoad(){if(!sb||!me())return;if(!CZZN)CZZN=czZnC();if(Date.now()-CZZNT<60000)return;CZZNT=Date.now();
  sb.rpc("znajomi_lista").then(function(r){if(r.error||!me())return;var nowa=(r.data&&r.data.znajomi)||[],zm=JSON.stringify(nowa)!==JSON.stringify(CZZN||[]);CZZN=nowa;
    try{localStorage.setItem("zn.c",JSON.stringify({u:me().id,d:r.data}))}catch(e){}if(zm&&CZ.open&&!CZ.z)czRys()},function(){})}
function czZnRzad(){var Z=CZZN||[];if(!Z.length)return "";
  return '<div class="twczzn" role="list" aria-label="Znajomi">'+Z.map(function(x){return '<button type="button" class="twczzi" role="listitem" data-cz="z:'+esc(x.id)+'" title="Napisz do: '+esc(x.nick||"Gracz")+'">'+av(x.av,x.nick)+'<span>'+esc(x.nick||"Gracz")+'</span></button>'}).join("")+'</div>'}
function czZnItem(x){return '<button type="button" class="twczit" data-cz="z:'+esc(x.id)+'">'+av(x.av,x.nick)+'<span class="twczx"><span class="twczh"><b>'+esc(x.nick||"Gracz")+'</b></span><span class="twczs">'+((CZ.list||[]).some(function(r){return r.z_kim===x.id})?"Znajomy":"Znajomy · napisz pierwszą wiadomość")+'</span></span></button>'}
function czLista(){var L=CZ.list;if(!L)return '<div class="twczpad"><div class="twsk" style="height:56px"></div><div class="twsk" style="height:56px;margin-top:8px"></div></div>';
  var q=CZ.q.trim().toLowerCase(),F=q?L.filter(function(r){return String(r.nick||"").toLowerCase().indexOf(q)>-1}):L;
  if(!L.length)return '<div class="twczpusto"><b>Witaj w czacie!</b><p>Pisz prywatnie z innymi graczami i twórcami spolszczeń.</p><button type="button" class="twczbig" data-cz="nowa">Napisz wiadomość</button></div>';
  // znajomi, z którymi jeszcze nie ma rozmowy, też są w wynikach szukania
  var ZQ=q?(CZZN||[]).filter(function(x){return String(x.nick||"").toLowerCase().indexOf(q)>-1&&!L.some(function(r){return r.z_kim===x.id})}):[],zq=ZQ.length?'<p class="twczlab">Znajomi</p>'+ZQ.map(czZnItem).join(""):"";
  if(!F.length)return zq||'<p class="twczinf">Nikt taki nie pisał z Tobą. Kliknij „+ Nowa”, żeby napisać do kogoś nowego.</p>';
  return zq+(zq?'<p class="twczlab">Rozmowy</p>':'')+F.map(function(r){return '<button type="button" class="twczit'+(r.nowe?' nw':'')+'" data-cz="z:'+esc(r.z_kim)+'">'+av(r.avatar,r.nick)+'<span class="twczx"><span class="twczh"><b>'+esc(r.nick||"Gracz")+'</b>'+(r.zablokowany?' 🚫':'')+'<small>'+esc(czIle(r.kiedy))+'</small></span><span class="twczs">'+(r.ostatnia_ode_mnie?"Ty: ":"")+esc(r.ostatnia||"")+'</span></span>'+(r.nowe?'<i class="twczdot" title="Nowe: '+r.nowe+'"></i>':'')+'</button>'}).join("")}
function czNowaHtml(){var L=CZ.nl;
  return '<div class="twczsz">'+czIk("szukaj",18)+'<input id="twczq2" type="search" placeholder="Wpisz nick gracza…" autocomplete="off" aria-label="Szukaj osoby" value="'+esc(CZ.nq)+'"></div><div class="twczl">'+
    (!CZ.nq?((CZZN||[]).length?'<p class="twczlab">Znajomi</p>'+CZZN.map(czZnItem).join("")+'<p class="twczinf">Albo wpisz nick dowolnego gracza.</p>':'<p class="twczinf">Wpisz początek nicku osoby, do której chcesz napisać.</p>'):!L?'<p class="twczinf">Szukam…</p>':!L.length?'<p class="twczinf">Nie znaleziono nikogo o takim nicku.</p>':
    L.map(function(x){return '<button type="button" class="twczit" data-cz="nick:'+esc(x.nick)+'">'+av(x.avatar_url,x.nick)+'<span class="twczx"><span class="twczh"><b>'+esc(x.nick)+'</b></span></span></button>'}).join(""))+'</div>'}
function czWiad(){var M=CZ.msgs;if(!M)return '<p class="twczinf">Wczytywanie rozmowy…</p>';if(!M.length)return '<p class="twczinf">To początek Waszej rozmowy. Napisz coś miłego! 👋</p>';
  var out="",pt=0,pk=null,ostJa=-1;M.forEach(function(m,i){if(m.ode_mnie)ostJa=i});
  M.forEach(function(m,i){var t=new Date(m.created_at).getTime(),nowyBlok=!pt||t-pt>30*60000;if(nowyBlok)out+='<div class="twczdz">'+esc(czSep(m.created_at))+'</div>';
    var ciag=!nowyBlok&&pk===m.ode_mnie,dalej=M[i+1]&&M[i+1].ode_mnie===m.ode_mnie&&new Date(M[i+1].created_at).getTime()-t<=30*60000;
    var sam=m.zdjecie&&m.tresc==="📷 Zdjęcie",oq=odpQ(m,CZ.p&&CZ.p.nick);
    out+='<div class="twczm'+(m.ode_mnie?' ja':'')+(ciag?' ciag':'')+(dalej?' dalej':'')+'" data-mid="'+m.id+'" title="'+esc(new Date(m.created_at).toLocaleString("pl-PL",{dateStyle:"medium",timeStyle:"short"}))+'">'+(sam&&oq?'<div class="twczmt odpsam">'+oq+'</div>':'')+(m.zdjecie?'<a class="twczmi" href="'+esc(m.zdjecie)+'" target="_blank" rel="noopener"><img src="'+esc(m.zdjecie)+'" alt="Zdjęcie" loading="lazy" referrerpolicy="no-referrer"></a>':'')+(sam?'':'<div class="twczmt">'+oq+esc(m.tresc)+'</div>')+rkHtml(m.id)+
      (i===ostJa?'<small>'+(m.przeczytana?'Przeczytane':'Wysłane')+'</small>':'')+'</div>';pt=t;pk=m.ode_mnie});return out}
function czForm(){var st=CZ.st,p=CZ.p||{};if(!st)return '<div class="twczf"></div>';
  var info={zablokowany:"Zablokowałeś tę osobę. Odblokujesz ją na pełnej stronie wiadomości (↗).",blokada:"Ta osoba nie przyjmuje od Ciebie wiadomości.",poziom:"Wiadomości możesz wysyłać od 2 poziomu konta. Zdobywaj punkty: głosuj na grę tygodnia, oceniaj spolszczenia, pisz w Tawernie!",limit:"Wysłałeś dziś już 50 wiadomości. Wróć jutro!",ja:"To Ty 🙂"}[st.powod];
  if(!st.moge)return '<div class="twczf"><p class="twczinf">'+esc(info||"Nie możesz teraz pisać do tej osoby.")+'</p></div>';
  var d=CZ.draft[CZ.z]||"";
  // (3.12) „+” obok pola: menu „Zdjęcie” / „Emoji”; wybrane zdjęcie czeka nad polem, idzie razem z wiadomością (tekst nie jest wtedy wymagany)
  var img=CZ.img,od=CZ.odp&&CZ.odp.z===CZ.z?CZ.odp:null;
  return '<div class="twczf">'+(od?odpBar(od,p.nick):'')+(img?'<div class="twczprev"><img src="'+img.src+'" alt="Zdjęcie do wysłania"><button type="button" data-cz="imgx" aria-label="Usuń zdjęcie">✕</button>'+(CZ.busy?'<span>Wysyłam…</span>':'')+'</div>':'')+
    (CZ.menu?'<div class="twczmenu" role="menu"><button type="button" role="menuitem" data-cz="foto">'+CI.img+' Zdjęcie</button>'+(matchMedia("(pointer:coarse)").matches?'<button type="button" role="menuitem" data-cz="aparat"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/></svg> Aparat</button>':'')+'<button type="button" role="menuitem" data-cz="emoji">'+CI.emo+' Emoji</button></div>':'')+
    '<div class="twczrow"><button type="button" class="twczplus'+(CZ.menu?' on':'')+'" data-cz="plus" aria-label="Dodaj zdjęcie albo emoji" aria-haspopup="true" aria-expanded="'+(CZ.menu?"true":"false")+'">+</button>'+
    '<div class="twczin"><textarea id="twczt" class="twczt" rows="1" maxlength="2000" placeholder="Napisz wiadomość" aria-label="Wiadomość do '+esc(p.nick||"tej osoby")+'">'+esc(d)+'</textarea>'+
    '<button type="button" class="twczw" data-cz="wyslij" aria-label="Wyślij"'+(d.trim()||img?'':' hidden')+(CZ.busy?' disabled':'')+'><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M3 20.5 21 12 3 3.5l.01 6.6L15 12 3.01 13.9z"/></svg></button></div></div>'+
    '<input type="file" id="twczfile" accept="image/jpeg,image/png,image/webp" hidden>'+(CZ.err?'<p class="twczerr">'+esc(CZ.err)+'</p>':'')+'</div>'}
// (17.12) Odpowiadanie na konkretną wiadomość (jak w WhatsAppie): ↩ obok reakcji albo przesunięcie wiadomości w prawo na telefonie.
// Nad polem pasek „Odpowiadasz …” (✕ / Esc = anuluj), w wiadomości cytat – klik przewija do oryginału. Baza: wyslij_wiadomosc(p_odp), rozmowa (odp, odp_tresc, odp_ode_mnie, odp_zdjecie).
// Ten sam kod jest w index.html (Wiadomości na profilu) – zmiany robić w obu miejscach.
var ODP_IK='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
function ODP_B(id){return '<button type="button" class="rkb odpb" data-odp="'+id+'" title="Odpowiedz" aria-label="Odpowiedz na tę wiadomość">'+ODP_IK+'</button>'}
function odpKto(ja,nick){return ja?"Ty":(nick||"Gracz")}
function odpQ(m,nick){if(!m.odp)return "";if(m.odp_tresc==null)return '<span class="odpq brak">Wiadomość niedostępna</span>';
  var zd=m.odp_zdjecie&&/^https:\/\//i.test(m.odp_zdjecie),tt=zd&&m.odp_tresc==="📷 Zdjęcie"?"📷 Zdjęcie":m.odp_tresc;
  return '<a class="odpq'+(m.odp_ode_mnie?' ja':'')+'" href="#" data-odpq="'+m.odp+'" title="Pokaż wiadomość">'+(zd?'<img src="'+esc(m.odp_zdjecie)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'')+'<span><b>'+esc(odpKto(m.odp_ode_mnie,nick))+'</b><span>'+esc(tt)+'</span></span></a>'}
function odpBar(od,nick){return '<div class="odpbar">'+(od.img?'<img src="'+esc(od.img)+'" alt="">':'')+'<span><b>Odpowiadasz'+(od.ja?' sobie':' '+esc(nick||"Gracz"))+'</b><span>'+esc(od.img&&od.t==="📷 Zdjęcie"?"📷 Zdjęcie":od.t)+'</span></span><button type="button" data-odpx="1" title="Anuluj odpowiedź (Esc)" aria-label="Anuluj odpowiedź">✕</button></div>'}
function odpUstaw(id){var m=(CZ.msgs||[]).filter(function(x){return x.id==id})[0];if(!m||!CZ.st||!CZ.st.moge)return;
  CZ.odp={z:CZ.z,id:m.id,ja:!!m.ode_mnie,t:String(m.tresc||"").slice(0,200),img:m.zdjecie||null};czRys();var t=$("twczt");if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length)}}
function odpPokaz(id,box){var el=box&&box.querySelector('[data-mid="'+id+'"]');if(!el){toast("Ta wiadomość jest starsza – nie ma jej na liście.",1);return}
  el.scrollIntoView({block:"center",behavior:"smooth"});el.classList.remove("odpmig");void el.offsetWidth;el.classList.add("odpmig");setTimeout(function(){el.classList.remove("odpmig")},1600)}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("#twczp [data-odp],#twczp [data-odpx],#twczp [data-odpq]");if(!t)return;e.preventDefault();
  if(t.hasAttribute("data-odp"))odpUstaw(t.getAttribute("data-odp"));else if(t.hasAttribute("data-odpx")){CZ.odp=null;czRys();var x=$("twczt");if(x)x.focus()}else odpPokaz(t.getAttribute("data-odpq"),$("twczmsg"))});
// przesunięcie palcem w prawo = Odpowiedz (telefon)
(function(){var S=null;
  document.addEventListener("touchstart",function(e){var m=e.target.closest&&e.target.closest("#twczmsg .twczm");S=m&&e.touches.length===1&&!e.target.closest(".rkw,.odpq")?{m:m,x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,on:false}:null},{passive:true});
  document.addEventListener("touchmove",function(e){if(!S)return;var dx=e.touches[0].clientX-S.x,dy=e.touches[0].clientY-S.y;
    if(!S.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){S=null;return}if(dx>12&&dx>Math.abs(dy)*1.5){S.on=true;S.m.classList.add("odpsw")}else return}
    S.dx=Math.max(0,Math.min(dx-12,80));S.m.style.transform="translateX("+S.dx+"px)";S.m.classList.toggle("odpgo",S.dx>=60)},{passive:true});
  function koniec(){if(!S)return;var s=S;S=null;if(!s.on)return;s.m.style.transform="";s.m.classList.remove("odpsw","odpgo");if(s.dx>=60)odpUstaw(s.m.getAttribute("data-mid"))}
  document.addEventListener("touchend",koniec,{passive:true});document.addEventListener("touchcancel",koniec,{passive:true})})();
function czFoto(f){if(!f)return;CZ.err="";imgPrep(f).then(function(x){CZ.img=x;czRys();var t=$("twczt");if(t)t.focus()},function(er){CZ.err=er.message;czRys()})}
function czRys(start){var pn=$("twczp");if(!pn)return;var z=CZ.z,p=CZ.p||{},la=(CZ.list||[]).filter(function(r){return r.z_kim===z})[0]||null;
  var fq=document.activeElement&&(document.activeElement.id==="twczq"||document.activeElement.id==="twczq2")?document.activeElement.id:null;
  if(CZ.nowa){pn.innerHTML=czHd('<button type="button" class="twczi" data-cz="lista" aria-label="Wróć">'+czIk("wstecz",20)+'</button>','<b>Nowa rozmowa</b>','')+czNowaHtml();
    var q2=$("twczq2");if(q2&&(start||fq==="twczq2")){q2.focus();q2.setSelectionRange(q2.value.length,q2.value.length)}return}
  if(!z){pn.innerHTML=czHd('','<b class="twczt1">Czat</b>','<button type="button" class="twczi twczi2" data-cz="nowa" title="Napisz do kogoś nowego">'+czIk("nowa",18)+'<span>Nowa</span></button>')+
      '<div class="twczsz">'+czIk("szukaj",18)+'<input id="twczq" type="search" placeholder="Szukaj" autocomplete="off" aria-label="Szukaj w rozmowach" value="'+esc(CZ.q)+'"></div>'+czZnRzad()+'<div class="twczl">'+czLista()+'</div>';
    var q=$("twczq");if(q&&fq==="twczq"){q.focus();q.setSelectionRange(q.value.length,q.value.length)}return}
  var zd=la?la.avatar:CZ.avz!==undefined?CZ.avz:p.avatar,nick=p.nick||(la&&la.nick)||"…",m=$("twczmsg"),dol=start||!m||m.scrollHeight-m.scrollTop-m.clientHeight<40,t=$("twczt"),fok=t&&document.activeElement===t,sa=t?t.selectionStart:null,se=t?t.selectionEnd:null; // (6.12) miejsce kursora w polu – po przerysowaniu wraca tam, gdzie było
  pn.innerHTML=czHd('<button type="button" class="twczi" data-cz="lista" title="Wszystkie rozmowy" aria-label="Wszystkie rozmowy">'+czIk("wstecz",20)+'</button>',
      '<a class="twczn2" href="/tawerna/?profil='+esc(z)+'" data-nav="p:'+esc(z)+'">'+av(zd||null,nick)+'<span><b>'+esc(nick)+'</b>'+(p.poziom?'<small>Poziom '+esc(p.poziom)+(p.ranga?' · '+esc(p.ranga):p.rola==="admin"?' · ADMIN':'')+'</small>':'')+'</span></a>','')+
    '<div class="twczmsg" id="twczmsg">'+czWiad()+'</div>'+czForm();
  m=$("twczmsg");if(m&&dol)m.scrollTop=m.scrollHeight;t=$("twczt");if(t){czWys(t);var kon=sa!=null&&sa<=t.value.length?[sa,Math.min(se,t.value.length)]:[t.value.length,t.value.length];
    // (15.12 wieczorem) czat przywrócony po F5 – bez kursora (ramka pola wskakiwała chwilę po wczytaniu = mignięcie)
    if(fok||start&&!CZ.bezFok&&matchMedia("(pointer:fine)").matches){t.focus();t.setSelectionRange(kon[0],kon[1])}
    else if(sa!=null)try{t.setSelectionRange(kon[0],kon[1])}catch(e){}}} // (6.12) np. „+” → Emoji: pole przerysowane bez fokusu – emoji trafiało na początek tekstu
function czWys(t){t.style.height="auto";t.style.height=Math.min(t.scrollHeight,120)+"px"}
// (4.12) Reakcje w czacie (👍 ❤️ 😂 😮 🙏): jedna od osoby na wiadomość; klik w tę samą = zabierz. Baza: wiadomosc_reakcja / rozmowa_reakcje.
var RK_E=["👍","❤️","😂","😮","🙏"],RK_IK='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>';
function rkHtml(id){var x=(CZ.rk&&CZ.rk[id])||{},t=x.i&&x.m&&x.i===x.m?x.i+" 2":(x.i||"")+(x.m||"");
  return '<span class="rkw">'+(t?'<button type="button" class="rkp'+(x.m?' moja':'')+'" data-rk="'+id+'" title="'+(x.m?'Zmień albo zabierz swoją reakcję':'Dodaj reakcję')+'">'+esc(t)+'</button>':'')+'<button type="button" class="rkb" data-rk="'+id+'" title="Dodaj reakcję" aria-label="Dodaj reakcję">'+RK_IK+'</button>'+ODP_B(id)+'</span>'}
// (5.12) reakcje z pamięci od razu (razem z rozmową), w tle sprawdzane w bazie
function rkPam(z){var c=czC();return (c&&c.conv&&c.conv[z]&&c.conv[z].rk)||null}
function rkZapisz(z,o){var u=me();if(!u)return;try{var c=JSON.parse(localStorage.getItem("wm.c")||"null");if(c&&c.uid===u.id&&c.conv&&c.conv[z]){c.conv[z].rk=o;localStorage.setItem("wm.c",JSON.stringify(c))}}catch(e){}}
function rkLoad(z){if(!sb||!z)return;if(!CZ.rk||CZ.rkz!==z){CZ.rk=rkPam(z)||{};CZ.rkz=z}
  sb.rpc("rozmowa_reakcje",{p_z:z}).then(function(r){if(r.error||z!==CZ.z)return;var o={};(r.data||[]).forEach(function(x){o[x.wiad]={m:x.moja||"",i:x.ich||""}});rkZapisz(z,o);
  if(JSON.stringify(o)!==JSON.stringify(CZ.rk||{})){CZ.rk=o;czRys()}},function(){})}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-rk],[data-rkr]"),otw=document.querySelector(".rkpick");
  if(!t){if(otw){otw.parentNode.classList.remove("otw");otw.remove()}return}
  if(t.hasAttribute("data-rkr")){var a=t.getAttribute("data-rkr").split("|"),id=+a[0],r=a[1],x=(CZ.rk=CZ.rk||{})[id]||(CZ.rk[id]={m:"",i:""}),bylo=x.m;x.m=bylo===r?"":r;czRys();
    sb.rpc("wiadomosc_reakcja",{p_id:id,p_r:r}).then(function(q){if(q.error){x.m=bylo;czRys()}},function(){x.m=bylo;czRys()});return}
  var w=t.closest(".rkw"),mam=w.querySelector(".rkpick");if(otw){otw.parentNode.classList.remove("otw");otw.remove()}if(mam)return;
  var id2=t.getAttribute("data-rk"),moja=((CZ.rk||{})[id2]||{}).m,p=document.createElement("span");p.className="rkpick";
  p.innerHTML=RK_E.map(function(r){return '<button type="button" data-rkr="'+id2+'|'+r+'" class="'+(moja===r?'on':'')+'" aria-label="Reakcja '+r+'">'+r+'</button>'}).join("");w.classList.add("otw");w.appendChild(p);
  try{var sc=p.parentElement;while(sc&&sc!==document.body){var oy=getComputedStyle(sc).overflowY;if(oy==="auto"||oy==="scroll"||oy==="hidden")break;sc=sc.parentElement}/* (16.12) ostatnia wiadomość – dymek nad nią, nie ucięty */
    var pr=p.getBoundingClientRect(),dn=sc&&sc!==document.body?sc.getBoundingClientRect().bottom:innerHeight;if(pr.bottom>dn-2)p.classList.add("up")}catch(e2){}});
function czLaduj(pelne){if(!sb||!me()||CZ.nowa)return;var z=CZ.z,tok=++CZ.tok;if(z)rkLoad(z);   // (5.12) reakcje równolegle z rozmową
  var calls=[sb.rpc("moje_rozmowy")];if(z){calls.push(sb.rpc("rozmowa",{p_z:z,p_ile:50}));if(pelne||!CZ.st)calls.push(sb.rpc("profil",{p_klucz:z}),sb.rpc("wiadomosc_status",{p_do:z}),sb.from("awatary").select("url").eq("user_id",z).maybeSingle())}
  Promise.all(calls).then(function(a){if(tok!==CZ.tok||z!==CZ.z||!CZ.open||CZ.nowa)return;
    var zm=JSON.stringify([CZ.list,CZ.msgs,CZ.p,CZ.st,CZ.avz]);
    if(!a[0].error)CZ.list=a[0].data||[];
    if(z){if(!a[1].error){CZ.msgs=(a[1].data||[]).slice().reverse()}if(a[2]&&!a[2].error)CZ.p=a[2].data||{nick:"Usunięte konto"};if(a[3]&&!a[3].error)CZ.st=a[3].data;if(a[4]&&!a[4].error)CZ.avz=a[4].data?String(a[4].data.url||""):undefined;
      var nr=(CZ.list||[]).filter(function(r){return r.z_kim===z&&r.nowe}).length;
      if(nr){sb.rpc("przeczytaj_rozmowe",{p_z:z}).then(function(){czNowe();if(G.liczniki)G.liczniki()},function(){});(CZ.list||[]).forEach(function(r){if(r.z_kim===z)r.nowe=0})}
      czC({z:z,msgs:CZ.msgs,p:CZ.p,st:CZ.st,rk:CZ.rkz===z?CZ.rk:undefined})}
    czC({list:CZ.list});if(JSON.stringify([CZ.list,CZ.msgs,CZ.p,CZ.st,CZ.avz])!==zm)czRys()},function(){})}   // przerysowanie tylko przy zmianie
function czWyslij(){var t=$("twczt");if(!t||CZ.busy)return;var tx=t.value.trim(),z=CZ.z,img=CZ.img;if(!tx&&!img)return;
  var od=CZ.odp&&CZ.odp.z===z?CZ.odp:null;
  CZ.busy=true;CZ.err="";CZ.menu=false;CZ.draft[z]=t.value;if(img)czRys();
  (img?sb.functions.invoke("tawerna-zdjecie",{body:{action:"wgraj",cel:"czat",typ:img.typ,dane:img.dane}}).then(function(r){
      if(r.error)return(r.error.context&&r.error.context.json?r.error.context.json().catch(function(){return{}}):Promise.resolve({})).then(function(j){throw new Error(j&&j.error||r.error.message||"Nie udało się wysłać zdjęcia.")});
      if(!r.data||!r.data.url)throw new Error(r.data&&r.data.error||"Nie udało się wysłać zdjęcia.");return r.data.url}):Promise.resolve(null))
  .then(function(url){var pa={p_do:z,p_tresc:tx};if(url)pa.p_zdjecie=url;if(od)pa.p_odp=od.id;return sb.rpc("wyslij_wiadomosc",pa).then(function(r){if(r.error)throw r.error;
    CZ.busy=false;CZ.draft[z]="";CZ.img=null;if(od&&CZ.odp===od)CZ.odp=null;if(CZ.st&&CZ.st.zostalo!=null)CZ.st.zostalo=Math.max(0,CZ.st.zostalo-1);
    CZ.msgs=(CZ.msgs||[]).concat([{id:r.data,ode_mnie:true,tresc:tx||"📷 Zdjęcie",zdjecie:url,created_at:new Date().toISOString(),przeczytana:false,odp:od?od.id:null,odp_tresc:od?od.t:null,odp_ode_mnie:od?od.ja:null,odp_zdjecie:od?od.img:null}]);czRys(true);czLaduj(false)})})
  .then(null,function(e){CZ.busy=false;CZ.err=e&&e.code?plErr(e):(e&&e.message)||plErr(e);czRys()})}
var czNT=null;
function czSzukajNick(q){CZ.nq=q;CZ.nl=null;clearTimeout(czNT);if(!q.trim()){czRys();return}czRys();
  czNT=setTimeout(function(){sb.rpc("tawerna_nicki",{p_q:q.trim()}).then(function(r){if(CZ.nq!==q)return;var u=me();CZ.nl=(r.data||[]).filter(function(x){return !u||x.nick!==(G.nick?G.nick():"")});czRys()},function(){CZ.nl=[];czRys()})},200)}
function czDoNicku(n){sb.rpc("profil",{p_klucz:n}).then(function(r){var d=r.data;if(!d||!d.id){toast("Nie udało się otworzyć rozmowy z tą osobą.",1);return}
  CZ.nowa=false;CZ.nq="";CZ.nl=null;CZ.msgs=null;CZ.p=d;CZ.st=null;CZ.avz=undefined;czOtworz(true,d.id)},function(){toast("Nie udało się otworzyć rozmowy.",1)})}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-cz]");
  if(CZ.menu&&!(e.target.closest&&e.target.closest(".twczmenu,.twczplus"))){CZ.menu=false;var mn=document.querySelector("#twczp .twczmenu");if(mn)mn.remove();var pl0=document.querySelector("#twczp .twczplus");if(pl0){pl0.classList.remove("on");pl0.setAttribute("aria-expanded","false")}}
  if(!t){var nap=e.target.closest&&e.target.closest("[data-act=czat]");if(nap){e.preventDefault();CZ.msgs=null;CZ.p=null;CZ.st=null;CZ.avz=undefined;czOtworz(true,nap.getAttribute("data-z"))}
    else if(CZ.open&&e.target.closest&&e.target.closest("#twczp [data-nav]")&&matchMedia("(max-width:760px)").matches)czOtworz(false);return}
  e.preventDefault();var a=t.getAttribute("data-cz");
  if(a==="zwin")czOtworz(false);
  else if(a==="otworz"){if(CZ.open){var pz=$("twczp");if(pz){pz.classList.remove("mig");void pz.offsetWidth;pz.classList.add("mig")}}else czOtworz(true)}
  else if(a==="lista"){CZ.z=null;CZ.nowa=false;CZ.msgs=null;czStan();czRys();czLaduj(false)}
  else if(a==="nowa"){CZ.nowa=true;CZ.z=null;CZ.nq="";CZ.nl=null;czRys(true)}
  else if(a==="wyslij")czWyslij();
  else if(a==="plus"){CZ.menu=!CZ.menu;emoClose();czRys()}
  else if(a==="foto"||a==="aparat"){CZ.menu=false;czRys();var fi=$("twczfile");if(fi){if(a==="aparat")fi.setAttribute("capture","environment");else fi.removeAttribute("capture");fi.click()}}   // (5.12) „Aparat” – na telefonie otwiera od razu aparat
  else if(a==="emoji"){CZ.menu=false;czRys();var pb=document.querySelector("#twczp .twczplus");if(pb){emoOpen(pb);pb.classList.remove("on")}}
  else if(a==="imgx"){if(!CZ.busy){CZ.img=null;czRys()}}
  else if(a.indexOf("nick:")===0)czDoNicku(a.slice(5));
  else if(a.indexOf("z:")===0){CZ.msgs=null;CZ.p=null;CZ.st=null;CZ.avz=undefined;czOtworz(true,a.slice(2))}});
// (5.12) „Aparat” przy wpisie i odpowiedzi (tylko telefon): to samo pole plików co „Zdjęcia”, ale z capture – telefon otwiera od razu aparat
document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;
  var c=t.closest("[data-cam]");if(c){e.preventDefault();var w=c.parentNode,fi=w&&w.querySelector(".twfile input");if(fi&&!fi.disabled){fi._cam=true;fi.setAttribute("capture","environment");fi.click();fi._cam=false}return}
  if(t.matches&&t.matches(".twfile input")&&!t._cam)t.removeAttribute("capture")},true);
document.addEventListener("change",function(e){var t=e.target;if(t&&t.id==="twczfile"){var f=t.files&&t.files[0];t.value="";czFoto(f)}});
document.addEventListener("input",function(e){var t=e.target;if(!t)return;
  if(t.id==="twczt"){CZ.draft[CZ.z]=t.value;czWys(t);var w=document.querySelector("#twczp .twczw");if(w)w.hidden=!t.value.trim()&&!CZ.img}
  else if(t.id==="twczq"){CZ.q=t.value;var l=document.querySelector("#twczp .twczl");if(l)l.innerHTML=czLista()}
  else if(t.id==="twczq2")czSzukajNick(t.value)});
document.addEventListener("keydown",function(e){if(e.target&&e.target.id==="twczt"&&e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&matchMedia("(pointer:fine)").matches){e.preventDefault();czWyslij()}
  else if(e.key==="Escape"&&CZ.open&&CZ.odp&&e.target&&e.target.closest&&e.target.closest("#twczp")){CZ.odp=null;czRys()}
  else if(e.key==="Escape"&&CZ.open&&e.target&&e.target.closest&&e.target.closest("#twczp")){czOtworz(false);var b=$("twcz");if(b)b.focus()}});
document.addEventListener("gp-auth",czAuth);
function czAuth(){var u=me();if(!u){CZ=czPusty();try{sessionStorage.removeItem("cz.s")}catch(e){}}czBtn();czNowe();
  // (3.12) ✉️ z paska u góry na innych stronach: /tawerna/?czat=1 (lista), ?czat=nowa (nowa rozmowa), ?czat=<id osoby> (rozmowa z nią)
  if(czParam())return;
  if(u&&!CZ.open){var s0=null;try{s0=JSON.parse(sessionStorage.getItem("cz.s")||"null")}catch(e){}if(s0&&s0.u===u.id&&!matchMedia("(max-width:760px)").matches){CZ.przyw=true;czOtworz(true,s0.z||null)}}}
setInterval(function(){if(!document.hidden&&!(window.GPNZ&&GPNZ.pomin("czatn",3e5)))czNowe()},30000);
// (1.01.2027) NA ŻYWO (powiad.js, GPNZ): nowa wiadomość, przeczytanie albo reakcja pokazuje się w otwartym czacie od razu, a nie po 8 s
document.addEventListener("gp-nazywo",function(e){var k=e.detail.k;if(!me()||k!=="msg"&&k!=="start")return;czNowe();if(CZ.open)czLaduj(false)});
function czParam(){var u=me(),qc=null;try{qc=new URLSearchParams(location.search).get("czat")}catch(e){}if(!u||!qc)return false;
  try{var U=new URL(location.href);U.searchParams.delete("czat");history.replaceState(history.state,"",U.pathname+U.search+U.hash)}catch(e){}
  window.__twCzat(/^[0-9a-f-]{36}$/i.test(qc)?qc:null,qc==="nowa");return true}
// (3.12) dla /powiad.js (🔔 ✉️ w pasku u góry): czat w okienku i wyzerowanie liczników po otwarciu powiadomień
window.__twCzat=function(z,nowa){if(z){CZ.msgs=null;CZ.p=null;CZ.st=null;CZ.avz=undefined}czOtworz(true,z||null);if(nowa){CZ.nowa=true;CZ.z=null;CZ.nq="";CZ.nl=null;czRys(true)}};
window.__twPrzeczytane=function(){ME.pn=0;ME.twn=0;ME.twSeen=Date.now();try{renderLeft();renderBottom()}catch(e){}};
document.addEventListener("visibilitychange",function(){if(!document.hidden)czNowe()});

// ---------- (14.12) 🔥 Super okazje: dział „d:okazje” – promocje z okazje.json (VPS, co 30 min, tylko oficjalne sklepy) + czat okazji ----------
// Najpierw z pamięci („ok.c” promocje, „ok.cz” czat – dane publiczne), plik i baza w tle; przerysowanie tylko przy zmianie (put).
var OKK="d:okazje",OKURL="https://statystyki.grypopolsku.pl/okazje.json",OKD=null,OKO={p:false,h:false},OKT=0,OKTM=null,OKC=null,OKCT=0,OKCP=0,OKCNR=0,OKZB=false,OKSEND=false;
try{OKD=JSON.parse(localStorage.getItem("ok.c")||"null")}catch(e){OKD=null}
// (18.12, właściciel) powrót ze strony gry (Wstecz) = to samo miejsce na liście: przed wyjściem zapisujemy kliknięty kafelek (ok.p, sessionStorage),
// po powrocie ustawiamy go w tym samym miejscu ekranu (kilka razy przez ~3 s, bo wyżej mogą dochodzić darmowe gry / ulubione); przewinięcie przez osobę przerywa
var OKPOW=null;
function okPozZap(r){try{var id=r&&r.getAttribute("data-okid")||"",ks=id?[].slice.call(document.querySelectorAll('.okk[data-okid="'+(window.CSS&&CSS.escape?CSS.escape(id):id)+'"]')):[];sessionStorage.setItem("ok.p",JSON.stringify({id:id,i:ks.indexOf(r),top:r?Math.round(r.getBoundingClientRect().top):0,y:Math.round(window.scrollY),n:OKO.n||0,t:Date.now()}))}catch(e){}}
if(OKP){try{var okNav=(performance.getEntriesByType&&performance.getEntriesByType("navigation")[0]||{}).type,okPz=JSON.parse(sessionStorage.getItem("ok.p")||"null");
  if(okNav==="back_forward"&&okPz&&Date.now()-okPz.t<36e5){OKPOW=okPz;OKO.n=okPz.n||0;if("scrollRestoration" in history)history.scrollRestoration="manual"}}catch(e){}
  window.addEventListener("pagehide",function(){try{var o=JSON.parse(sessionStorage.getItem("ok.p")||"null");if(!o||Date.now()-o.t>5000)okPozZap(null)}catch(e){}});
  if(OKPOW){var okPozStop=function(){OKPOW=null};["wheel","touchstart","keydown","mousedown"].forEach(function(n){window.addEventListener(n,okPozStop,{once:true,passive:true})});
    var okPoz=function(){var p=OKPOW;if(!p)return;var el=null;if(p.id){var ks=document.querySelectorAll('.okk[data-okid="'+(window.CSS&&CSS.escape?CSS.escape(p.id):p.id)+'"]');el=ks[p.i]||ks[0]||null}
      if(el)window.scrollTo(0,Math.max(0,Math.round(window.scrollY+el.getBoundingClientRect().top-p.top)));else if(!p.id&&document.documentElement.scrollHeight>p.y+innerHeight/2)window.scrollTo(0,p.y)};
    [0,150,400,800,1300,2000,3000].forEach(function(ms){setTimeout(function(){requestAnimationFrame(okPoz)},ms)});setTimeout(function(){OKPOW=null},3200)}}
try{OKC=JSON.parse(localStorage.getItem("ok.cz")||"null")}catch(e){OKC=null}
function okJest(){return S.view==="feed"&&S.gra===OKK&&!S.tryb&&!!$("okz")}
function okZl(v){v=+v;if(!isFinite(v))return "";return (v===0?"0":v.toFixed(2).replace(".",","))+" zł"}
function okDo(s){if(!s)return "";var d=new Date(s);if(isNaN(d))return "";var h=d.getHours(),m=d.getMinutes();
  return "do "+("0"+d.getDate()).slice(-2)+"."+("0"+(d.getMonth()+1)).slice(-2)+(h||m?", "+h+":"+("0"+m).slice(-2):"")}
function okUrl(u){return /^https:\/\//i.test(u||"")?String(u):""}
function okWiek(){if(!OKD||!OKD.t)return null;var t=new Date(OKD.t);return isNaN(t)?null:(Date.now()-t)/60000}
function okOds(){var m=okWiek();if(m==null)return "";if(m>75){var d=new Date(OKD.t);return '<span class="oklive off">⏸ dane z '+d.getHours()+':'+("0"+d.getMinutes()).slice(-2)+'</span>'}
  m=Math.max(0,Math.floor(m));return '<span class="oklive"><i></i>LIVE</span><span class="ods">odświeżono '+(m<1?"przed chwilą":m+" min temu")+'</span>'}
// (14.12 wieczorem) nowy wygląd jak na dużych stronach z promocjami: zakładki Okazje / Czat / Wpisy, kafelki (albo lista), filtry, sklepy, sortowanie, wyszukiwarka, odliczanie
// Ustawienia widoku w pamięci „ok.u” (zakładka, filtr, sklep, sortowanie, kafelki/lista) – po F5 od razu ta sama zakładka, bez mignięcia.
var OKU={tab:"d",f:"",sk:"",sort:"pop",v:"k",j:"",mam:""},OKQ="",OKCN=0;try{var oku=JSON.parse(localStorage.getItem("ok.u")||"null");if(oku)Object.keys(OKU).forEach(function(k){if(typeof oku[k]==="string")OKU[k]=oku[k]});OKU.j=OKU.j.replace(/[^dnsl]/g,"");OKU.v="k";OKU.sk=OKU.sk==="-"?"-":OKU.sk.split(",").filter(function(k){return /^[a-z]+$/.test(k)}).join(",")}catch(e){}   // (17.12) sklepy: "" = wszystkie zaznaczone (pierwsze wejście), "-" = żaden; wybór zapamiętany tylko w tej przeglądarce (ok.u)
if(!/^[docw]$/.test(OKU.tab))OKU.tab="d";
// (16.12 wieczorem) „🎁 Za darmo teraz” – osobno od Tawerny (prośba właściciela: wpisy bota zaśmiecały Tawernę). Bot FreeStuff (funkcja darmowe-gry v5)
// zapisuje gry tylko w tabeli darmowe_gry (pole dane: link, img, cena, s = gra u nas, pl), strona czyta je przez RPC darmowe_gry_teraz; pamięć ok.dr2
var OKDR=null,OKDRT=0,OKDRB=false,OKCB=false;try{OKDR=JSON.parse(localStorage.getItem("ok.dr2")||"null")}catch(e){}
// (29.12) lista wpisana w stronę przez automat (#okdr0, tawerna.mjs) – gdy przeglądarka nie ma swojej albo ma starszą (ok.drt = kiedy zapisana); bez tego strona zjeżdżała po odpowiedzi bazy
try{var okd0=$("okdr0");if(okd0&&(!OKDR||+(localStorage.getItem("ok.drt")||0)<Date.parse(document.lastModified)-6e5)){okd0=JSON.parse(okd0.textContent);if(Array.isArray(okd0))OKDR=okd0}}catch(e){}
function okDarmoLad(){if(!sb||Date.now()-OKDRT<60000)return;OKDRT=Date.now();
  var zle=function(){OKDRT=Date.now()-45000;OKDRB=true;if(!OKDR)okDarmoRys()};   // (28.12) komunikat zamiast pustych ramek, ponowna próba po 15 s (okTik)
  sb.rpc("darmowe_gry_teraz").then(function(r){if(r.error||!Array.isArray(r.data))return zle();OKDRB=false;var s=JSON.stringify(r.data);try{localStorage.setItem("ok.dr2",s);localStorage.setItem("ok.drt",Date.now())}catch(e){}if(s===JSON.stringify(OKDR))return;OKDR=r.data;okDarmoRys();okTabsRys()},zle)}
var OKLP={};
function okDarmoSk(u,t){var x=okBez((u||"")+" "+(t||""));return /s\.team|steam/.test(x)?"Steam":/epic/.test(x)?"Epic Games":/gog/.test(x)?"GOG":/ubisoft/.test(x)?"Ubisoft":/xbox|microsoft/.test(x)?"Microsoft":/prime|amazon/.test(x)?"Prime Gaming":/itch\.io/.test(x)?"itch.io":""}
function okDarmoLista(){var teraz=Date.now(),a=(OKDR||[]).map(function(r){var d=r&&r.dane||{},u=okUrl(d.link)||"",x={id:+r.produkt||0,n:String(r.tytul||""),u:u,cena:String(d.cena||""),chw:!!r.chwila,ts:r.do_kiedy?new Date(r.do_kiedy).getTime():0,
      sk:okDarmoSk(u,r.sklep),img:okUrl(d.img)||"",s:/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.s||"")?d.s:"",pl:!!d.pl};
    if(!x.img){var sm=u.match(/(?:s\.team\/a\/|steampowered\.com\/app\/)(\d+)/);if(sm)x.img="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/"+sm[1]+"/header.jpg"}
    var nm=u.match(/grypopolsku\.pl\/aktualnosci\/([^\/?#]+)/),ng=nm&&gra("news:"+nm[1]);if(ng&&ng.img)x.img=ng.img;if(!x.img&&OKLP[u]&&OKLP[u].img)x.img=OKLP[u].img;return x});
  return a.filter(function(x){return x.n&&x.u&&(!x.ts||x.ts>teraz)}).sort(function(p,q){return (p.chw-q.chw)||((p.ts||9e15)-(q.ts||9e15))})}
function okDarmoLP(){var u=[];okDarmoLista().forEach(function(x){if(!x.img&&x.u&&!/grypopolsku\.pl/.test(x.u)&&!(x.u in OKLP))u.push(x.u)});if(!u.length||!sb)return;u.forEach(function(x){OKLP[x]=null});
  sb.from("link_podglad").select("url,dane").in("url",u).then(function(r){(r.data||[]).forEach(function(z){OKLP[z.url]=z.dane||{}});okDarmoRys()},function(){})}
function okDarmoKafel(x){var dd=x.ts?new Date(x.ts):null,dt=dd?dd.toLocaleDateString("pl-PL",{day:"numeric",month:"long"})+(dd.getHours()||dd.getMinutes()?", "+dd.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"}):""):"",k=okSkK(x.sk);
  return '<div class="okfc" role="link" tabindex="0" data-oku="'+esc(x.u)+'" title="'+(x.chw?'Zagraj za darmo':'Odbierz za darmo')+(x.sk?' – '+esc(x.sk):'')+'">'+
    '<div class="okfi">'+(x.img?'<img src="'+esc(x.img)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'<b>'+oki("gift")+'</b>')+'<span class="okfb'+(x.chw?' chw':'')+'">'+(x.chw?'GRAJ ZA DARMO':'ZA DARMO NA ZAWSZE')+'</span>'+(isAdmin()&&x.id?'<button type="button" class="okfdel" data-okdel="'+x.id+'" data-okdn="'+esc(x.n)+'" title="Usuń z „Za darmo teraz” (tylko admin)" aria-label="Usuń">✕</button>':'')+'</div>'+
    '<div class="okfx"><b class="okfn">'+(x.s?'<a href="/gra/'+encodeURIComponent(x.s)+'/" title="Strona gry na GryPoPolsku.pl">'+esc(x.n)+'</a>':esc(x.n))+'</b>'+
      '<span class="okfm">'+(x.sk?'<span class="oksk">'+(k?okSkIk(k):'')+esc(x.sk)+'</span>':'')+(dt?'<span>'+(x.chw?'grasz do ':'odbierz do ')+esc(dt)+'</span>':'')+'</span>'+
      (x.s?'<span class="okfm"><span class="okjz '+(x.pl?'n':'s')+'">'+(x.pl?'Gra ma polską wersję':'Spolszczenie u nas')+'</span></span>':'')+
      '<span class="okfp">'+(x.cena?'<s>'+esc(x.cena)+'</s>':'')+'<b>0 zł</b>'+(x.ts?okIle(new Date(x.ts).toISOString()):'')+'</span>'+
      '<span class="okfa"><span class="okfcta">'+(x.chw?'Zagraj ↗':'Odbierz ↗')+'</span></span></div></div>'}
// (29.12, właściciel) „Do sprawdzenia” – darmowe gry z Epic znalezione przez IsThereAnyDeal: część jest niedostępna w Polsce, a sklep Epic nie wpuszcza botów,
// więc admin otwiera grę w sklepie i klika „Dodaj” (kafelek + Discord) albo „Odrzuć”. Widzi tylko admin; funkcja darmowe-gry {akcja:"czekajace"|"zatwierdz"|"odrzuc"}, pamięć ok.dcz
var OKCZ=[],OKCZT=0,OKCZB={};try{OKCZ=JSON.parse(localStorage.getItem("ok.dcz")||"[]");if(!Array.isArray(OKCZ))OKCZ=[]}catch(e){OKCZ=[]}
function okCzZap(){try{localStorage.setItem("ok.dcz",JSON.stringify(OKCZ))}catch(e){}}
function okCzLad(){if(!sb||!me()||!isAdmin()||Date.now()-OKCZT<300000)return;OKCZT=Date.now();var zle=function(){OKCZT=Date.now()-240000};   // błąd = ponów po minucie
  sb.functions.invoke("darmowe-gry",{body:{akcja:"czekajace"}}).then(fnBlad).then(function(d){if(!d||!Array.isArray(d.gry))return zle();if(JSON.stringify(d.gry)===JSON.stringify(OKCZ))return;OKCZ=d.gry;okCzZap();okDarmoRys()}).catch(zle)}
function okCzHtml(){if(!isAdmin())return "";var a=OKCZ.filter(function(r){return r&&r.tytul&&okUrl((r.dane||{}).link)&&(!r.do_kiedy||new Date(r.do_kiedy).getTime()>Date.now())});if(!a.length)return "";
  return '<div class="okcz"><div class="okczh"><b>Do sprawdzenia</b><small>'+a.length+'</small><span>Widzisz to tylko Ty. Otwórz grę w Epic i zobacz, czy da się ją odebrać w Polsce.</span></div>'+a.map(function(r){var d=r.dane||{},id=+r.produkt,b=OKCZB[id],im=okUrl(d.img),dd=r.do_kiedy?new Date(r.do_kiedy).toLocaleDateString("pl-PL",{day:"numeric",month:"long"}):"";
    return '<div class="okczr"><span class="okczi">'+(im?'<img src="'+esc(im)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span><span class="okczn"><b>'+esc(r.tytul)+'</b><small>'+[r.sklep?esc(r.sklep):"",dd?"do "+esc(dd):"",d.cena?"zwykle "+esc(d.cena):""].filter(Boolean).join(" · ")+'</small></span>'+
      '<span class="okczb"><a class="okczo" href="'+esc(okUrl(d.link))+'" target="_blank" rel="noopener">Otwórz w Epic ↗</a><button type="button" class="okczd" data-okcz="zatwierdz" data-okczi="'+id+'"'+(b?' disabled':'')+' title="Pokaż wszystkim na stronie i ogłoś na Discordzie">'+(b==="zatwierdz"?'Dodaję…':'✓ Dodaj')+'</button>'+
      '<button type="button" class="okczx" data-okcz="odrzuc" data-okczi="'+id+'"'+(b?' disabled':'')+' title="Niedostępna w Polsce – nie pokazuj jej więcej">'+(b==="odrzuc"?'Odrzucam…':'✕ Odrzuć')+'</button></span></div>'}).join("")+'</div>'}
function okCzKlik(id,ak){if(!sb||!isAdmin()||OKCZB[id])return;var g=OKCZ.filter(function(r){return +r.produkt===id})[0];if(!g)return;OKCZB[id]=ak;okDarmoRys();
  sb.functions.invoke("darmowe-gry",{body:{akcja:ak,produkt:id}}).then(fnBlad).then(function(d){delete OKCZB[id];OKCZ=OKCZ.filter(function(r){return +r.produkt!==id});okCzZap();okDarmoRys();
      toast(ak==="odrzuc"?"Odrzucono „"+g.tytul+"”.":"Dodano „"+g.tytul+"”"+(d&&d.discord?" i ogłoszono na Discordzie.":". Ogłoszenie na Discordzie się nie udało."));if(ak==="zatwierdz"){OKDRT=0;okDarmoLad()}})
    .catch(function(e){delete OKCZB[id];okDarmoRys();toast("Nie udało się: "+plErr(e));OKCZT=0;okCzLad()})}
function okDarmoRys(){var el=$("okdr");if(!el)return;var a=okDarmoLista();if(OKDR)okDarmoLP();
  put(el,'<div class="oksec okfh">'+oki("gift")+'<b>Za darmo teraz</b>'+(a.length?'<small>'+a.length+'</small>':'')+'<span class="okse">– odbierz, zanim się skończy; gry „na zawsze” zostają na koncie</span>'+(isAdmin()?'<button type="button" class="okfadd" data-okadd="1" title="Bot nie znalazł darmowej gry? Dodaj ją ręcznie (widzi tylko admin)">+ Dodaj darmową grę</button>':'')+'</div>'+okCzHtml()+
    (a.length?'<div class="okfr">'+a.map(okDarmoKafel).join("")+'</div>':OKDR?'<p class="okfnone">Teraz nie ma darmowych gier. Gdy jakaś się pojawi, zobaczysz ją tutaj.</p>':OKDRB?'<div class="okfr"><div class="okfsk okfzle">Nie udało się wczytać darmowych gier. Za chwilę spróbuję jeszcze raz.</div></div>':'<div class="okfr"><div class="twsk okfsk"></div><div class="twsk okfsk"></div><div class="twsk okfsk"></div></div>'))}
// (16.12 wieczorem, prośba właściciela) admin dodaje darmową grę ręcznie, gdy bot FreeStuff jej nie znalazł (np. Skull and Bones) – funkcja darmowe-gry v6
// {akcja:"podglad"} = nazwa i obrazek ze strony sklepu (podpowiedź), {akcja:"dodaj"} = zapis + ew. ogłoszenie na #gry-za-darmo, {akcja:"usun"} = koniec daty
var OKDSK=["Steam","Epic Games Store","GOG","Prime Gaming","Ubisoft Store","EA app","Humble Bundle","itch.io"];
function okDarmoSkF(u){var x=okBez(u||"");return /s\.team|steampowered|steamcommunity/.test(x)?"Steam":/epicgames/.test(x)?"Epic Games Store":/gog\.com/.test(x)?"GOG":/amazon|primegaming|gaming\.amazon/.test(x)?"Prime Gaming":/ubisoft|ubi\.com/.test(x)?"Ubisoft Store":/ea\.com|origin\.com/.test(x)?"EA app":/humblebundle/.test(x)?"Humble Bundle":/itch\.io/.test(x)?"itch.io":""}
function okDarmoForm(){if(!isAdmin()||!sb)return;var o=document.createElement("div");o.className="twov";
  o.innerHTML='<div class="twdlg twdzdlg okfdlg" role="dialog" aria-modal="true" aria-label="Dodaj darmową grę"><h3>'+oki("gift")+' Dodaj darmową grę</h3>'+
    '<label class="twdzf">Link do gry w sklepie<input class="twin" id="okdl" type="url" maxlength="500" placeholder="https://store.steampowered.com/app/… albo https://store.epicgames.com/…"></label>'+
    '<div class="twdzr"><label class="twdzf">Nazwa gry<input class="twin" id="okdn" maxlength="120" placeholder="np. Skull and Bones"></label>'+
    '<label class="twdzf okfsel">Sklep<select class="twin" id="okds">'+OKDSK.map(function(n){return '<option>'+esc(n)+'</option>'}).join("")+'<option value="">Inny</option></select></label></div>'+
    '<div class="okfrz" role="radiogroup" aria-label="Rodzaj"><label><input type="radio" name="okdr" value="0" checked> <b>Na zawsze</b> <small>odbierasz i gra zostaje na koncie</small></label>'+
      '<label><input type="radio" name="okdr" value="1"> <b>Granie przez chwilę</b> <small>np. darmowy weekend</small></label></div>'+
    '<div class="twdzr"><label class="twdzf">Do kiedy (Twój czas)<input class="twin" id="okdd" type="datetime-local"></label>'+
    '<label class="twdzf"><span>Zwykła cena <small>(nieobowiązkowo)</small></span><input class="twin" id="okdc" maxlength="20" placeholder="np. 129,99 zł"></label></div>'+
    '<p class="twdza okfdd">Bez daty gra zniknie z listy sama po 14 dniach.</p>'+
    '<label class="twdzf"><span>Obrazek <small>(adres; dla Steama nie trzeba)</small></span><input class="twin" id="okdi" type="url" maxlength="500" placeholder="https://…"></label>'+
    '<div class="okfpv" id="okdp" hidden></div>'+
    '<label class="twdzch"><input type="checkbox" id="okdx" checked> Ogłoś na Discordzie (#🎁・gry-za-darmo)</label>'+
    '<p class="twerr" id="okde" hidden></p><div class="twrow"><button type="button" class="twsmall" data-k="0">Anuluj</button><button type="button" class="twpub" data-k="1">Dodaj</button></div></div>';
  var ost="";function end(){document.removeEventListener("keydown",kd);o.remove()}function kd(e){if(e.key==="Escape")end()}
  function err(m){var e=$("okde");e.textContent=m;e.hidden=!m}
  function pv(){var i=okUrl($("okdi").value.trim()),l=$("okdl").value.trim(),sm=l.match(/(?:s\.team\/a\/|steampowered\.com\/app\/)(\d+)/),src=i||(sm?"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/"+sm[1]+"/header.jpg":""),p=$("okdp");
    p.hidden=!src;p.innerHTML=src?'<img src="'+esc(src)+'" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.hidden=true">':""}
  function link(){var l=$("okdl").value.trim();if(!/^https:\/\/\S+\.\S+/.test(l)||l===ost)return;ost=l;var sk=okDarmoSkF(l);if(sk)$("okds").value=sk;pv();
    sb.functions.invoke("darmowe-gry",{body:{akcja:"podglad",link:l}}).then(fnBlad).then(function(d){if(!d||ost!==l)return;
      if(d.t&&!$("okdn").value.trim())$("okdn").value=d.t;if(d.img&&!$("okdi").value.trim()&&!/steampowered|s\.team/.test(l)){$("okdi").value=d.img;pv()}}).catch(function(){})}
  o.addEventListener("input",function(e){if(e.target.id==="okdl")link();if(e.target.id==="okdi")pv()});
  o.onclick=function(e){if(e.target===o){end();return}var b=e.target.closest("[data-k]");if(!b)return;if(b.getAttribute("data-k")!=="1"){end();return}
    var l=$("okdl").value.trim(),n=$("okdn").value.replace(/\s+/g," ").trim(),dv=$("okdd").value,dd=dv?new Date(dv):null,ch=!!o.querySelector('input[name="okdr"]:checked[value="1"]');
    if(!/^https:\/\/\S+\.\S+/.test(l))return err("Wklej link do gry w sklepie (zaczyna się od https://).");if(n.length<2)return err("Wpisz nazwę gry.");
    if(dd&&(isNaN(dd)||dd.getTime()<Date.now()))return err("Data końca musi być w przyszłości.");err("");
    b.disabled=true;b.textContent="Dodaję…";
    sb.functions.invoke("darmowe-gry",{body:{akcja:"dodaj",link:l,tytul:n,sklep:$("okds").value,chwila:ch,do:dd?dd.toISOString():null,cena:$("okdc").value.trim(),img:$("okdi").value.trim(),discord:$("okdx").checked}}).then(fnBlad)
      .then(function(d){end();toast("Dodano „"+n+"” do Za darmo teraz"+(d&&d.discord?" i ogłoszono na Discordzie.":"."));OKDRT=0;okDarmoLad()})
      .catch(function(e2){b.disabled=false;b.textContent="Dodaj";err("Nie udało się: "+plErr(e2))})};
  document.addEventListener("keydown",kd);document.body.appendChild(o);$("okdl").focus()}
function okDarmoUsun(id,n){if(!isAdmin()||!sb)return;var o=document.createElement("div");o.className="twov";
  o.innerHTML='<div class="twdlg twdzdlg" role="dialog" aria-modal="true" aria-label="Usuń darmową grę"><h3>Usunąć z „Za darmo teraz”?</h3><p>„'+esc(n)+'” zniknie z listy na stronie. Wiadomość na Discordzie zostaje.</p>'+
    '<p class="twerr" id="okue" hidden></p><div class="twrow"><button type="button" class="twsmall" data-k="0">Anuluj</button><button type="button" class="twpub" data-k="1">Usuń</button></div></div>';
  function end(){document.removeEventListener("keydown",kd);o.remove()}function kd(e){if(e.key==="Escape")end()}
  o.onclick=function(e){if(e.target===o){end();return}var b=e.target.closest("[data-k]");if(!b)return;if(b.getAttribute("data-k")!=="1"){end();return}b.disabled=true;
    sb.functions.invoke("darmowe-gry",{body:{akcja:"usun",produkt:id}}).then(fnBlad).then(function(){end();OKDR=(OKDR||[]).filter(function(r){return +r.produkt!==id});try{localStorage.setItem("ok.dr2",JSON.stringify(OKDR))}catch(z){}okDarmoRys();okTabsRys();toast("Usunięto „"+n+"”.");OKDRT=0;okDarmoLad()})
      .catch(function(e2){b.disabled=false;var x=$("okue");x.textContent="Nie udało się: "+plErr(e2);x.hidden=false})};
  document.addEventListener("keydown",kd);document.body.appendChild(o)}
document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;if(t.closest("[data-okadd]")){e.preventDefault();okDarmoForm();return}
  var c=t.closest("[data-okcz]");if(c){e.preventDefault();okCzKlik(+c.getAttribute("data-okczi"),c.getAttribute("data-okcz"));return}
  var d=t.closest("[data-okdel]");if(d){e.preventDefault();e.stopPropagation();okDarmoUsun(+d.getAttribute("data-okdel"),d.getAttribute("data-okdn")||"")}},true);
function okUZap(){try{localStorage.setItem("ok.u",JSON.stringify(OKU))}catch(e){}}
var OKSK={steam:["Steam","#171a21","#fff","S"],gog:["GOG","#fff","#86328a","G"],epic:["Epic Games","#2b2b2b","#fff","E"],microsoft:["Microsoft","#262626","#fff","M"],ea:["EA","#ff4747","#fff","EA"],ubisoft:["Ubisoft","#0070ff","#fff","U"],battle:["Battle.net","#148eff","#fff","B"]};
function okSkOn(k){return !!k&&(!OKU.sk||OKU.sk.split(",").indexOf(k)>=0)}
// (17.12) baner dużej wyprzedaży nad „Za darmo teraz”: 3 dni przed startem odliczanie do startu, w trakcie do końca, po końcu znika. Daty sprawdzone (Steam: 17.12 10:00 PT – 4.01 10:00 PT).
var OKWYP=[{n:"Zimowa wyprzedaż Steam",k:"steam",ik:"snow",od:"2026-12-17T18:00:00Z",do:"2027-01-04T18:00:00Z",url:"https://store.steampowered.com/"}];
function okWypAkt(){var t=Date.now();return OKWYP.filter(function(w){return t<Date.parse(w.do)&&t>Date.parse(w.od)-3*864e5})[0]}
function okWypCzas(ms){var m=Math.max(1,Math.ceil(ms/6e4)),d=Math.floor(m/1440),h=Math.floor(m%1440/60),mi=m%60;return d?d+" "+(d===1?"dzień":"dni")+(h?" "+h+" godz.":""):h?h+" godz."+(mi?" "+mi+" min":""):mi+" min"}
function okWypData(ms){var o={timeZone:"Europe/Warsaw"},d=new Date(ms),dz=function(x){return x.toLocaleDateString("pl-PL",o)};var g=d.toLocaleTimeString("pl-PL",{timeZone:"Europe/Warsaw",hour:"2-digit",minute:"2-digit"});return (dz(d)===dz(new Date())?"dziś":d.toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long"}))+" o "+g}
function okWypTxt(w){var t=Date.now(),a=Date.parse(w.od),b=Date.parse(w.do);return t<a?"startuje "+okWypData(a)+" · za <b>"+okWypCzas(a-t)+"</b>":"trwa do "+okWypData(b)+" · zostało <b>"+okWypCzas(b-t)+"</b>"}
function okWypHtml(){var w=okWypAkt();if(!w)return "";var st=Date.now()>=Date.parse(w.od);
  return '<div class="okwyp" id="okwyp" data-st="'+(st?1:0)+'"><span class="okwi" aria-hidden="true">'+oki(w.ik)+'</span><div class="okwt"><b>'+esc(w.n)+'</b><span id="okwc">'+okWypTxt(w)+'</span></div><div class="okwbt">'+(st?'<button type="button" class="okwb" data-okwyp="'+w.k+'">Pokaż promocje ze Steam</button>':'')+'<a class="okwb2" href="'+w.url+'" target="_blank" rel="noopener">Otwórz Steam ↗</a></div></div>'}
function okWypTik(){var e=$("okwyp"),w=okWypAkt();if(!e){return}if(!w){e.remove();return}var st=Date.now()>=Date.parse(w.od)?"1":"0";if(e.getAttribute("data-st")!==st){e.outerHTML=okWypHtml();return}var c=$("okwc"),h=okWypTxt(w);if(c&&c.innerHTML!==h)c.innerHTML=h}
function okSkWsz(){var sk=[];okWsz().forEach(function(x){var k=okSkK(x.g.sklep);if(k&&sk.indexOf(k)<0)sk.push(k)});return sk}   // (16.12) kilka sklepów naraz – OKU.sk = "steam,gog"
function okSkK(n){n=String(n||"").toLowerCase();return /steam/.test(n)?"steam":/gog/.test(n)?"gog":/epic/.test(n)?"epic":/microsoft|xbox/.test(n)?"microsoft":/^ea\b|origin/.test(n)?"ea":/ubisoft/.test(n)?"ubisoft":/battle|blizzard/.test(n)?"battle":""}
// (17.12, prośba właściciela) prawdziwe logo sklepów zamiast liter – ścieżki SVG z Simple Icons (CC0); Microsoft = 4 kwadraty
var OKSKP={"steam":"M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z","gog":"M7.15 15.24H4.36a.4.4 0 0 0-.4.4v2c0 .21.18.4.4.4h2.8v1.32h-3.5c-.56 0-1.02-.46-1.02-1.03v-3.39c0-.56.46-1.02 1.03-1.02h3.48v1.32zM8.16 11.54c0 .58-.47 1.05-1.05 1.05H2.63v-1.35h3.78a.4.4 0 0 0 .4-.4V6.39a.4.4 0 0 0-.4-.4H4.39a.4.4 0 0 0-.41.4v2.02c0 .23.18.4.4.4H6v1.35H3.68c-.58 0-1.05-.46-1.05-1.04V5.68c0-.57.47-1.04 1.05-1.04H7.1c.58 0 1.05.47 1.05 1.04v5.86zM21.36 19.36h-1.32v-4.12h-.93a.4.4 0 0 0-.4.4v3.72h-1.33v-4.12h-.93a.4.4 0 0 0-.4.4v3.72h-1.33v-4.42c0-.56.46-1.02 1.03-1.02h5.61v5.44zM21.37 11.54c0 .58-.47 1.05-1.05 1.05h-4.48v-1.35h3.78a.4.4 0 0 0 .4-.4V6.39a.4.4 0 0 0-.4-.4h-2.03a.4.4 0 0 0-.4.4v2.02c0 .23.18.4.4.4h1.62v1.35H16.9c-.58 0-1.05-.46-1.05-1.04V5.68c0-.57.47-1.04 1.05-1.04h3.43c.58 0 1.05.47 1.05 1.04v5.86zM13.72 4.64h-3.44c-.58 0-1.04.47-1.04 1.04v3.44c0 .58.46 1.04 1.04 1.04h3.44c.57 0 1.04-.46 1.04-1.04V5.68c0-.57-.47-1.04-1.04-1.04m-.3 1.75v2.02a.4.4 0 0 1-.4.4h-2.03a.4.4 0 0 1-.4-.4V6.4c0-.22.17-.4.4-.4H13c.23 0 .4.18.4.4zM12.63 13.92H9.24c-.57 0-1.03.46-1.03 1.02v3.39c0 .57.46 1.03 1.03 1.03h3.39c.57 0 1.03-.46 1.03-1.03v-3.39c0-.56-.46-1.02-1.03-1.02m-.3 1.72v2a.4.4 0 0 1-.4.4v-.01H9.94a.4.4 0 0 1-.4-.4v-1.99c0-.22.18-.4.4-.4h2c.22 0 .4.18.4.4zM23.49 1.1a1.74 1.74 0 0 0-1.24-.52H1.75A1.74 1.74 0 0 0 0 2.33v19.34a1.74 1.74 0 0 0 1.75 1.75h20.5A1.74 1.74 0 0 0 24 21.67V2.33c0-.48-.2-.92-.51-1.24m0 20.58a1.23 1.23 0 0 1-1.24 1.24H1.75A1.23 1.23 0 0 1 .5 21.67V2.33a1.23 1.23 0 0 1 1.24-1.24h20.5a1.24 1.24 0 0 1 1.24 1.24v19.34z","epic":"M3.537 0C2.165 0 1.66.506 1.66 1.879V18.44a4.262 4.262 0 00.02.433c.031.3.037.59.316.92.027.033.311.245.311.245.153.075.258.13.43.2l8.335 3.491c.433.199.614.276.928.27h.002c.314.006.495-.071.928-.27l8.335-3.492c.172-.07.277-.124.43-.2 0 0 .284-.211.311-.243.28-.33.285-.621.316-.92a4.261 4.261 0 00.02-.434V1.879c0-1.373-.506-1.88-1.878-1.88zm13.366 3.11h.68c1.138 0 1.688.553 1.688 1.696v1.88h-1.374v-1.8c0-.369-.17-.54-.523-.54h-.235c-.367 0-.537.17-.537.539v5.81c0 .369.17.54.537.54h.262c.353 0 .523-.171.523-.54V8.619h1.373v2.143c0 1.144-.562 1.71-1.7 1.71h-.694c-1.138 0-1.7-.566-1.7-1.71V4.82c0-1.144.562-1.709 1.7-1.709zm-12.186.08h3.114v1.274H6.117v2.603h1.648v1.275H6.117v2.774h1.74v1.275h-3.14zm3.816 0h2.198c1.138 0 1.7.564 1.7 1.708v2.445c0 1.144-.562 1.71-1.7 1.71h-.799v3.338h-1.4zm4.53 0h1.4v9.201h-1.4zm-3.13 1.235v3.392h.575c.354 0 .523-.171.523-.54V4.965c0-.368-.17-.54-.523-.54zm-3.74 10.147a1.708 1.708 0 01.591.108 1.745 1.745 0 01.49.299l-.452.546a1.247 1.247 0 00-.308-.195.91.91 0 00-.363-.068.658.658 0 00-.28.06.703.703 0 00-.224.163.783.783 0 00-.151.243.799.799 0 00-.056.299v.008a.852.852 0 00.056.31.7.7 0 00.157.245.736.736 0 00.238.16.774.774 0 00.303.058.79.79 0 00.445-.116v-.339h-.548v-.565H7.37v1.255a2.019 2.019 0 01-.524.307 1.789 1.789 0 01-.683.123 1.642 1.642 0 01-.602-.107 1.46 1.46 0 01-.478-.3 1.371 1.371 0 01-.318-.455 1.438 1.438 0 01-.115-.58v-.008a1.426 1.426 0 01.113-.57 1.449 1.449 0 01.312-.46 1.418 1.418 0 01.474-.309 1.58 1.58 0 01.598-.111 1.708 1.708 0 01.045 0zm11.963.008a2.006 2.006 0 01.612.094 1.61 1.61 0 01.507.277l-.386.546a1.562 1.562 0 00-.39-.205 1.178 1.178 0 00-.388-.07.347.347 0 00-.208.052.154.154 0 00-.07.127v.008a.158.158 0 00.022.084.198.198 0 00.076.066.831.831 0 00.147.06c.062.02.14.04.236.061a3.389 3.389 0 01.43.122 1.292 1.292 0 01.328.17.678.678 0 01.207.24.739.739 0 01.071.337v.008a.865.865 0 01-.081.382.82.82 0 01-.229.285 1.032 1.032 0 01-.353.18 1.606 1.606 0 01-.46.061 2.16 2.16 0 01-.71-.116 1.718 1.718 0 01-.593-.346l.43-.514c.277.223.578.335.9.335a.457.457 0 00.236-.05.157.157 0 00.082-.142v-.008a.15.15 0 00-.02-.077.204.204 0 00-.073-.066.753.753 0 00-.143-.062 2.45 2.45 0 00-.233-.062 5.036 5.036 0 01-.413-.113 1.26 1.26 0 01-.331-.16.72.72 0 01-.222-.243.73.73 0 01-.082-.36v-.008a.863.863 0 01.074-.359.794.794 0 01.214-.283 1.007 1.007 0 01.34-.185 1.423 1.423 0 01.448-.066 2.006 2.006 0 01.025 0zm-9.358.025h.742l1.183 2.81h-.825l-.203-.499H8.623l-.198.498h-.81zm2.197.02h.814l.663 1.08.663-1.08h.814v2.79h-.766v-1.602l-.711 1.091h-.016l-.707-1.083v1.593h-.754zm3.469 0h2.235v.658h-1.473v.422h1.334v.61h-1.334v.442h1.493v.658h-2.255zm-5.3.897l-.315.793h.624zm-1.145 5.19h8.014l-4.09 1.348z","ea":"M16.635 6.162l-5.928 9.377H4.24l1.508-2.3h4.024l1.474-2.335H2.264L.79 13.239h2.156L0 17.84h12.072l4.563-7.259 1.652 2.66h-1.401l-1.473 2.299h4.347l1.473 2.3H24zm-11.461.107L3.7 8.604l9.52-.035 1.474-2.3z","ubisoft":"M23.561 11.988C23.301-.304 6.954-4.89.656 6.634c.282.206.661.477.943.672a11.747 11.747 0 00-.976 3.067 11.885 11.885 0 00-.184 2.071C.439 18.818 5.621 24 12.005 24c6.385 0 11.556-5.17 11.556-11.556v-.455zm-20.27 2.06c-.152 1.246-.054 1.636-.054 1.788l-.282.098c-.108-.206-.37-.932-.488-1.908C2.163 10.308 4.7 6.96 8.57 6.33c3.544-.52 6.937 1.68 7.728 4.758l-.282.098c-.087-.087-.228-.336-.77-.878-4.281-4.281-11.002-2.32-11.956 3.74zm11.002 2.081a3.145 3.145 0 01-2.59 1.355 3.15 3.15 0 01-3.155-3.155 3.159 3.159 0 012.927-3.144c1.018-.043 1.972.51 2.416 1.398a2.58 2.58 0 01-.455 2.95c.293.205.575.4.856.595zm6.58.12c-1.669 3.782-5.106 5.766-8.77 5.712-7.034-.347-9.083-8.466-4.38-11.393l.207.206c-.076.108-.358.325-.791 1.182-.51 1.041-.672 2.081-.607 2.732.369 5.67 8.314 6.83 11.045 1.214C21.057 8.217 11.822.401 3.626 6.374l-.184-.184C5.599 2.808 9.816 1.3 13.837 2.309c6.147 1.55 9.453 7.956 7.035 13.94z","battle":"M18.94 8.296C15.9 6.892 11.534 6 7.426 6.332c.206-1.36.714-2.308 1.548-2.508 1.148-.275 2.4.48 3.594 1.854.782.102 1.71.28 2.355.429C12.747 2.013 9.828-.282 7.607.565c-1.688.644-2.553 2.97-2.448 6.094-2.2.468-3.915 1.3-5.013 2.495-.056.065-.181.227-.137.305.034.058.146-.008.194-.04 1.274-.89 2.904-1.373 5.027-1.676.303 3.333 1.713 7.56 4.055 10.952-1.28.502-2.356.536-2.946-.087-.812-.856-.784-2.318-.19-4.04a26.764 26.764 0 0 1-.807-2.254c-2.459 3.934-2.986 7.61-1.143 9.11 1.402 1.14 3.847.725 6.502-.926 1.505 1.672 3.083 2.74 4.667 3.094.084.015.287.043.332-.034.034-.06-.08-.124-.131-.149-1.408-.657-2.64-1.828-3.964-3.515 2.735-1.929 5.691-5.263 7.457-8.988 1.076.86 1.64 1.773 1.398 2.595-.336 1.131-1.615 1.84-3.403 2.185a27.697 27.697 0 0 1-1.548 1.826c4.634.16 8.08-1.22 8.458-3.565.286-1.786-1.295-3.696-4.053-5.17.696-2.139.832-4.04.346-5.588-.029-.08-.106-.27-.196-.27-.068 0-.067.13-.063.187.135 1.547-.263 3.2-1.062 5.19zm-8.533 9.869c-1.96-3.145-3.09-6.849-3.082-10.594 3.702-.124 7.474.748 10.714 2.627-1.743 3.269-4.385 6.1-7.633 7.966h.001z"};
function okSkIk(k){var s=OKSK[k];if(!s)return '';var sv=k==="microsoft"?'<svg viewBox="0 0 24 24"><path fill="#f25022" d="M1 1h10.5v10.5H1z"/><path fill="#7fba00" d="M12.5 1H23v10.5H12.5z"/><path fill="#00a4ef" d="M1 12.5h10.5V23H1z"/><path fill="#ffb900" d="M12.5 12.5H23V23H12.5z"/></svg>':OKSKP[k]?'<svg viewBox="0 0 24 24"><path fill="currentColor" d="'+OKSKP[k]+'"/></svg>':s[3];
  return '<i class="okski'+(sv.charAt(0)==="<"?' svg '+k:'')+'" style="background:'+s[1]+';color:'+s[2]+'" aria-hidden="true">'+sv+'</i>'}
function okSkN(g){var k=okSkK(g.sklep);return k?OKSK[k][0]:String(g.sklep||"")}
// (14.12 wieczorem) krok 2: 🔥 przy okazjach (okazje_ogien_lista / okazje_ogien_klik) + „Twoje ulubione w promocji” (tabela favorites).
// Z pamięci najpierw: „ok.f” {u, m: id → [ile, moj]} (liczby 🔥 + moje), „ok.ul” {u, k: [klucze ulubionych]} (prywatne – kasowane po wylogowaniu);
// zanim przyjdą, ulubione bierzemy z pamięci strony głównej „fav.k”. Baza w tle dopiero, gdy sesja jest znana (G.ready).
var OKF={u:"",m:{}},OKFB={},OKUL=null,OKCEL=null,OKDF=false;   // OKDF = świeży plik okazji w tej wizycie
function okGosc(){try{return !Object.keys(localStorage).some(function(k){return /^sb-.*-auth-token$/.test(k)})}catch(e){return true}}
function okUid(){var u=me();return u?u.id:okGosc()?"":(MEC&&MEC.u)||""}
try{var okf=JSON.parse(localStorage.getItem("ok.f")||"null");if(okf&&okf.m&&typeof okf.m==="object")OKF={u:String(okf.u||""),m:okf.m}}catch(e){}
try{var oul=JSON.parse(localStorage.getItem("ok.ul")||"null"),ou0=okUid();if(oul&&ou0&&oul.u===ou0&&Array.isArray(oul.k))OKUL=oul;else if(ou0){var ofk=JSON.parse(localStorage.getItem("fav.k")||"null");if(ofk&&ofk.u===ou0&&ofk.m)OKUL={u:ou0,k:Object.keys(ofk.m)}}}catch(e){}
try{OKCEL=new URLSearchParams(location.search).get("ok")||null;if(OKCEL&&!/^[\w-]{1,80}$/.test(OKCEL))OKCEL=null}catch(e){}   // link z powiadomienia 🔔: ?ok=<id> = pokaż tę okazję
function okFire(id){var f=OKF.m[id];return [f?+f[0]||0:0,!!(f&&f[1]&&OKF.u&&OKF.u===okUid())]}
function okOgBtn(id){var f=okFire(id);return '<button type="button" class="okog'+(f[1]?' on':'')+'" data-okog="'+esc(id)+'" aria-pressed="'+f[1]+'" title="'+(f[1]?'Cofnij 🔥':'Dobra okazja? Daj 🔥')+'">'+'<svg class="okogf" viewBox="3.6 1.4 16.8 19.6" aria-hidden="true"><path d="M12 1.8c.9 3.4 4.3 5.6 5.6 8.9 1.4 3.6-.2 8-4 9.3-3.6 1.3-7.8-.8-8.6-4.6-.5-2.4.3-4.6 1.8-6.2.2 1.5 1 2.6 2.2 3C8.6 8.3 10 4.6 12 1.8z" fill="#f0431f"/><path d="M12.4 11.2c.5 1.7 2.6 3 2.6 5.3 0 1.9-1.4 3.4-3.2 3.4s-3.1-1.3-3.1-3.1c0-1.4.8-2.4 1.6-3.1.1 1 .6 1.7 1.3 1.9-.2-1.6.2-3.2.8-4.4z" fill="#ffd23f"/></svg>'+(f[0]?'<b>'+f[0]+'</b>':'')+'</button>'}
function okFZap(){try{localStorage.setItem("ok.f",JSON.stringify(OKF))}catch(e){}}
function okFRys(){document.querySelectorAll("[data-okog]").forEach(function(b){var t=document.createElement("div");t.innerHTML=okOgBtn(b.getAttribute("data-okog"));var n=t.firstChild;if(b.outerHTML!==n.outerHTML){b.className=n.className;b.setAttribute("aria-pressed",n.getAttribute("aria-pressed"));b.title=n.title;b.innerHTML=n.innerHTML}})}
function okFLaduj(){if(!sb||!G.ready)return;var u=me(),uid=u?u.id:"";sb.rpc("okazje_ogien_lista").then(function(r){if(r.error||!Array.isArray(r.data))return;var m={};
  r.data.forEach(function(x){if(x&&x.id)m[x.id]=[+x.ile||0,!!x.moj]});var nw={u:uid,m:m};if(JSON.stringify(nw)===JSON.stringify(OKF))return;OKF=nw;okFZap();if(okJest()){if(OKU.sort==="hot")okWyn();else okFRys()}},function(){})}
// (17.12) zapisane okazje (przycisk z zakładką przy karcie) – tabela ulub_okazje {id, dane, dodano}; pamięć ok.zap {u, m:{id:{…dane, t}}} (prywatne) – od razu z pamięci, baza w tle
var OKZ=null;try{var okz0=JSON.parse(localStorage.getItem("ok.zap")||"null");if(okz0&&okz0.u&&okz0.m&&typeof okz0.m==="object")OKZ=okz0}catch(e){}
function okZapM(){return OKZ&&OKZ.u===okUid()?OKZ.m:null}
function okZapJest(id){var m=okZapM();return !!(m&&id&&m[id])}
function okZapIle(){var m=okZapM();return m?Object.keys(m).length:0}
// (30.12, właściciel) liczba przy „Zapisane” = tylko okazje, które trwają i które widać po kliknięciu (bez zakończonych i bez gier schowanych przez „Ukryj moje gry”)
function okZapGry(){var m=okZapM()||{},mm=OKU.mam?okMam():null,z={trwa:0,moje:0};if(!OKD||OKD.blad)return z;okWsz().forEach(function(x){if(!m[x.g.id])return;if(mm&&okJaMam(x,mm))z.moje++;else z.trwa++});return z}
function okZapT(on){return on?"Zapisane – kliknij, aby usunąć":"Zapisz okazję na później"}
function okZapBtn(id){var on=okZapJest(id);return '<button type="button" class="okzp'+(on?' on':'')+'" data-okzap="'+esc(id)+'" aria-pressed="'+on+'" title="'+okZapT(on)+'" aria-label="'+okZapT(on)+'">'+oki(on?"markf":"mark")+'</button>'}
function okZapZap(){try{if(OKZ)localStorage.setItem("ok.zap",JSON.stringify(OKZ));else localStorage.removeItem("ok.zap")}catch(e){}}
function okZapRys(){document.querySelectorAll("[data-okzap]").forEach(function(b){var on=okZapJest(b.getAttribute("data-okzap"));if(b.classList.contains("on")===on)return;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);b.title=okZapT(on);b.setAttribute("aria-label",okZapT(on));b.innerHTML=oki(on?"markf":"mark")});
  var n=okZapGry().trwa;document.querySelectorAll("[data-okzn]").forEach(function(e){var t=n?String(n):"";if(e.textContent!==t)e.textContent=t})}
function okZapDane(g){var d={};["n","img","sklep","url","cena","reg","cut","do","gra","fk","low","sa"].forEach(function(k){if(g[k]!=null&&g[k]!=="")d[k]=g[k]});return d}
function okZapLaduj(){var u=me();if(!sb||!G.ready)return;if(!u){if(OKZ){OKZ=null;okZapZap();if(okJest())okRys()}return}
  sb.from("ulub_okazje").select("id,dane,dodano").order("dodano",{ascending:false}).limit(300).then(function(r){if(r.error||!Array.isArray(r.data))return;var m={};
  r.data.forEach(function(x){if(x&&x.id)m[x.id]=Object.assign({},x.dane||{},{t:x.dodano})});var nw={u:u.id,m:m};if(JSON.stringify(nw)===JSON.stringify(OKZ))return;var by=okZapIle();OKZ=nw;okZapZap();
  if(okJest()){if(OKU.f==="zap"||!by!==!okZapIle())okRys();else okZapRys()}},function(){})}
function okUlKlucze(){return OKUL&&OKUL.u&&OKUL.u===okUid()?OKUL.k:null}
function okUlLaduj(){var u=me();if(!sb||!G.ready)return;if(!u){if(OKUL){OKUL=null;try{localStorage.removeItem("ok.ul")}catch(e){}if(okJest())okRys()}return}
  sb.from("favorites").select("game_key").limit(2000).then(function(r){if(r.error||!r.data)return;var nw={u:u.id,k:r.data.map(function(x){return String(x.game_key)}).sort()};
    if(JSON.stringify(nw)===JSON.stringify(OKUL))return;OKUL=nw;try{localStorage.setItem("ok.ul",JSON.stringify(nw))}catch(e){}if(okJest())okRys()},function(){})}
function okUlWsz(){var k=okUlKlucze();if(!k||!k.length)return [];var z={};k.forEach(function(x){z[x]=1});return okWsz().filter(function(x){return x.pl&&z[x.g.fk||x.g.gra]})}
function okIle(s){if(!s)return "";var h=(new Date(s)-Date.now())/36e5;if(!(h>0))return "";if(h<24)return '<span class="okcd pilne" title="'+esc(okDo(s))+'">'+oki("hour")+' kończy się za '+Math.max(1,Math.round(h))+' godz.</span>';
  var d=Math.round(h/24),dw=d%10>=2&&d%10<=4&&(d%100<10||d%100>=20);return '<span class="okcd" title="'+esc(okDo(s))+'">'+oki("hour")+' '+(d===1?"został 1 dzień":(dw?"zostały ":"zostało ")+d+" dni")+'</span>'}
function okBez(s){return String(s||"").toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
function okWsz(){if(!OKD||OKD.blad)return [];return (OKD.nasze||[]).map(function(g){return {g:g,pl:true}}).concat((OKD.hity||[]).map(function(g){return {g:g,pl:false}}))}
// (16.12, wątek Okazje) język polski i jakość ceny. jz ze Steama (VPS): „d” = polski dźwięk, „n” = polskie napisy/menu; sp = mamy fanowskie spolszczenie.
// Oficjalny polski wygrywa ze spolszczeniem (jeden znaczek na grę). l1 / l3 = najniższa cena z roku / 3 miesięcy (IsThereAnyDeal).
function okJzK(x){var g=x.g;return g.jz==="d"?"d":g.jz==="n"?"n":x.pl&&g.sp?"s":""}
var OKJZ={d:["PL dubbing","Oficjalnie po polsku: dźwięk i napisy (dane ze Steama)"],n:["PL napisy","Oficjalnie polskie napisy i menu, dźwięk w innym języku (dane ze Steama)"],s:["Spolszczenie u nas","Gra nie ma polskiego – mamy do niej fanowskie spolszczenie"]};
// (18.12) polski lektor AI z katalogu (pole lk z VPS: l = LoreSpeak, g = GameReader) – logo obok znaczka języka
function okLkK(x){return !!(x&&x.pl&&typeof x.g.lk==="string"&&/[lg]/.test(x.g.lk))}
function okLk(x){var k=x&&x.pl&&typeof x.g.lk==="string"?x.g.lk:"",n=[],h="";if(k.indexOf("l")>=0){n.push("LoreSpeak");h+='<img src="/img/lorespeak.png" alt="LoreSpeak" loading="lazy">'}if(k.indexOf("g")>=0){n.push("GameReader");h+='<img src="/img/gamereader.png" alt="GameReader" loading="lazy">'}
  return h?'<span class="oklk'+(n.length>1?' dw':'')+'" title="Do tej gry jest polski lektor AI – '+n.join(" i ")+' (link na stronie gry)"><em>Lektor</em>'+h+'</span>':''}
function okJz(x){var k=okJzK(x);return k?'<span class="okjz '+k+'" title="'+esc(OKJZ[k][1])+'">'+OKJZ[k][0]+'</span>':''}
function okJak(g){if(g.darmo)return "";if(g.hl)return '<span class="okjq r" title="Najniższa cena w historii">Rekord</span>';var c=+g.cena;
  if(g.l1!=null&&c<=+g.l1+0.001)return '<span class="okjq y" title="Najniższa cena od roku">Najtaniej od roku</span>';
  if(g.l3!=null&&c<=+g.l3+0.001)return '<span class="okjq m" title="Najniższa cena od 3 miesięcy">Najtaniej od 3 mies.</span>';
  return g.l1!=null||g.l3!=null?'<span class="okjq z" title="Ta gra bywała już taniej">Zwykła promocja</span>':''}
// (17.12) gotowe zestawy nad listą (pkt 4 analizy): jeden klik; nie zapamiętywane (świeży start przy każdym wejściu)
function oki(n){return '<i class="oki oki-'+n+'" aria-hidden="true"></i>'}   // (17.12) ikonki liniowe zamiast emoji (tawerna.css .oki-*)
// (17.12) „Nowa od N h” / „Cena spadła”: g.nw = kiedy promocja się zaczęła, g.pdt = kiedy cena spadła (g.pd = cena wcześniej) – pola z okazje.mjs (VPS)
function okSw(g){var n=Date.now(),t=function(s){var x=Date.parse(s||"");return isFinite(x)&&x<=n+6e5?x:NaN},d=t(g.pdt),w=t(g.nw);
  if(!g.darmo&&n-d<24*36e5)return {k:"pd",t:d,h:Math.max(0,Math.floor((n-d)/36e5))};if(n-w<48*36e5)return {k:"nw",t:w,h:Math.max(0,Math.floor((n-w)/36e5))};return null}
function okSwTxt(o){return o.h<1?'<span class="oknwd"> · przed chwilą</span>':' · '+o.h+' h<span class="oknwd"> temu</span>'}
function okSwHtml(g){var o=okSw(g);if(!o)return "";if(o.k==="pd")return '<span class="oknw pd" title="Cena spadła '+(o.h<1?'przed chwilą':o.h+' godz. temu')+(+g.pd>0?' (wcześniej w promocji '+esc(okZl(g.pd))+')':'')+'">'+oki("arrow")+'Taniej'+okSwTxt(o)+'</span>';
  return '<span class="oknw" title="Promocja zaczęła się '+(o.h<1?'przed chwilą':o.h+' godz. temu')+'">'+oki("spark")+'Nowa'+okSwTxt(o)+'</span>'}
var OKZS="",OKZSL=[["nw",oki("spark")+"Nowe i tańsze (24 h)"],["z20",oki("coins")+"Do 20 zł"],["z50",oki("wallet")+"Do 50 zł"],["c75",oki("pct")+"−75% i więcej"],["rok",oki("down")+"Najtaniej od roku"],["kon",oki("hour")+"Kończą się w 48 h"]];
// (18.12, właściciel) zestaw (np. „Nowe i tańsze”) i wyszukiwanie zostają po wejściu w grę i powrocie – w tej karcie (sessionStorage), nowa wizyta zaczyna od czystego
function okSZap(){try{sessionStorage.setItem("ok.s",JSON.stringify({z:OKZS,q:OKQ}))}catch(e){}}
try{var oks=JSON.parse(sessionStorage.getItem("ok.s")||"null");if(oks){if(OKZSL.some(function(z){return z[0]===oks.z}))OKZS=oks.z;if(typeof oks.q==="string")OKQ=oks.q.slice(0,60)}}catch(e){}
function okZsOk(x,z){var g=x.g,c=+g.cena;z=z===undefined?OKZS:z;if(!z)return true;
  if(z==="z20")return !g.darmo&&c<=20;if(z==="z50")return !g.darmo&&c<=50;if(z==="c75")return (+g.cut||0)>=75;
  if(z==="rok")return !!g.hl||(g.l1!=null&&c<=+g.l1+0.001);if(z==="kon")return !!g.do&&Date.parse(g.do)-Date.now()<48*36e5;if(z==="nw"){var o=okSw(g);return !!o&&Date.now()-o.t<24*36e5}return true}
function okZsHtml(){var a=okWsz();return '<div class="okzst" role="group" aria-label="Gotowe zestawy">'+OKZSL.map(function(z){var n=a.filter(function(x){return okZsOk(x,z[0])}).length;if(!n&&OKZS!==z[0])return "";return '<button type="button" class="okzs'+(OKZS===z[0]?' on':'')+'" data-okz="'+z[0]+'" aria-pressed="'+(OKZS===z[0])+'">'+z[1]+' <small>'+n+'</small></button>'}).join("")+'</div>'}
// (17.12) „Ukryj gry, które mam” (pkt 7 analizy): lista gier Steam konta z pamięci przeglądarki (steam.row – zapisuje ją strona główna,
// osobno dla konta, kasowana po wylogowaniu). Dopasowanie po numerze gry na Steamie (pole sa z okazje.json) albo po nazwie. Wybór w ok.u (lokalnie).
var OKMAM=null;
function okNz(s){return okBez(s).replace(/[™®©]/g,"").replace(/&/g,"and").replace(/[^a-z0-9]+/g,"")}
function okMam(){var c=null,u=okUid();try{c=JSON.parse(localStorage.getItem("steam.row")||"null")}catch(e){}
  if(!c||!u||c.uid!==u||!c.row||!Array.isArray(c.row.games)||!c.row.games.length)return null;var kl=u+":"+c.row.games.length+":"+(c.row.games_at||"");if(OKMAM&&OKMAM.kl===kl)return OKMAM;
  var m={kl:kl,id:Object.create(null),n:Object.create(null),ile:c.row.games.length};c.row.games.forEach(function(x){var id=Array.isArray(x)?x[0]:(x&&x.appid),n=Array.isArray(x)?x[1]:(x&&x.name);if(id!=null)m.id[String(id)]=1;var k=okNz(n);if(k)m.n[k]=1});return OKMAM=m}
function okJaMam(x,m){m=m||okMam();if(!m)return false;var g=x.g;return (g.sa!=null&&!!m.id[String(g.sa)])||!!m.n[okNz(g.n)]}
function okFiltr(){var mm=OKU.mam?okMam():null,ul={};(okUlKlucze()||[]).forEach(function(k){ul[k]=1});var q=okBez(OKQ).trim(),a=okWsz().filter(function(x){var g=x.g;return (!OKU.f||(OKU.f==="pl"&&x.pl)||(OKU.f==="hit"&&!x.pl)||(OKU.f==="ul"&&ul[x.g.fk||x.g.gra])||(OKU.f==="zap"&&okZapJest(x.g.id))||(OKU.f==="free"&&g.darmo)||(OKU.f==="hl"&&g.hl))&&(!OKU.j||(okJzK(x)&&OKU.j.indexOf(okJzK(x))>=0)||(OKU.j.indexOf("l")>=0&&okLkK(x)))&&(!OKU.sk||okSkOn(okSkK(g.sklep)))&&(!q||okBez(g.n).indexOf(q)>=0)&&okZsOk(x)&&!(OKU.mam&&mm&&okJaMam(x,mm))});
  var dd=function(x){return x.g.do?new Date(x.g.do).getTime():9e15};
  if(OKU.sort==="cut")a.sort(function(x,y){return (+y.g.cut||0)-(+x.g.cut||0)});else if(OKU.sort==="cena")a.sort(function(x,y){return (+x.g.cena||0)-(+y.g.cena||0)});else if(OKU.sort==="kon")a.sort(function(x,y){return dd(x)-dd(y)});
  else if(OKU.sort==="nw")a.sort(function(x,y){var p=okSw(x.g),q=okSw(y.g);return (q?q.t:0)-(p?p.t:0)||(+y.g.cut||0)-(+x.g.cut||0)});
  else if(OKU.sort==="hot")a.sort(function(x,y){return okFire(y.g.id)[0]-okFire(x.g.id)[0]||(+y.g.cut||0)-(+x.g.cut||0)});
  return a}
// (18.12, właściciel) cena tej gry w innych oficjalnych sklepach – pole ss z okazje.json: [[sklep, cena, zniżka, link, do], …]; klik = ten sklep
function okNajt(g){var a=Array.isArray(g.ss)?g.ss:[];return a.length>0&&a.every(function(s){return !(Array.isArray(s)&&isFinite(+s[1])&&s[1]!==null&&+s[1]<+g.cena)})}   // „Najtaniej:” tylko gdy inne sklepy są znane i żaden nie jest tańszy
function okSsW(g){return Array.isArray(g.ss)?g.ss.filter(function(s){return Array.isArray(s)&&okUrl(s[3])&&isFinite(+s[1])&&s[1]!==null}):[]}
// (18.12) sklepy z tą samą ceną – linijka „Ta sama cena też w:” pod sklepem przy cenie; w „W innych sklepach” tylko inne ceny
function okRwHtml(g){var a=okSsW(g).filter(function(s){return +s[1]===+g.cena});if(!a.length)return "";
  return '<span class="okrw"><span class="oknj">Ta sama cena też w:</span>'+a.map(function(s){var k=okSkK(s[0]),nz=k?OKSK[k][0]:String(s[0]);return '<a href="'+esc(okUrl(s[3]))+'" target="_blank" rel="noopener nofollow" title="'+esc(nz+': '+okZl(s[1]))+'">'+(k?okSkIk(k):'')+esc(nz)+'</a>'}).join("")+'</span>'}
function okSsHtml(g){var a=okSsW(g).filter(function(s){return +s[1]!==+g.cena});if(!a.length)return "";
  return '<span class="okss"><span class="okssl">W innych sklepach:</span>'+a.map(function(s){var k=okSkK(s[0]),nz=k?OKSK[k][0]:String(s[0]),c=Math.round(+s[2]||0);
    return '<a class="okssi'+(c>0?' pr':'')+'" href="'+esc(okUrl(s[3]))+'" target="_blank" rel="noopener nofollow" title="'+esc(nz+': '+okZl(s[1])+(c>0?' (−'+c+'%)':' – bez promocji'))+'">'+(k?okSkIk(k):'<span class="okssn">'+esc(nz)+'</span>')+'<b>'+esc(okZl(s[1]))+'</b>'+(c>0?'<small>−'+c+'%</small>':'')+'</a>'}).join("")+'</span>'}
function okKafel(x,kon){var g=x.g,u=okUrl(g.url),img=okUrl(g.img),slug=x.pl&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(g.gra||"")?g.gra:"",cut=Math.round(+g.cut||0),f=!!g.darmo,low=+g.low;
  var ini=String(g.n||"?").replace(/[^\p{L}\p{N} ]/gu,"").split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w.charAt(0)}).join("").toUpperCase();
  return '<div class="okk'+(kon?' kon':'')+'" role="link" tabindex="0" data-oku="'+esc(u)+'"'+(slug?' data-okg="/gra/'+encodeURIComponent(slug)+'/"':'')+' data-okid="'+esc(g.id||"")+'" title="'+(slug?'Strona gry, spolszczenie i sklepy z promocją':'Otwórz ofertę w sklepie '+esc(okSkN(g)))+'">'+
    '<div class="okki"><b>'+esc(ini)+'</b>'+(img?'<i style="background-image:url(&quot;'+esc(img)+'&quot;)"></i><img src="'+esc(img)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'x\')">':'')+
      '<span class="okkc'+(f?' f':'')+'">'+(f?'ZA DARMO':'−'+cut+'%')+'</span>'+(kon?'<span class="okkon">Promocja zakończona</span>':okJak(g)+okSwHtml(g))+'</div>'+
    '<div class="okkb"><div class="okkt"><span class="okkn">'+(slug?'<a href="/gra/'+encodeURIComponent(slug)+'/" title="Strona gry i spolszczenie">'+esc(g.n)+'</a>':esc(g.n))+'</span>'+
      (okJzK(x)||okLk(x)?'<span class="okkm">'+okJz(x)+okLk(x)+'</span>':'')+(okIle(g.do)?'<span class="okkm">'+okIle(g.do)+'</span>':'')+
      '<span class="okkm">'+(g.hl&&!f?'':(isFinite(low)&&g.low!=null&&!f&&low<+g.cena?'<span class="oklow">'+oki("down")+' najniżej było '+esc(okZl(low))+'</span>':''))+'</span>'+(kon?'':'<span class="okssT">'+okSsHtml(g)+'</span>')+'</div>'+
      '<div class="okkp"><span class="okkw">'+(!kon&&okNajt(g)?'<span class="oknj">Najtaniej w</span>':'Cena w')+'<span class="oksk">'+okSkIk(okSkK(g.sklep))+esc(okSkN(g))+'</span></span>'+(kon?'':okRwHtml(g))+'<b'+(f?' class="f"':'')+'>'+(f?'0 zł':esc(okZl(g.cena)))+'</b>'+(+g.reg>0?'<s>'+esc(okZl(g.reg))+'</s>':'')+(kon?'':'<span class="okssP">'+okSsHtml(g)+'</span>')+'</div>'+(g.id?'<span class="okkbt">'+(kon?'':okOgBtn(g.id))+okZapBtn(g.id)+'</span>':'')+'</div></div>'}
function okSiatka(a){return '<div class="okg'+(OKU.v==="l"?' okl':'')+'">'+a.map(function(x){return okKafel(x)}).join("")+'</div>'}
// (17.12) „Wyczyść filtry” – widać tylko, gdy coś jest włączone (filtr, język, sklepy, moje gry, zestaw, szukanie, sortowanie); widok kafelki/lista zostaje
function okRstIle(){return (OKU.f?1:0)+(OKU.j?1:0)+(OKU.sk?1:0)+(OKU.mam?1:0)+(OKZS?1:0)+(OKQ.trim()?1:0)+(OKU.sort!=="pop"?1:0)}
function okRstBtn(){var n=okRstIle();return n?'<button type="button" class="okrst" data-okreset="1" title="Pokaż wszystkie promocje bez filtrów">'+oki("reset")+'Wyczyść filtry<small>'+n+'</small></button>':''}
function okWynHtml(){if(!OKD)return '<div class="okg">'+'<div class="twsk okks"></div>'.repeat(8)+'</div>';
  if(OKD.blad)return '<p class="oksub">Promocje są chwilowo niedostępne. Spróbuj za kilka minut.</p>';
  var a=okFiltr();
  if(OKU.f==="zap"){var zm=okZapM()||{},jest={},zmm=OKU.mam?okMam():null,zu=okZapGry().moje;okWsz().forEach(function(x){jest[x.g.id]=1});var kn=Object.keys(zm).filter(function(id){if(!jest[id]&&zmm&&okJaMam({g:zm[id]},zmm)){zu++;return false}return !jest[id]&&(!OKQ.trim()||okBez(zm[id].n||"").indexOf(okBez(OKQ).trim())>=0)}).sort(function(p,q){return String(zm[q].t||"").localeCompare(String(zm[p].t||""))});
    var kh=kn.length?'<div class="oksec okseck">'+oki("hour")+'<b>Zakończone</b><span class="okse">– wrócą wyżej przy następnej promocji</span></div><div class="okg'+(OKU.v==="l"?' okl':'')+'">'+kn.map(function(id){return okKafel({g:Object.assign({id:id},zm[id]),pl:!!zm[id].gra},1)}).join("")+'</div>':'';
    if(!a.length&&!kn.length&&!OKQ.trim()&&okZapIle()){var zi=okZapIle();   // coś jest zapisane, tylko schowane – powiedz przez co
      return '<p class="oksub okpusto">'+(zu===zi?(zi===1?'Zapisaną grę masz już na Steamie, więc chowa ją':'Zapisane gry ('+zi+') masz już na Steamie, więc chowa je')+' „Ukryj moje gry”.':(zi===1?'Zapisaną okazję chowają':'Zapisane okazje ('+zi+') chowają')+' teraz filtry.')+'<br>'+(zu===zi?'<button type="button" class="okrst" data-okmam="1">'+oki("eyeoff")+'Pokaż moje gry</button>':okRstBtn())+'</p>'}
    if(!a.length&&!kn.length)return '<p class="oksub okpusto">'+(OKQ.trim()?'Nic nie znaleziono dla „'+esc(OKQ.trim())+'” w zapisanych.':okGosc()?'<button type="button" data-act="zaloguj">Zaloguj się</button>, aby zapisywać okazje na później.':'Nie masz jeszcze zapisanych okazji. Kliknij '+oki("mark")+' przy grze, a znajdziesz ją tutaj.')+'</p>';
    return (a.length?'<div class="oksec">'+oki("markf")+'<b>'+a.length+'</b> '+(a.length===1?"zapisana okazja trwa":"zapisane okazje trwają")+okRstBtn()+'</div>'+okSiatka(a):(okRstBtn()?'<div class="oksec">'+okRstBtn()+'</div>':''))+kh}
  if(!a.length)return '<p class="oksub okpusto">'+(OKQ.trim()?'Nic nie znaleziono dla „'+esc(OKQ.trim())+'”.':'Brak promocji dla tych filtrów.')+'</p>'+(okRstBtn()?'<p class="okpusto">'+okRstBtn()+'</p>':'');
  if(!OKU.f&&!OKU.j&&!OKU.sk&&!OKZS&&OKU.sort==="pop"&&!OKQ.trim()){var p=a.filter(function(x){return x.pl}),h=a.filter(function(x){return !x.pl}),N=12,ul=okUlWsz(),uk=okUlKlucze(),ulw=ul.length,umm=OKU.mam?okMam():null;if(umm)ul=ul.filter(function(x){return !okJaMam(x,umm)});   // (18.12) „Ukryj moje gry” chowa też gry z ramki ulubionych
      // 12 = równe rzędy przy 2, 3, 4 i 6 kolumnach
    return (ul.length?'<div class="okfav"><div class="oksec">'+oki("heart")+'<b>Twoje ulubione w promocji</b><span class="okse">– gry z Twoich Ulubionych</span></div>'+okSiatka(ul.slice(0,N))+(ul.length>N?'<button type="button" class="okmore" data-okm="u">Pokaż wszystkie ulubione w promocji ('+ul.length+') ▸</button>':'')+'</div>':
        ulw?'<p class="okfavi">'+oki("heart")+' Twoje ulubione w promocji ('+ulw+') masz już na Steamie – chowa je „Ukryj moje gry”.</p>':
        uk&&uk.length?'<p class="okfavi">'+oki("heart")+' Żadna gra z Twoich Ulubionych nie jest teraz w promocji. Gdy będzie – dostaniesz powiadomienie '+oki("bell")+'</p>':
        okGosc()?'<p class="okfavi"><button type="button" data-act="zaloguj">Zaloguj się</button> – pokażemy tu Twoje ulubione gry w promocji i damy znać '+oki("bell")+', gdy stanieją.</p>':'')+
      (p.length?'<div class="oksec"><i class="okfl" aria-hidden="true"></i><b>Po polsku</b><span class="okse">– mamy spolszczenie albo polską wersję</span></div>'+okSiatka(p.slice(0,N))+(p.length>N?'<button type="button" class="okmore" data-okm="p">Pokaż wszystkie po polsku ('+p.length+') ▸</button>':''):'<p class="oksub">Teraz żadna gra z naszego katalogu nie ma dużej promocji.</p>')+
      (h.length?'<div class="oksec">'+oki("star")+'<b>Hity</b><span class="okse">– największe przeceny</span></div>'+okSiatka(h.slice(0,N))+(h.length>N?'<button type="button" class="okmore" data-okm="h">Pokaż wszystkie hity ('+h.length+') ▸</button>':''):'')}
  var ile=OKO.n||24;return '<div class="oksec"><b>'+a.length+'</b> '+(a.length===1?"promocja":a.length%10>=2&&a.length%10<=4&&(a.length%100<10||a.length%100>=20)?"promocje":"promocji")+okRstBtn()+'</div>'+okSiatka(a.slice(0,ile))+(a.length>ile?'<button type="button" class="okmore" data-okm="n">Pokaż więcej ('+(a.length-ile)+') ▾</button>':'')}
function okHtml(){var sk=[];okWsz().forEach(function(x){var k=okSkK(x.g.sklep);if(k&&sk.indexOf(k)<0)sk.push(k)});sk.sort(function(a,b){return Object.keys(OKSK).indexOf(a)-Object.keys(OKSK).indexOf(b)});
  var ch=function(v,t){return '<button type="button" class="okch'+(OKU.f===v?' on':'')+'" data-okf="'+v+'">'+t+'</button>'};
  var ulb=okUlWsz().length||OKU.f==="ul";
  if(OKP)return '<div class="oklay"><aside class="okside" aria-label="Filtry">'+
      '<label class="okq">'+oki("search")+'<input id="okq" type="search" autocomplete="off" placeholder="Szukaj gry…" aria-label="Szukaj gry w okazjach" value="'+esc(OKQ)+'"></label>'+
      '<div class="okgr"><h4>Pokaż</h4><div class="okchs">'+ch("","Wszystkie promocje")+(ulb?ch("ul",oki("heart")+"Moje ulubione"):"")+(!okGosc()||okZapIle()?ch("zap",oki("mark")+'Zapisane<small data-okzn>'+(okZapGry().trwa||"")+'</small>'):"")+ch("pl",'<i class="okfl" aria-hidden="true"></i>Po polsku')+ch("hit",oki("star")+"Hity")+ch("hl",oki("down")+"Najniżej w historii")+'</div></div>'+
      (function(){var m=okMam();if(!m)return "";var n=okWsz().filter(function(x){return okJaMam(x,m)}).length;return '<div class="okgr"><h4>Moje gry</h4><div class="okchs"><button type="button" class="okch okcbx okmam'+(OKU.mam?' on':'')+'" data-okmam="1" role="checkbox" aria-checked="'+!!OKU.mam+'" title="Chowa promocje na gry, które masz już na koncie Steam ('+m.ile+' gier)"><i class="okcb" aria-hidden="true"></i>'+oki("eyeoff")+'Ukryj moje gry<small>'+n+'</small></button></div></div>'})()+
      '<div class="okgr"><h4>Język polski</h4><div class="okchs">'+["d","n","s"].map(function(k){var n=okWsz().filter(function(x){return okJzK(x)===k}).length;return '<button type="button" class="okch okcbx okjch'+(OKU.j.indexOf(k)>=0?' on':'')+'" data-okj="'+k+'" role="checkbox" aria-checked="'+(OKU.j.indexOf(k)>=0)+'" title="'+esc(OKJZ[k][1])+'"><i class="okcb" aria-hidden="true"></i><span class="okjz '+k+'">'+OKJZ[k][0]+'</span><small>'+n+'</small></button>'}).join("")+
        (function(){var n=okWsz().filter(okLkK).length;return n?'<button type="button" class="okch okcbx okjch'+(OKU.j.indexOf("l")>=0?' on':'')+'" data-okj="l" role="checkbox" aria-checked="'+(OKU.j.indexOf("l")>=0)+'" title="Gry, do których jest polski lektor AI (LoreSpeak / GameReader)"><i class="okcb" aria-hidden="true"></i><span class="oklk"><em>Lektor</em></span><small>'+n+'</small></button>':''})()+'</div></div>'+
      '<div class="okgr"><h4>Sklepy</h4><div class="okchs">'+sk.map(function(k){var n=okWsz().filter(function(x){return okSkK(x.g.sklep)===k}).length;return '<button type="button" class="okch okcbx oksk'+(okSkOn(k)?' on':'')+'" data-oks="'+k+'" role="checkbox" aria-checked="'+okSkOn(k)+'"><i class="okcb" aria-hidden="true"></i>'+okSkIk(k)+esc(OKSK[k][0])+'<small>'+n+'</small></button>'}).join("")+'</div></div>'+
      '</aside>'+
    '<div class="okmain"><div class="okbar okbar2"><div class="okliv" id="okods">'+okOds()+'</div><div class="okbr"><select id="okso" class="oksel" aria-label="Sortowanie">'+[["pop","Polecane"],["nw","Najnowsze"],["hot","Najgorętsze"],["cut","Największa zniżka"],["cena","Najtańsze"],["kon","Kończą się wkrótce"]].map(function(o){return '<option value="'+o[0]+'"'+(OKU.sort===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join("")+'</select>'+
      '</div></div>'+okZsHtml()+
    '<div id="okwyn">'+okWynHtml()+'</div>'+
    '</div></div>';
  return '<div class="okbar"><div class="okchs">'+ch("","Wszystkie")+(ulb?ch("ul",oki("heart")+"Moje ulubione"):"")+(!okGosc()||okZapIle()?ch("zap",oki("mark")+'Zapisane<small data-okzn>'+(okZapGry().trwa||"")+'</small>'):"")+ch("pl",'<i class="okfl" aria-hidden="true"></i>Po polsku')+ch("hit",oki("star")+"Hity")+ch("free",oki("gift")+"Za darmo")+ch("hl",oki("down")+"Najniżej w historii")+'</div>'+
      '<label class="okq">'+oki("search")+'<input id="okq" type="search" autocomplete="off" placeholder="Szukaj gry w okazjach…" aria-label="Szukaj gry w okazjach" value="'+esc(OKQ)+'"></label></div>'+
    '<div class="okbar"><div class="okchs">'+sk.map(function(k){return '<button type="button" class="okch oksk'+(okSkOn(k)?' on':'')+'" data-oks="'+k+'">'+okSkIk(k)+esc(OKSK[k][0])+'</button>'}).join("")+'</div>'+
      '<div class="okbr"><select id="okso" class="oksel" aria-label="Sortowanie">'+[["pop","Polecane"],["nw","Najnowsze"],["hot","Najgorętsze"],["cut","Największa zniżka"],["cena","Najtańsze"],["kon","Kończą się wkrótce"]].map(function(o){return '<option value="'+o[0]+'"'+(OKU.sort===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join("")+'</select>'+
      '</div></div>'+
    '<div class="okliv" id="okods">'+okOds()+'</div>'+okZsHtml()+
    '<div id="okwyn">'+okWynHtml()+'</div>'}
function okRys(){var b=$("okz");if(!b)return;if(OKCEL&&OKD&&!OKD.blad&&(OKDF||okWsz().some(function(x){return x.g.id===OKCEL}))&&okCel())return;var q=$("okq"),fo=q&&document.activeElement===q;put(b,okHtml());okTabsRys();if(fo){var q2=$("okq");if(q2){q2.focus();try{q2.setSelectionRange(q2.value.length,q2.value.length)}catch(e){}}}}
// ?ok=<id> z powiadomienia: zakładka Okazje, wyszukiwarka z nazwą gry, kafelek podświetlony i przewinięty; potem adres bez ?ok
function okCel(){var id=OKCEL,x=okWsz().filter(function(y){return y.g.id===id})[0];OKCEL=null;
  try{var us=new URLSearchParams(location.search);us.delete("ok");var qs=us.toString();history.replaceState(history.state,"",location.pathname+(qs?"?"+qs:"")+location.hash)}catch(e){}
  if(x){OKU.tab="o";OKU.f="";OKU.sk="";OKQ=String(x.g.n||"").slice(0,60);OKO.n=0;okZakladka("o")}
  okRys();if(!x){toast("Ta promocja już się skończyła.");return true}
  var k=document.querySelector('.okk[data-okid="'+(window.CSS&&CSS.escape?CSS.escape(id):id)+'"]');if(k){k.classList.add("okhi");setTimeout(function(){k.scrollIntoView({block:"center",behavior:"smooth"})},60);setTimeout(function(){k.classList.remove("okhi")},4000)}return true}
function okWyn(){var w=$("okwyn");if(w)put(w,okWynHtml())}
function okTabs(){var n=okWsz().length;
  var nd=okDarmoLista().length;
  return (OKP?[]:[["d","gift","Za darmo",nd?'<small>'+nd+'</small>':'']]).concat([["o","tag",OKP?"Promocje":"W promocji",n?'<small>'+n+'</small>':''],["c","chat","Czat",OKCN?'<small class="nw">'+(OKCN>99?"99+":OKCN)+'</small>':'<i class="oklv" aria-hidden="true"></i>'],].concat(OKP?[]:[["w","edit","Wpisy",""]])).map(function(t){
    return '<button type="button" role="tab" class="oktb'+(OKU.tab===t[0]?' on':'')+'" aria-selected="'+(OKU.tab===t[0])+'" data-okt="'+t[0]+'">'+oki(t[1])+t[2]+t[3]+'</button>'}).join("")}
function okTabsRys(){var t=$("okt");if(t)put(t,okTabs())}
function okSzkielet(){if(S.okd){OKU.tab=S.okd===1?"d":S.okd;S.okd=0}
  if(OKP){if(OKU.tab==="d"||OKU.tab==="w")OKU.tab="o";if(OKU.tab==="c"&&window.innerWidth>=1350)OKU.tab="o";   // (16.12) /okazje/: „Za darmo” zawsze na górze, czat z boku na szerokim ekranie
    // (18.12) szeroki ekran: czat u góry obok „Za darmo teraz”, promocje na całą szerokość (4 w rzędzie); węższy – jak dotąd (czat w zakładce)
    return '<div class="okcols okcols2" id="okcols" data-t="'+OKU.tab+'"><section class="okfree" id="okdr" aria-label="Za darmo teraz"></section>'+okWypHtml()+'<nav class="okt" id="okt" role="tablist" aria-label="Okazje">'+okTabs()+'</nav><section class="okz" id="okz" aria-label="Promocje teraz"'+(OKU.tab!=="o"?' hidden':'')+'></section><section class="okchat" id="okczat" aria-label="Czat okazji"'+(OKU.tab!=="c"?' hidden':'')+'></section></div>'}
  return '<nav class="okt" id="okt" role="tablist" aria-label="Okazje">'+okTabs()+'</nav><section class="okdr" id="okdr" aria-label="Za darmo"'+(OKU.tab!=="d"?' hidden':'')+'></section><section class="okz" id="okz" aria-label="Promocje teraz"'+(OKU.tab!=="o"?' hidden':'')+'></section><section class="okchat" id="okczat" aria-label="Czat okazji"'+(OKU.tab!=="c"?' hidden':'')+'></section>'}
function okZakladka(t){OKU.tab=t;okUZap();if(OKP)try{history.replaceState(history.state,"",location.pathname+location.search+OKH[t])}catch(e){}var z=$("okz"),c=$("okczat"),w=$("okwp"),d=$("okdr"),oc=$("okcols");if(oc)oc.setAttribute("data-t",t);if(d&&!OKP)d.hidden=t!=="d";if(z)z.hidden=t!=="o";if(c)c.hidden=t!=="c";if(w)w.hidden=t!=="w";if(t==="c"){OKCN=0;var l=$("okml");if(l)l.scrollTop=l.scrollHeight}okTabsRys()}
function okNowe(x){var u=me();if(OKU.tab!=="c"&&!(u&&x.user_id===u.id)){OKCN++;okTabsRys()}}

function okPobierz(){OKT=Date.now();fetch(OKURL,{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(d){
  if(!d||!d.t||!Array.isArray(d.nasze)||!Array.isArray(d.hity)){if(!OKD){OKD={blad:1};okRys();OKD=null}return}
  OKDF=true;if(OKD&&OKD.t===d.t){if(OKCEL)okRys();return}OKD={t:d.t,nasze:d.nasze,hity:d.hity};try{localStorage.setItem("ok.c",JSON.stringify(OKD))}catch(e){}okRys()}).catch(function(){if(!OKD){OKD={blad:1};okRys();OKD=null}})}
// czat okazji – jeden wspólny pokój (tabela okazje_czat), ostatnie 40 wiadomości; nowe od razu (sygnał z VPS, niżej), zapas: odpytywanie, co 2 min całość
var OKPOLA="id,user_id,author,avatar_url,rola,ranga,tresc,created_at";
function okMsg(x){var u=me(),moje=u&&x.user_id===u.id;
  return '<div class="okmsg'+(moje?' my':'')+'" data-okid="'+(+x.id)+'"><span class="okau">'+av(x.avatar_url,x.author)+'</span><div class="b"><small>'+
    (x.user_id?'<a href="/tawerna/?profil='+esc(x.user_id)+'" data-nav="p:'+esc(x.user_id)+'">'+esc(x.author||"Gracz")+'</a>':'<b>'+esc(x.author||"Gracz")+'</b>')+lv(x.user_id)+badge(x)+' · '+esc(ago(x.created_at))+'</small>'+esc(x.tresc)+'</div>'+
    (moje||isMod()?'<button type="button" class="okx" data-okx="'+(+x.id)+'" title="Usuń wiadomość" aria-label="Usuń wiadomość">✕</button>':'')+'</div>'}
// (23.12) nowe konto pisze na czacie dopiero po 24 godzinach (pilnuje tego baza: okazje_czat_autor); rola (ADMIN, MOD, opiekun, DEV) = od razu
function okCzatOd(){var u=me(),t=u&&u.created_at?new Date(u.created_at).getTime()+864e5:0;return t&&t>Date.now()&&!role()&&!isMod()?t:0}
function okCzatDol(){return !me()?czekaSesja()?"w":"z":okCzatOd()?"n":"f"}
function okCzatHtml(){var u=me(),l=OKC||[];
  return '<h3>'+oki("chat")+' Czat okazji <span class="oklive"><i></i>na żywo</span></h3>'+
    '<div class="okml" id="okml">'+(OKC?(l.length?l.map(okMsg).join(""):'<p class="oksub okpusty">Tu jeszcze cisza. Znalazłeś dobrą promocję? Napisz pierwszy!</p>'):OKCB?'<p class="oksub okpusty">Nie udało się wczytać czatu. Za chwilę spróbuję jeszcze raz.</p>':'<div class="twsk" style="height:60px"></div>')+'</div>'+
    (u&&okCzatOd()?'<p class="oknowe" id="okcn">'+oki("hour")+'<span>Nowe konta mogą tu pisać po 24&nbsp;godzinach.</span></p>':
     u?'<form class="okin" id="okcf" autocomplete="off"><input id="okci" maxlength="300" placeholder="Napisz na czacie okazji…" aria-label="Wiadomość na czacie okazji"><button type="submit">Wyślij</button></form>':
     czekaSesja()?'<button type="button" class="okzal" disabled>Sprawdzam logowanie…</button>':
       '<button type="button" class="okzal" data-act="zaloguj">Zaloguj się, żeby pisać na czacie</button>')}
function okCzatRys(){var c=$("okczat");if(!c)return;var l=$("okml"),dol=!l||l.scrollHeight-l.scrollTop-l.clientHeight<40,inp=$("okci"),v=inp?inp.value:"",fo=inp&&document.activeElement===inp;
  var h=okCzatHtml();if(c._h===h)return;
  if(l&&c._h&&c._dol===okCzatDol()){var ml=h.match(/<div class="okml" id="okml">([\s\S]*)<\/div>(?:<form|<button|<p class="oknowe")/);if(ml){if(l.innerHTML!==ml[1])l.innerHTML=ml[1];c._h=h;if(dol)l.scrollTop=l.scrollHeight;return}}   // tylko lista – pole z wpisanym tekstem zostaje
  c.innerHTML=h;c._h=h;c._dol=okCzatDol();var i2=$("okci");if(i2){i2.value=v;if(fo)i2.focus()}l=$("okml");if(l)l.scrollTop=l.scrollHeight}
function okCzatZap(){try{localStorage.setItem("ok.cz",JSON.stringify((OKC||[]).slice(-40)))}catch(e){}}
function okCzatLaduj(cale,zyw){if(!sb)return;OKCT=Date.now();var ost=OKC&&OKC.length?OKC[OKC.length-1].id:0,last=cale?0:ost,nr=++OKCNR;   // zyw = sygnał na żywo: nowe wiadomości liczą się na zakładce „Czat”
  var q=sb.from("okazje_czat").select(OKPOLA);q=last?q.gt("id",last).order("id",{ascending:true}).limit(40):q.order("id",{ascending:false}).limit(40);
  var zle=function(){OKCB=true;if(!OKC)okCzatRys()};
  q.then(function(r){if(nr!==OKCNR)return;if(r.error||!r.data)return zle();OKCB=false;var d=r.data;if(!last)OKCP=Date.now();d=d.slice().sort(function(x,y){return x.id-y.id});
    if(last||zyw)d.filter(function(x){return x.id>ost}).forEach(okNowe);var nowa=last?(OKC||[]).concat(d.filter(function(x){return x.id>last})).slice(-40):d,stare=JSON.stringify(OKC||null),nw=JSON.stringify(nowa);if(stare===nw)return;
    OKC=nowa;okCzatZap();lvLoad(nowa.map(function(x){return x.user_id})).then(function(z){if(z)okCzatRys()});okCzatRys()},zle)}
// (1.01.2027) czat od razu przez nasz VPS (powiad.js, GPNZ), wcześniej Supabase Realtime: sygnał „cza” = nowa albo usunięta wiadomość, treść zawsze z bazy.
// Bez połączenia (goście, awaria VPS) pytamy bazę co 15 s, z połączeniem dla pewności co minutę.
function okZywo(){return !!(window.GPNZ&&GPNZ.ok())}
document.addEventListener("gp-nazywo",function(e){var k=e.detail.k;if((k==="cza"||k==="start")&&okJest())okCzatLaduj(true,true)});   // zaraz po połączeniu sprawdza to jeszcze raz okTik (OKZB)
function okTik(){if(!okJest()){clearInterval(OKTM);OKTM=null;return}okWypTik();if($("okcn")&&!okCzatOd())okCzatRys();var o=$("okods");if(o){var h=okOds();if(o.innerHTML!==h)o.innerHTML=h}
  if(document.hidden)return;var zy=okZywo();if(zy&&!OKZB)okCzatLaduj(true,true);OKZB=zy;if(!OKDR)okDarmoLad();okCzLad();if(Date.now()-OKT>600000){okPobierz();okFLaduj()}if(Date.now()-OKCT>=(okZywo()?60000:15000))okCzatLaduj(Date.now()-OKCP>120000)}
function okStart(){okDarmoRys();okDarmoLad();okCzLad();okRys();okCzatRys();okTabsRys();if(OKC)lvLoad(OKC.map(function(x){return x.user_id})).then(function(z){if(z)okCzatRys()});
  if(Date.now()-OKT>60000||!OKD)okPobierz();okCzatLaduj(true);okFLaduj();okUlLaduj();okZapLaduj();if(!OKTM)OKTM=setInterval(okTik,5000)}
document.addEventListener("gp-auth",function(){if(!G.ready)return;var u=me();if(!u&&OKF.u){OKF.u="";OKF.m=Object.keys(OKF.m).reduce(function(z,k){z[k]=[OKF.m[k][0],false];return z},{});okFZap()}
  if(okJest()){okFLaduj();okUlLaduj();okZapLaduj();okFRys();okCzLad()}});
document.addEventListener("visibilitychange",function(){if(!document.hidden&&okJest())okTik()});
document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest||!$("okz"))return;
  var tb=t.closest("[data-okt]");if(tb){e.preventDefault();okZakladka(tb.getAttribute("data-okt"));return}
  var jb=t.closest("[data-okj]");if(jb){e.preventDefault();var jk=jb.getAttribute("data-okj");OKU.j=OKU.j.indexOf(jk)>=0?OKU.j.replace(jk,""):OKU.j+jk;OKO.n=0;okUZap();okRys();return}
  var fb=t.closest("[data-okf]");if(fb){e.preventDefault();OKU.f=fb.getAttribute("data-okf");OKO.n=0;okUZap();okRys();return}
  var mmb=t.closest("[data-okmam]");if(mmb){e.preventDefault();OKU.mam=OKU.mam?"":"1";OKO.n=0;okUZap();okRys();return}
  var rsb=t.closest("[data-okreset]");if(rsb){e.preventDefault();OKU.f="";OKU.j="";OKU.sk="";OKU.mam="";OKU.sort="pop";OKZS="";OKQ="";OKO.n=0;okUZap();okSZap();okRys();var rz=$("okt");if(rz&&rz.getBoundingClientRect().top<0)rz.scrollIntoView({block:"start"});return}
  var zsb=t.closest("[data-okz]");if(zsb){e.preventDefault();var zz=zsb.getAttribute("data-okz");OKZS=OKZS===zz?"":zz;OKO.n=0;okSZap();okRys();return}
  var wyb=t.closest("[data-okwyp]");if(wyb){e.preventDefault();OKU.sk=wyb.getAttribute("data-okwyp");OKU.f="";OKO.n=0;okUZap();okZakladka("o");okRys();var nt=$("okt");if(nt)nt.scrollIntoView({behavior:"smooth",block:"start"});return}
  var sbt=t.closest("[data-oks]");if(sbt){e.preventDefault();var sk2=sbt.getAttribute("data-oks");var wsz=okSkWsz(),sl=!OKU.sk?wsz.slice():OKU.sk==="-"?[]:OKU.sk.split(","),si=sl.indexOf(sk2);if(si>=0)sl.splice(si,1);else sl.push(sk2);OKU.sk=wsz.every(function(k){return sl.indexOf(k)>=0})?"":sl.length?sl.join(","):"-";OKO.n=0;okUZap();okRys();return}
  var vb=t.closest("[data-okv]");if(vb){e.preventDefault();OKU.v=vb.getAttribute("data-okv");okUZap();okRys();return}
  var m=t.closest("[data-okm]");if(m){e.preventDefault();var k=m.getAttribute("data-okm");if(k==="n"){OKO.n=(OKO.n||24)+24;okWyn();return}
    OKU.f={p:"pl",h:"hit",u:"ul"}[k]||"";OKO.n=0;okUZap();okRys();var oz=$("okt");if(oz&&oz.getBoundingClientRect().top<0)oz.scrollIntoView({block:"start"});return}
  var og=t.closest("[data-okog]");if(og){e.preventDefault();e.stopPropagation();var u=me();if(!u){login();return}var oid=og.getAttribute("data-okog");if(OKFB[oid])return;
    var f0=okFire(oid),st=OKF.m[oid]?OKF.m[oid].slice():null;if(OKF.u!==u.id){OKF.u=u.id}OKF.m[oid]=[Math.max(0,f0[0]+(f0[1]?-1:1)),!f0[1]];OKFB[oid]=1;okFRys();
    sb.rpc("okazje_ogien_klik",{p_id:oid}).then(function(r){OKFB[oid]=0;if(r.error)throw r.error;var d=Array.isArray(r.data)?r.data[0]:r.data;if(d)OKF.m[oid]=[+d.ile||0,!!d.moj];okFZap();okFRys()})
      .catch(function(er){OKFB[oid]=0;if(st)OKF.m[oid]=st;else delete OKF.m[oid];okFRys();toast("Nie udało się: "+plErr(er),true)});return}
  var zb=t.closest("[data-okzap]");if(zb){e.preventDefault();e.stopPropagation();var zu=me();if(!zu){login();return}var zid=zb.getAttribute("data-okzap");
    if(!OKZ||OKZ.u!==zu.id)OKZ={u:zu.id,m:{}};var zon=!!OKZ.m[zid],zst=OKZ.m[zid],zg=null;okWsz().forEach(function(y){if(y.g.id===zid)zg=y.g});if(!zon&&!zg)return;
    if(zon)delete OKZ.m[zid];else OKZ.m[zid]=Object.assign(okZapDane(zg),{t:new Date().toISOString()});okZapZap();if(OKU.f==="zap"&&zon)okWyn();okZapRys();
    (zon?sb.from("ulub_okazje").delete().eq("id",zid):sb.from("ulub_okazje").insert({id:zid,dane:okZapDane(zg)})).then(function(r){if(r.error)throw r.error;toast(zon?"Usunięto z zapisanych.":"Zapisano – znajdziesz w „Zapisane” po lewej.")})
      .catch(function(er){if(zon)OKZ.m[zid]=zst;else delete OKZ.m[zid];okZapZap();if(OKU.f==="zap")okWyn();okZapRys();toast("Nie udało się: "+plErr(er),true)});return}
  var x=t.closest("[data-okx]");if(x){e.preventDefault();var id=+x.getAttribute("data-okx");x.disabled=true;
    sb.from("okazje_czat").delete().eq("id",id).then(function(r){if(r.error)throw r.error;OKC=(OKC||[]).filter(function(w){return w.id!==id});okCzatZap();okCzatRys()}).catch(function(er){x.disabled=false;toast("Nie udało się usunąć: "+plErr(er),true)});return}
  if(t.closest("a,button,input"))return;var r=t.closest("[data-oku]");if(r){if(okDoGry(r,e))return;var u=okUrl(r.getAttribute("data-oku"));if(u)window.open(u,"_blank","noopener")}});
// (18.12, właściciel) kafelek gry z naszego katalogu → strona gry u nas (tam ramka „Gra w promocji” z linkiem do sklepu); gry spoza katalogu (Hity) – dalej sklep
function okDoGry(r,e){var g=r.getAttribute("data-okg");if(!g||!/^\/gra\/[a-z0-9-]+\/$/.test(g))return false;if(e&&(e.ctrlKey||e.metaKey||e.shiftKey))window.open(g,"_blank");else{okPozZap(r);location.href=g}return true}
document.addEventListener("auxclick",function(e){if(e.button!==1||!e.target||!e.target.closest||e.target.closest("a,button,input"))return;var r=e.target.closest(".okk[data-okg]");if(r){e.preventDefault();window.open(r.getAttribute("data-okg"),"_blank")}});
document.addEventListener("keydown",function(e){if(e.key!=="Enter"||!e.target||!e.target.matches||!e.target.matches(".okk[data-oku]"))return;if(okDoGry(e.target,e))return;var u=okUrl(e.target.getAttribute("data-oku"));if(u)window.open(u,"_blank","noopener")});
document.addEventListener("change",function(e){if(e.target&&e.target.id==="okso"){OKU.sort=e.target.value;OKO.n=0;okUZap();okWyn()}});
document.addEventListener("input",function(e){if(e.target&&e.target.id==="okq"){OKQ=e.target.value.slice(0,60);OKO.n=0;okSZap();okWyn()}});
document.addEventListener("submit",function(e){if(!e.target||e.target.id!=="okcf")return;e.preventDefault();var i=$("okci"),v=i?i.value.trim():"";if(!v||OKSEND||!sb)return;if(!me()){login();return}
  OKSEND=true;sb.from("okazje_czat").insert({tresc:v}).select(OKPOLA).single().then(function(r){OKSEND=false;if(r.error)throw r.error;i.value="";
    if(!(OKC||[]).some(function(w){return w.id===r.data.id}))OKC=(OKC||[]).concat([r.data]).slice(-40);okCzatZap();okCzatRys();var l=$("okml");if(l)l.scrollTop=l.scrollHeight}).catch(function(er){OKSEND=false;toast("Nie udało się wysłać: "+plErr(er),true)})});
readUrl();try{if(S.view==="feed"&&(!S.tryb&&S.gra&&/[?&]gra=/.test(location.search)||pjD()&&/[?&]rodzaj=/.test(location.search)))history.replaceState(history.state,"",feedUrl()+location.hash)}catch(e){}   // (10.12) stary adres „?gra=” → ładny
route(false);
if(G.ready){onAuth();czAuth()}   // sesja mogła się wczytać, zanim ten skrypt zaczął nasłuchiwać (24.12: czAuth zamiast samego czParam – wtedy brakowało przycisku czatu)
// powrót do karty po dłuższej chwili: odśwież liczniki powiadomień (przeczytane na innym urządzeniu znikają)
// ---------- podpowiedzi jak na X: „#” → gry (#tagi), „@” → nicki (@wzmianki, funkcja tawerna_nicki) ----------
(function(){var box=null,pole=null,lista=[],wyb=0,od=0,NK={},nkT=null;
  function zamknij(){if(box){box.remove();box=null}pole=null}
  function token(t){var v=t.value,c=t.selectionStart;if(c==null||c!==t.selectionEnd)return null;var m=v.slice(0,c).match(/(^|[\s(])([#@])([\p{L}\p{N}_.\-]{1,31})$/u);if(!m||(m[2]==="#"&&/[.\-]/.test(m[3])))return null;return {typ:m[2],q:m[3],od:c-m[3].length-1}}
  function rysuj(){box.innerHTML=lista.map(function(g,i){return '<button type="button" class="twtgo'+(i===wyb?" on":"")+'" data-i="'+i+'" role="option" aria-selected="'+(i===wyb)+'">'+(g.at?av(g.img,g.n):g.img?'<img src="'+esc(g.img)+'" alt="" loading="lazy">':'<span class="twtagi">#</span>')+'<span><b>'+esc(g.n)+'</b><small>'+esc(g.ins)+(g.pl?' · '+esc(g.pl):'')+'</small></span></button>'}).join("")}
  function pokaz(t,q,typ,nicki){var ql=q.toLowerCase(),qs=slug(q).replace(/-/g," ");
    if(typ==="@")lista=(nicki||[]).map(function(x){return {n:x.nick,img:x.avatar_url,ins:"@"+x.nick,at:1}});
    else lista=Object.keys(GRY).map(function(k){return GRY[k]}).filter(function(g){return hashtag(g.n).slice(1).toLowerCase().indexOf(ql)===0||(qs.length>1&&(" "+g.q).indexOf(" "+qs)>=0)})
      .sort(function(a,b){var x=hashtag(a.n).slice(1).toLowerCase().indexOf(ql)===0?0:1,y=hashtag(b.n).slice(1).toLowerCase().indexOf(ql)===0?0:1;return x-y||a.n.length-b.n.length}).slice(0,6).map(function(g){return {n:g.n,img:g.img,pl:g.pl,ins:hashtag(g.n)}});
    if(!lista.length){zamknij();return}
    if(!box){box=document.createElement("div");box.className="twtgp";box.setAttribute("role","listbox");box.setAttribute("aria-label","Podpowiedzi");document.body.appendChild(box);
      box.addEventListener("mousedown",function(e){e.preventDefault()});box.addEventListener("click",function(e){var b=e.target.closest("[data-i]");if(b)wstaw(+b.getAttribute("data-i"))})}
    pole=t;wyb=0;rysuj();var r=t.getBoundingClientRect(),w=Math.min(360,document.documentElement.clientWidth-16),x=Math.max(8,Math.min(r.left,document.documentElement.clientWidth-w-8)),y=r.bottom+6;
    box.style.width=w+"px";if(y+box.offsetHeight>window.innerHeight-8&&r.top-box.offsetHeight-6>8)y=r.top-box.offsetHeight-6;
    box.style.left=(x+window.pageXOffset)+"px";box.style.top=(y+window.pageYOffset)+"px"}
  function wstaw(i){var g=lista[i],t=pole;if(!g||!t)return;var tk=token(t);if(!tk){zamknij();return}var h=g.ins+" ",v=t.value;
    if(t.maxLength>0&&v.length-(t.selectionStart-tk.od)+h.length>t.maxLength){zamknij();return}
    t.value=v.slice(0,tk.od)+h+v.slice(t.selectionStart);var c=tk.od+h.length;t.focus();t.setSelectionRange(c,c);zamknij();t.dispatchEvent(new Event("input",{bubbles:true}))}
  function sprawdz(t){var tk=token(t);if(!tk){zamknij();return}
    if(tk.typ==="@"){if(!me()||!sb){zamknij();return}var k=tk.q.toLowerCase();clearTimeout(nkT);
      if(NK[k]){pokaz(t,tk.q,"@",NK[k]);return}
      nkT=setTimeout(function(){sb.rpc("tawerna_nicki",{p_q:tk.q}).then(function(r){NK[k]=r.data||[];var n=token(t);if(document.activeElement===t&&n&&n.typ==="@"&&n.q.toLowerCase()===k)pokaz(t,n.q,"@",NK[k])},function(){})},150);return}
    gryLoad().then(function(){if(document.activeElement===t)pokaz(t,tk.q,"#")})}
  document.addEventListener("input",function(e){var t=e.target;if(!t||!t.closest||!t.closest("#tw")||!(t.tagName==="TEXTAREA"||t.id==="twt"))return;sprawdz(t)});
  document.addEventListener("keydown",function(e){if(!box||e.target!==pole)return;
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();wyb=(wyb+(e.key==="ArrowDown"?1:-1)+lista.length)%lista.length;rysuj()}
    else if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();wstaw(wyb)}else if(e.key==="Escape"){e.preventDefault();zamknij()}},true);
  document.addEventListener("focusout",function(e){if(e.target===pole)setTimeout(function(){if(document.activeElement!==pole)zamknij()},120)});
  addEventListener("resize",zamknij)})();
(function(){var ost=Date.now();document.addEventListener("visibilitychange",function(){if(document.visibilityState!=="visible"||!me()||Date.now()-ost<30000)return;ost=Date.now();meLoad()})})();
})();
