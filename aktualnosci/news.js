// Skrypt stron Aktualności: logowanie (wspólna sesja z główną stroną), filtr listy, komentarze, odpowiedzi i polubienia.
(function(){
var SB_URL="https://qbozpokxgtspwdxvbevv.supabase.co",SB_KEY="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
var sb=null,session=null,myRole=null;
// (28.12, zgłoszenie Vetixa) Biblioteka logowania trzymała jedną blokadę na WSZYSTKIE karty: uśpiona karta w tle zatrzymywała zapytania w pozostałych
// (puste ramki bez końca). Teraz każda karta ma własną kolejkę, a sprawdzenie sesji ma limit 15 s i zapytanie do bazy 20 s (potem zwykły komunikat o błędzie zamiast czekania bez końca). To samo w index.html i news.js.
var SBO={auth:{lock:function(n,t,f){return f()}},global:{fetch:function(u,o){
  var a=String(u&&u.url||u),ms=/\/rest\/v1\//.test(a)?20000:/\/auth\/v1\/(user|token\?grant_type=refresh_token)/.test(a)?15000:0;
  if(!ms||!window.AbortController||(o&&o.signal))return fetch(u,o);
  var c=new AbortController(),t=setTimeout(function(){c.abort(new TypeError("Failed to fetch"))},ms),k=function(){clearTimeout(t)},p=fetch(u,Object.assign({},o,{signal:c.signal}));p.then(k,k);return p}}};
try{if(window.supabase)sb=window.supabase.createClient(SB_URL,SB_KEY,SBO)}catch(e){sb=null}
function me(){return session&&session.user?session.user:null}
// Własny nick z tabeli profiles (ustawia się go na stronie głównej: okno „Wybierz swój nick” albo #/konto).
// Kopię zapisuje strona główna w localStorage „prof.c” – dzięki niej nick widać od razu, bez mignięcia.
var profNick=null,profFor=null;
function profC(){var u=me();try{var c=JSON.parse(localStorage.getItem("prof.c")||"null");if(u&&c&&c.u===u.id)return c.n||""}catch(e){}return ""}
async function profLoad(){var u=me();if(!sb||!u)return;avLoad();if(profFor===u.id)return;profFor=u.id;
  try{var r=await sb.from("profiles").select("nick").maybeSingle();if(r.error||profFor!==u.id)return;profNick=r.data&&r.data.nick||null;
    try{localStorage.setItem("prof.c",JSON.stringify({u:u.id,n:profNick||""}))}catch(e){}renderUser();if(typeof renderForm==="function"&&$("cform")&&!($("cbody")&&$("cbody").value))try{renderForm()}catch(e){}}catch(e){}}
function nick(){var u=me(),m=(u&&u.user_metadata)||{},cc=m.custom_claims||{};
  if(u&&profFor===u.id&&profNick)return profNick;var pc=profC();if(pc)return pc;
  // bez nicku ustawionego na stronie: tylko pierwsze słowo nazwy z konta (imię, bez nazwiska) – tak samo jak w bazie (nick_konta)
  var n=m.nick||String(cc.global_name||m.full_name||m.name||m.user_name||m.preferred_username||"").trim().split(/\s+/)[0]||(u?"Gracz":""); // nie pokazujemy początku e-maila
  return String(n).trim().slice(0,30)}
// Własne zdjęcie profilowe (zmienia się na profilu, strona główna): kopia w localStorage „av.c” {u, a} – a: adres / "" (litera) / null (zdjęcie z konta)
function avC(){var u=me();try{var c=JSON.parse(localStorage.getItem("av.c")||"null");if(u&&c&&c.u===u.id)return c}catch(e){}return null}
function myAvatar(){var c=avC();if(c&&typeof c.a==="string")return /^https:\/\//i.test(c.a)?c.a:null;var u=me(),m=(u&&u.user_metadata)||{},a=m.avatar_url||m.picture||"";return /^https:\/\//i.test(a)&&a.length<=500?a:null}
var avFor=null;
async function avLoad(){var u=me();if(!sb||!u||avFor===u.id)return;avFor=u.id;
  try{var r=await sb.from("awatary").select("url").eq("user_id",u.id).maybeSingle();if(r.error||!me()||me().id!==u.id)return;var was=myAvatar();
    localStorage.setItem("av.c",JSON.stringify({u:u.id,a:r.data?String(r.data.url||""):null}));if(myAvatar()!==was){renderUser();if(typeof renderForm==="function"&&$("cform")&&!($("cbody")&&$("cbody").value))try{renderForm()}catch(e){}}}catch(e){}}
function hue(n){var h=0;String(n||"?").split("").forEach(function(c){h=(h*31+c.charCodeAt(0))%360});return h}
function av(url,name){var l=esc(String(name||"?").charAt(0).toUpperCase());
  return '<span class="cav" style="background:hsl('+hue(name)+',70%,70%)">'+(/^https:\/\//i.test(url||"")?'<img alt="" loading="lazy" referrerpolicy="no-referrer" src="'+esc(url)+'" onerror="this.remove()">':l)+'</span>'}
function loginUrl(mode){return "/?zaloguj=1"+(mode?"&tryb="+mode:"")+"&wroc="+encodeURIComponent(location.pathname)}
function plErr(m){m=String(m||"");if(window.GPSTAN)GPSTAN.blad(m);if(/Zbyt szybko/i.test(m))return "Zbyt szybko, poczekaj chwilę.";if(/Failed to fetch|NetworkError|Load failed/i.test(m))return "Brak połączenia z serwerem.";return m}

// ---- chip użytkownika (taki sam jak na stronie głównej) ----
var USER_ICON='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4.5"/><path d="M3.5 21c0-4.4 3.8-7 8.5-7s8.5 2.6 8.5 7z"/></svg>';
// Przycisk konta Steam obok nicku (jak na stronie głównej). Liczbę gier zapamiętuje strona główna (localStorage „steam.c”).
var STEAM_ICON='<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.98 0C5.67 0 .5 4.86.02 11.04l6.43 2.66a3.4 3.4 0 0 1 1.92-.59l2.86-4.15v-.06a4.53 4.53 0 1 1 4.53 4.53h-.1l-4.08 2.91.01.16a3.4 3.4 0 0 1-6.73.66L.33 15.6A12 12 0 1 0 11.98 0zM7.54 18.21l-1.47-.61a2.55 2.55 0 1 0 1.4-3.47l1.52.63a1.88 1.88 0 1 1-1.45 3.45zm11.4-9.28a3.02 3.02 0 1 0-6.04 0 3.02 3.02 0 0 0 6.04 0zm-5.28 0a2.27 2.27 0 1 1 4.54 0 2.27 2.27 0 0 1-4.54 0z"/></svg>',steamChecked=null;
function steamDane(){var u=me(),c=null;try{c=JSON.parse(localStorage.getItem("steam.c")||"null")}catch(e){}
  if(c&&u&&c.uid&&c.uid!==u.id)c=null;if(u&&steamChecked===false)c=null;
  return {lbl:!u?"Twoje gry ze Steam":(c||steamChecked===true)?"Moje gry Steam":"Połącz Steam",n:u&&c&&c.n?String(c.n):"",un:u&&c&&c.u>0?c.u:0}}
function steamChip(){var sd=steamDane(),lbl=sd.lbl,n=sd.n,un=sd.un;
  return '<a class="sbtn" id="steamchip" href="/#/steam" title="'+lbl+(n?" ("+n+")":"")+(un?" – nowości do Twoich gier: "+un:"")+'">'+STEAM_ICON+'<span class="st">'+lbl+'</span>'+liczSpan("steam",+n||0,"sn","all")+liczSpan("steamun",un,"snew")+'</a>'}
async function steamCheck(){if(!sb||!me()||steamChecked!==null)return;try{var r=await sb.from("steam_links").select("steam_id").maybeSingle();if(r.error)return;steamChecked=!!r.data;if(!r.data){try{localStorage.removeItem("steam.c")}catch(e){}}renderUser();
  if(r.data){var c=null;try{c=JSON.parse(localStorage.getItem("steam.c")||"null")}catch(e){}if(!(c&&c.uid===me().id)||(c.t&&Date.now()-c.t>30*60e3))steamCount()}}catch(e){}}
// Liczba „Moich gier Steam”, gdy strona główna jeszcze jej nie zapisała (np. ktoś zalogował się na stronie gry albo w Aktualnościach).
// Te same zasady dopasowania co steamMatches() w index.html: najpierw numer gry na Steamie, potem nazwa; tylko PC; bez samych „Zapowiedzi”.
// Liczy też nieprzeczytane nowości (czerwona plakietka) – jak stUnread() w index.html: gra z nowym spolszczeniem/aktualizacją w ostatnich 30 dniach
// (nie wcześniej niż 31.10.2026), której klucz „gra|data” nie jest zapisany jako przeczytany (localStorage „steam.seen” + tabela steam_seen).
// Liczymy, gdy nie ma zapamiętanej liczby albo ma ponad 30 minut.
function stSlug(t){return String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function stEvDate(g){var d=String(g.dodano||""),u=String(g.upd||""),e=u>d?u:d;(Array.isArray(g.spolszczenia)?g.spolszczenia:[]).forEach(function(x){if(x&&/^https?:\/\//i.test(x.link||"")){var y=String(x.upd||"");if(y>e)e=y}});return e}
function stSince(){var d=new Date(Date.now()-30*864e5),x=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");return x>"2026-10-31"?x:"2026-10-31"}
function stN(t){return String(t||"").toLowerCase().replace(/[™®©]/g,"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l").replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim()}
function stN2(t){return stN(t).replace(/ (game of the year|goty|definitive|complete|enhanced|deluxe|ultimate|gold|premium|standard)( edition)?$/,"").trim()}
// (18.12, gracz AnonPL) spolszczenie tylko do wersji GOG (w nazwie albo wersji „GOG” bez „Steam”) – na Steamie nie zadziała, więc nie trafia do „Moich gier Steam”
function stTylkoGog(g){var t=String(g.game||"")+" "+String(g.ver||"");return /\bGOG\b/.test(t)&&!/steam/i.test(t)}
// katalog z pamięci przeglądarki (zapisuje go strona główna, Cache Storage „gp-katalog-v1”), a gdy go nie ma – z serwera
async function katPam(){var items=null;try{if(window.caches){var cr=await caches.open("gp-katalog-v1").then(function(c){return c.match("/spolszczenia.json")});if(cr)items=await cr.json()}}catch(e){}
  if(!Array.isArray(items))items=await fetch("/spolszczenia.json").then(function(x){return x.json()});return items}
async function steamCount(){var u=me();if(!u)return;try{var r=await sb.from("steam_links").select("games").maybeSingle();if(r.error||!r.data||!Array.isArray(r.data.games))return;
  var items=await katPam();if(!Array.isArray(items)||!me()||me().id!==u.id)return;
  var byId=Object.create(null),idx=Object.create(null);items.forEach(function(g){if(!g||!/pc/i.test(g.platform||"PC"))return;if(stTylkoGog(g))return;if(g.status==="Zapowiedź"&&!(g.spolszczenia||[]).some(function(x){return x&&x.status&&x.status!=="Zapowiedź"}))return;
    var sid=g.steam;sid=Array.isArray(sid)?sid:(sid?[sid]:[]);if(sid.length){sid.forEach(function(i){(byId[i]=byId[i]||[]).push(g)});return}
    var a=stN(g.game),b=stN2(g.game);if(a&&!idx[a])idx[a]=g;if(b&&!idx[b])idx[b]=g});
  var seen=new Set();r.data.games.forEach(function(x){var id=Array.isArray(x)?x[0]:(x&&x.appid),n=Array.isArray(x)?x[1]:(x&&x.name);if(byId[id]){byId[id].forEach(function(g){seen.add(g)});return}var g=idx[stN(n)]||idx[stN2(n)];if(g)seen.add(g)});
  var k=[];try{var o=JSON.parse(localStorage.getItem("steam.seen")||"null");if(o&&o.u===u.id&&Array.isArray(o.k))k=o.k}catch(e){}
  // (5.12) bez odpowiedzi konta nic nie liczymy ani nie zapisujemy – sama pamięć tej przeglądarki nie zna nowości przeczytanych na innym urządzeniu (wychodziło „2”)
  var sv=null;try{sv=await sb.from("steam_seen").select("keys").maybeSingle()}catch(e){}if(!sv||sv.error)return;
  if(sv.data&&Array.isArray(sv.data.keys)){var lk=k;k=k.concat(sv.data.keys.filter(function(x){return lk.indexOf(x)<0}));if(k.length!==lk.length)try{localStorage.setItem("steam.seen",JSON.stringify({u:u.id,k:k.slice(-2000)}))}catch(e){}}
  // (5.12) przeczytane = ta sama gra z tą samą albo nowszą datą (starszy katalog z pamięci nie liczy przeczytanych jako „nowe” – jak stByl() w index.html)
  var since=stSince(),un=0;seen.forEach(function(g){var d=stEvDate(g),key=(g.id||stSlug(g.game||""))+"|",byl=false;for(var i=0;i<k.length;i++){if(k[i].indexOf(key)===0&&k[i].slice(key.length)>=d){byl=true;break}}if(d>=since&&!byl)un++});
  if(!me()||me().id!==u.id)return;
  // (5.12) liczbę gier policzoną przez stronę główną (z zatwierdzonymi zmianami katalogu, „z”:"i") zostawiamy – tu katalog jest bez nich i liczba mogła skakać 78 ↔ 79
  var c0=null;try{c0=JSON.parse(localStorage.getItem("steam.c")||"null")}catch(e){}var nn=(c0&&c0.uid===u.id&&c0.z==="i"&&c0.n)?c0.n:String(seen.size);
  try{localStorage.setItem("steam.c",JSON.stringify({n:nn,u:un,uid:u.id,t:Date.now(),z:(c0&&c0.uid===u.id&&c0.z)||"n"}))}catch(e){}renderUser()}catch(e){}}
// Poziomy kont (funkcja „poziomy”): plakietka „Lv” przy nicku u góry i przy komentarzach
var LVM={};
// (2.12) poziomy zapamiętane w przeglądarce („lv.m”, wspólne z Tawerną, 400 ostatnich osób) – „Lv” widać od razu, baza sprawdza w tle
var LVZ={};try{LVZ=JSON.parse(localStorage.getItem("lv.m")||"{}")||{}}catch(e){}
function lvZap(id,v){if(LVZ[id]===v)return false;delete LVZ[id];LVZ[id]=v;try{var k=Object.keys(LVZ);k.slice(0,Math.max(0,k.length-400)).forEach(function(x){delete LVZ[x]});localStorage.setItem("lv.m",JSON.stringify(LVZ))}catch(e){}return true}
async function lvFetch(ids){ids=(ids||[]).filter(function(i){return i&&!(i in LVM)});if(!sb||!ids.length)return false;
  ids.forEach(function(i){LVM[i]=0});try{var r=await sb.rpc("poziomy",{p_ids:ids.slice(0,200)});if(r.error||!r.data)return false;var zm=false;r.data.forEach(function(x){var v=+x.poziom||1;LVM[x.user_id]=v;if(lvZap(x.user_id,v))zm=true});return zm}catch(e){return false}}   // true tylko gdy coś się zmieniło
// Nowe powiadomienia (❤️ i odpowiedzi pod Twoimi komentarzami) – funkcja „powiad_nowe”; zerują się po wejściu na profil
var POWN={u:null,n:0,m:0};
// liczniki przy nicku zapamiętane w przeglądarce (wspólne ze stroną główną: „hdr.c”) – czerwona liczba od razu, w tle sprawdzamy zmiany
function hdrC(id){try{var c=JSON.parse(localStorage.getItem("hdr.c")||"null");return c&&c.u===id?c:{u:id}}catch(e){return {u:id}}}
// liczniki przy nicku: po powrocie do karty i co minutę (przeczytane na telefonie gaśnie też na komputerze)
document.addEventListener("visibilitychange",function(){var u=me();if(!document.hidden&&u)powFetch(u.id)});
// (1.01.2027) NA ŻYWO (powiad.js, GPNZ): sygnał z naszego serwera = licznik od razu; baza pytana wtedy co 5 min. Obsługa strony dalej co minutę (liczba zgłoszeń nie przychodzi na żywo).
setInterval(function(){var u=me();if(!document.hidden&&u&&(myRole==="mod"||myRole==="admin"||!(window.GPNZ&&GPNZ.pomin("pasek",3e5))))powFetch(u.id)},60000);
document.addEventListener("gp-nazywo",function(e){var u=me();if(u&&e.detail.k!=="kom"&&e.detail.k!=="cza")powFetch(u.id)});
// ====== POWRÓT NA KARTĘ BEZ F5 (1.01.2027, prośba właściciela) – to samo co odsWroc() w index.html ======
// Najwyżej raz na minutę: liczby przy „Moje gry Steam” i „Moje ulubione”, serduszko gry, ♡ przy premierach, zwiastunach i newsach. Lista Aktualności: najwyżej raz na 10 minut (nowszeNewsy).
// Zmieniamy tylko to, co się zmieniło. Błąd albo brak sieci = nic nie ruszamy, próbujemy przy następnym powrocie.
var ODS={k:Date.now(),b:0,a:Date.now()},nowszeNewsy=null;
// bez ważnego logowania baza odpowiada jak gościowi: pusta lista bez błędu (wyglądałoby to jak „wszystko usunięte”)
async function odsSesja(u){var r=await sb.auth.getSession(),s=r.data&&r.data.session;return !!(s&&s.user&&s.user.id===u.id&&(!s.expires_at||s.expires_at*1000>Date.now()+5000)&&me()&&me().id===u.id)}
// Steam: pełne liczenie tylko, gdy ma to sens – liczba starsza niż 30 minut albo na koncie przybyły przeczytane nowości (np. na telefonie)
async function odsSteam(u){if(steamChecked===false){steamChecked=null;return steamCheck()}if(!steamChecked)return;
  var c=null;try{c=JSON.parse(localStorage.getItem("steam.c")||"null")}catch(e){}if(!c||c.uid!==u.id||!c.t||Date.now()-c.t>30*60e3)return steamCount();if(!(c.u>0))return;
  var r=await sb.from("steam_seen").select("keys").maybeSingle();if(r.error)throw r.error;var k=[];try{var o=JSON.parse(localStorage.getItem("steam.seen")||"null");if(o&&o.u===u.id&&Array.isArray(o.k))k=o.k}catch(e){}
  if(r.data&&Array.isArray(r.data.keys)&&r.data.keys.some(function(x){return k.indexOf(x)<0}))return steamCount()}
// Ulubione: lista z konta porównana z pamięcią przeglądarki („fav.k”); przy zmianie liczymy gry i nowości tak jak favGames() / favUnread() w index.html
async function odsFav(u){if(favBusy)return;var p0=localStorage.getItem("fav.k"),r=await sb.from("favorites").select("game_key,created_at,seen").limit(2000);if(r.error||!r.data)throw r.error||0;
  if(favBusy||!me()||me().id!==u.id||localStorage.getItem("fav.k")!==p0)return;
  var kc=favKRead(),o=Object.assign(Object.create(null),kc?kc.m:{}),m=Object.create(null),zm=!kc; /* bez Object.prototype: w katalogu jest gra „Constructor” */r.data.forEach(function(x){var p=o[x.game_key],s=x.seen||"",d=new Date(x.created_at);if(p&&p.s>s)s=p.s;
    m[x.game_key]={c:isNaN(d)?"":d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),t:x.created_at,s:s};if(!p||(p.s||"")!==s)zm=true});
  Object.keys(o).forEach(function(k){if(!m[k])zm=true});if(!zm)return;
  var items=await katPam();if(!Array.isArray(items)||favBusy||!me()||me().id!==u.id||localStorage.getItem("fav.k")!==p0)return;
  var n=0,un=0;items.forEach(function(g){var f=g&&m[g.id||stSlug(g.game||"")];if(!f)return;n++;if(stEvDate(g)>(f.s>f.c?f.s:f.c))un++});
  try{localStorage.setItem("fav.k",JSON.stringify({u:u.id,m:m}));localStorage.setItem("fav.c",JSON.stringify({u:u.id,n:n,un:un}));var vs=JSON.parse(localStorage.getItem("view.snap")||"null");if(vs){delete vs["#/ulubione"];delete vs["#/steam"];localStorage.setItem("view.snap",JSON.stringify(vs))}}catch(e){}
  renderUser();var gk=document.body.getAttribute("data-key")||"";if($("gfav")&&gk&&favReady&&favOn!==!!m[gk]){favOn=!!m[gk];favBtn()}}
function odsWroc(){if(document.hidden)return;var t=Date.now(),u=me();
  if(nowszeNewsy&&t-ODS.a>=6e5){ODS.a=t;nowszeNewsy()}
  if(!sb||!sesOk||!u||ODS.b)return;renderUser(); // liczby zapisane przez inną kartę tej przeglądarki – od razu, bez bazy
  if(t-ODS.k<6e4)return;ODS.k=t;ODS.b=1;
  odsSesja(u).then(function(ok){if(!ok)throw 0;if(window.UL)UL.wczytaj();return Promise.all([odsSteam(u),odsFav(u)])}).catch(function(){ODS.k=0}).then(function(){ODS.b=0})}
document.addEventListener("visibilitychange",odsWroc);
window.addEventListener("pageshow",function(e){if(e.persisted){ODS.k=0;odsWroc()}});
async function powFetch(id){var c=hdrC(id),p0=+c.pow||0,m0=+c.msg||0;POWN={u:id,n:p0,m:m0,s:+c.sub||0,d:+c.nwd||0,k:mdN(c)};if(myRole==="mod"||myRole==="admin")subFetch(id);try{var r=await Promise.all([sb.rpc("powiad_nowe"),sb.rpc("wiadomosci_nowe")]);if(me()&&me().id===id){if(!r[0].error)POWN.n=+r[0].data||0;if(!r[1].error)POWN.m=+r[1].data||0;
  c=hdrC(id);c.pow=POWN.n;c.msg=POWN.m;try{localStorage.setItem("hdr.c",JSON.stringify(c))}catch(e){}if(POWN.n!==p0||POWN.m!==m0)renderUser()}}catch(e){}}
// (2.12) Moderator/admin: nowe zgłoszenia też w czerwonej liczbie przy nicku (jak na stronie głównej – ta sama pamięć hdr.c, klucz „sub”)
// (8.12) admin: do liczby przy „Pulpit” dochodzą szkice newsów do zatwierdzenia (wpisy bez publikacji i bez godziny) – ta sama pamięć hdr.c, klucz „nwd”
// (23.12) bez zgłoszeń niedziałających linków (kind „link” – są tylko w Pulpit → Linki), tak samo jak w loadSubCount w index.html; zmieniać oba miejsca
// (30.12) + skargi i odwołania z zakładki Moderacja (funkcja mod_liczby; pamięć hdr.c „mdq” i „mdo”), tak samo jak mdLicz w index.html
function mdN(c){return (+c.mdq||0)+(+c.mdo||0)}
async function subFetch(id){try{var q=[sb.from("submissions").select("id",{count:"exact",head:true}).eq("status","new").neq("kind","link"),sb.rpc("mod_liczby")];if(myRole==="admin")q.push(sb.from("news").select("id",{count:"exact",head:true}).eq("published",false).is("publikuj_o",null));
  var a=await Promise.all(q),r=a[0];if(r.error||typeof r.count!=="number"||!me()||me().id!==id)return;var c=hdrC(id),s0=+c.sub||0,d0=+c.nwd||0,k0=mdN(c),d=a[2]&&!a[2].error&&typeof a[2].count==="number"?a[2].count:(myRole==="admin"?d0:0);
  c.sub=r.count;c.nwd=d;if(!a[1].error&&a[1].data){c.mdq=+a[1].data.skargi||0;c.mdo=+a[1].data.odwolania||0}var k=mdN(c);try{localStorage.setItem("hdr.c",JSON.stringify(c))}catch(e){}if(POWN.u===id){POWN.s=r.count;POWN.d=d;POWN.k=k}if(r.count!==s0||d!==d0||k!==k0)renderUser()}catch(e){}}
// ADMIN zamiast „Moderator” przy komentarzach admina (rola z funkcji „profil”, pytamy tylko o autorów z is_mod)
var ROLM={};
async function rolFetch(list){var ids=[];(list||[]).forEach(function(c){if(c.is_mod&&c.user_id&&!(c.user_id in ROLM)&&ids.indexOf(c.user_id)<0)ids.push(c.user_id)});if(!sb||!ids.length)return false;
  ids.forEach(function(i){ROLM[i]=null});try{await Promise.all(ids.slice(0,20).map(function(i){return sb.rpc("profil",{p_klucz:i}).then(function(r){if(!r.error&&r.data)ROLM[i]=r.data.rola||null})}));return true}catch(e){return false}}
function lvBadge(id){var v=LVM[id]||LVZ[id];return v?' <span class="ulv">Lv '+v+'</span>':''}
// Telefon: przyciski przy nicku nie mogą wchodzić pod przyciski motywu (po prawej) – gdy brakuje miejsca, „Moje gry Steam” spada do drugiego rzędu
function fitChip(){var c=document.getElementById("uchip"),t=document.querySelector(".themes");if(!c||!t)return;c.style.maxWidth=Math.max(150,window.innerWidth-t.getBoundingClientRect().width-48)+"px"}
window.addEventListener("resize",fitChip);
// (2.12) pasek u góry zapamiętany w przeglądarce („hdr.h”, prywatne – kasowane po wylogowaniu): strony Aktualności, Tawerny i gier wstawiają go od razu, zanim wczyta się baza
var ROLOK=0;function hdrH(u,h){h=h.replace(/class="hic on"/g,'class="hic"');try{var o=JSON.parse(localStorage.getItem("hdr.h")||"null");var r=ROLOK?myRole:(o&&o.u===u?o.r:null);if(!o||o.u!==u||o.h!==h||o.r!==r)localStorage.setItem("hdr.h",JSON.stringify({u:u,h:h,r:r}))}catch(e){}}
// (14.12) „📊 Statystyki” w menu DEV-a – każdy DEV z grupą (od 13.12 bez listy); grupy z pamięci „ja.c” (zapisuje strona główna)
function statGr(u){try{var c=JSON.parse(localStorage.getItem("ja.c")||"null");return !!(c&&c.id===u&&(c.g||[]).some(function(x){return !!String(x||"").trim()}))}catch(e){return false}}
function rolaZ(u){if(ROLOK)return myRole;if(myRole)return myRole;try{var o=JSON.parse(localStorage.getItem("hdr.h")||"null");return o&&o.u===u?o.r:null}catch(e){return null}}
// (3.12) 🔔 Powiadomienia i ✉️ Wiadomości obok nicku (jak w index.html) – klik rozwija podgląd z /powiad.js; zanim się wczyta, to zwykłe linki do Tawerny
var PD_DZW='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg>',
  PD_KOP='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm9 7.2L4.2 7H4v.9l8 5.3 8-5.3V7h-.2z"/></svg>';
// (6.12) LICZBY – te same co na stronie głównej (index.html): każde miejsce z liczbą ma data-licz="<klucz>" (+ data-lf = wygląd),
// liczUstaw(k, v) poprawia naraz wszystkie miejsca (pasek, menu, menu na telefonie, kółko przy Tawernie). 0 = ukryte.
var LICZ={};
function liczTekst(v,f){return f==="dot"?"":f==="all"?String(v):f==="p"?"("+v+")":f==="nowe"?v+" nowe":f==="9"?(v>9?"9+":String(v)):(v>99?"99+":String(v))}
function liczEl(el){var k=el.getAttribute("data-licz");if(!(k in LICZ))return;var v=+LICZ[k]||0,t=v?liczTekst(v,el.getAttribute("data-lf")):"",d=v?"":"none";if(el.textContent!==t)el.textContent=t;if(el.style.display!==d)el.style.display=d}
function liczRysuj(k){document.querySelectorAll(k?'[data-licz="'+k+'"]':"[data-licz]").forEach(liczEl)}
function liczUstaw(k,v){v=+v||0;LICZ[k]=v;liczRysuj(k)}
function liczSpan(k,v,kl,f,st){return '<span class="'+kl+'" data-licz="'+k+'"'+(f?' data-lf="'+f+'"':'')+' style="'+(st||"")+(v?'':'display:none')+'">'+(v?liczTekst(v,f):'')+'</span>'}
if(!window.liczUstaw){window.liczUstaw=liczUstaw;window.liczRysuj=liczRysuj}
function pdIk(pn,mn){var B=function(n,k){return liczSpan(k,n,"bn")};
  return '<a class="hic" data-pd="pow" href="/tawerna/?widok=powiadomienia" title="Powiadomienia'+(pn?" – nowe: "+pn:"")+'" aria-label="Powiadomienia'+(pn?", nowe: "+pn:"")+'">'+PD_DZW+B(pn,"pow")+'</a>'+
    '<a class="hic" data-pd="msg" href="/tawerna/?czat=1" title="Wiadomości'+(mn?" – nowe: "+mn:"")+'" aria-label="Wiadomości'+(mn?", nowe: "+mn:"")+'">'+PD_KOP+B(mn,"msg")+'</a>'}
var PDV="23";function pdLoad(){if(window.GPPD||document.getElementById("pdjs"))return;var sc=document.createElement("script");sc.id="pdjs";sc.src="/powiad.js?v="+PDV;document.head.appendChild(sc)}
function pdHook(){if(window.GPPD)GPPD.przeczytane=function(k){var u=me();if(k!=="pow"||!u)return;POWN.n=0;try{var c=hdrC(u.id);c.pow=0;localStorage.setItem("hdr.c",JSON.stringify(c))}catch(e){}renderUser()}}
document.addEventListener("gppd",pdHook);
// budowa paska bez liczb i opisów (porównanie: czy trzeba wstawiać od nowa)
function chKlucz(h){var d=document.createElement("div");d.innerHTML=h;d.querySelectorAll("[data-licz]").forEach(function(e){e.textContent="";e.removeAttribute("style")});d.querySelectorAll("[title],[aria-label]").forEach(function(e){e.removeAttribute("title");e.removeAttribute("aria-label")});return d.innerHTML}
function steamChipTytul(){var sd=steamDane();return sd.lbl+(sd.n?" ("+sd.n+")":"")+(sd.un?" – nowości do Twoich gier: "+sd.un:"")}
function renderUser(){var c=$("uchip");if(!c)return;var u=me();setTimeout(fitChip,0);
  if(!u){steamChecked=null;try{["hdr.h","pd.p","pd.m"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}c.__k=null;c.innerHTML='<button class="ubtn" id="ulogin" type="button"><span class="uav">'+USER_ICON+'</span><span class="unm">Zaloguj się</span></button>'+steamChip();$("ulogin").onclick=openLogin;return}
  var RL=rolaZ(u.id),n=nick()||"Użytkownik",a=myAvatar(),L=function(h,t){return '<a class="btn" href="'+h+'" style="display:block;text-align:center;margin-bottom:6px">'+t+'</a>'};
  if(!(u.id in LVM)){var lc=0;try{lc=+localStorage.getItem("lv."+u.id)||0}catch(e){}lvFetch([u.id]).then(function(ok){if(ok){try{localStorage.setItem("lv."+u.id,String(LVM[u.id]))}catch(e){}if(LVM[u.id]!==lc)renderUser()}});if(lc>0)LVM[u.id]=lc} // poziom zapamiętany w przeglądarce – „Lv” od razu, w tle sprawdzamy zmianę
  if(POWN.u!==u.id)powFetch(u.id);var pn=POWN.u===u.id?POWN.n:0,mn=POWN.u===u.id?POWN.m:0,sn=(RL==="mod"||RL==="admin")&&POWN.u===u.id?+POWN.s||0:0,kn=(RL==="mod"||RL==="admin")&&POWN.u===u.id?+POWN.k||0:0,dn=RL==="admin"&&POWN.u===u.id?+POWN.d||0:0;
  var fc=favC(),fa=fc.n+ulN(),menu=L("/#/profil","<i class=ik-user></i> Mój profil"+liczSpan("pow",pn,"bd"))+L("/#/profil/"+u.id+"/wiadomosci","<i class=ik-mail></i> Wiadomości"+liczSpan("msg",mn,"bd"))+L("/#/ulubione","♥ Moje ulubione "+liczSpan("fav",fa,"","p","opacity:.7;")+liczSpan("favun",fc.un,"bd","nowe"))+L("/#/steam","<i class=ik-pad></i> Moje gry ze Steam")+(RL==="mod"||RL==="admin"?L(RL==="admin"?"/#/pulpit":"/#/zgloszenia","<i class=ik-chart></i> "+(RL==="admin"?"Pulpit":"Moderacja")+liczSpan("pul",sn+kn+dn,"bd")):"")+(RL==="dev"&&statGr(u.id)?L("/#/panel","<i class=ik-chart></i> Panel twórcy"):"")+L("/#/konto","<i class=ik-gear></i> Ustawienia konta");
  // (6.12) cały „chip” użytkownika (zdjęcie, nick, 🔔 ✉️) wstawiany tylko, gdy coś się w nim zmieniło – wcześniej po odświeżeniu 7× w kilka sekund
  var ch='<span class="hicons">'+pdIk(pn,mn)+'</span><button class="ubtn" id="ubtn" type="button" aria-haspopup="true"><span class="uav">'+(a?'<img alt="" referrerpolicy="no-referrer" src="'+esc(a)+'" onerror="this.remove()">':esc(n.charAt(0).toUpperCase()))+'</span><span class="unm">'+esc(n)+'</span>'+(LVM[u.id]?'<span class="ulv hv" title="Poziom '+LVM[u.id]+'">'+LVM[u.id]+'</span>':'')+liczSpan("ubn",fc.un+sn+kn+dn,"bn")+'</button><div class="umenu" id="umenu">'+menu+'<button class="btn" id="ulo" type="button">Wyloguj się</button></div>'+steamChip();
  // (6.12) wstawiamy tylko przy zmianie BUDOWY (zdjęcie, nick, poziom, rola, Steam połączony…); same liczby zmienia liczUstaw – bez podmiany paska.
  // Migawka paska (hdr.h) o tej samej budowie jest przyjmowana bez podmiany.
  var kl=chKlucz(ch);if(c.__k!==kl&&c.innerHTML&&chKlucz(c.innerHTML)===kl)c.__k=kl;
  if(c.__k!==kl){c.innerHTML=ch;c.__k=kl}
  liczUstaw("pow",pn);liczUstaw("msg",mn);liczUstaw("sub",sn);liczUstaw("pul",sn+kn+dn);liczUstaw("ubn",fc.un+sn+kn+dn);liczUstaw("fav",fa);liczUstaw("favun",fc.un);
  [["pow",pn,"Powiadomienia"],["msg",mn,"Wiadomości"]].forEach(function(x){var e=c.querySelector('.hic[data-pd="'+x[0]+'"]');if(!e)return;var t=x[2]+(x[1]?" – nowe: "+x[1]:""),al=x[2]+(x[1]?", nowe: "+x[1]:"");if(e.title!==t)e.title=t;if(e.getAttribute("aria-label")!==al)e.setAttribute("aria-label",al)});
  var sd=steamDane();liczUstaw("steam",+sd.n||0);liczUstaw("steamun",sd.un);
  var sc0=c.querySelector("#steamchip"),scT=steamChipTytul();if(sc0&&sc0.title!==scT)sc0.title=scT;
  hdrH(u.id,c.innerHTML);steamCheck();profLoad();pdLoad();
  $("ubtn").onclick=function(e){e.stopPropagation();location.href="/#/profil"}; // (4.12) klik w nick = od razu profil (menu konta jest panelem na profilu)
  var mt=$("umodt");if(mt)mt.onclick=function(){var o=$("umgrp").classList.toggle("open");mt.classList.toggle("open",o);mt.setAttribute("aria-expanded",o?"true":"false")};
  $("ulo").onclick=function(){sb.auth.signOut({scope:"local"})}} // tylko to urządzenie
document.addEventListener("click",function(e){var m=$("umenu");if(m&&(!e.target.closest||!e.target.closest("#uchip")))m.classList.remove("open")});

// ---- „Moje ulubione”: serduszko przy nazwie gry (tabela favorites; lista jest na stronie głównej #/ulubione) ----
// Liczby w menu bierzemy z localStorage „fav.c”, które zapisuje strona główna (tak jak „steam.c”).
function favC(){var u=me(),c=null;try{c=JSON.parse(localStorage.getItem("fav.c")||"null")}catch(e){}return u&&c&&c.u===u.id?{n:+c.n||0,un:+c.un||0}:{n:0,un:0}}
// (6.12) w menu „Moje ulubione (n)” = gry + zapisane premiery, zwiastuny i (9.12) newsy (ulub.js albo pamięć ul.c) – tak jak na stronie głównej
function ulN(){var u=me();if(!u)return 0;try{if(window.UL&&UL.u()===u.id)return UL.lista("p").length+UL.lista("z").length+UL.lista("n").length;var c=JSON.parse(localStorage.getItem("ul.c")||"null");if(c&&c.u===u.id)return Object.keys(c.p||{}).length+Object.keys(c.z||{}).length+Object.keys(c.n||{}).length}catch(e){}return 0}
function favCAdd(d,unr){var u=me();if(!u)return;var c=favC();c.n=Math.max(0,c.n+d);if(unr)c.un=Math.max(0,c.un-1);try{localStorage.setItem("fav.c",JSON.stringify({u:u.id,n:c.n,un:c.un}))}catch(e){}renderUser()}
var favOn=false,favReady=false,favBusy=false,favTT=null;window.__gpFav=1;
// Kopia listy ulubionych w tej przeglądarce (localStorage „fav.k”, zapisuje ją też strona główna) – serduszko zaznaczone od razu, bez mignięcia.
function favKRead(){var u=me();try{var c=JSON.parse(localStorage.getItem("fav.k")||"null");if(u&&c&&c.u===u.id&&c.m&&typeof c.m==="object")return c}catch(e){}return null}
function favKSet(k,on,row){var u=me();if(!u)return;var c=favKRead()||{u:u.id,m:{}};if(on)c.m[k]=row||c.m[k]||{c:"",t:"",s:""};else delete c.m[k];try{localStorage.setItem("fav.k",JSON.stringify(c))}catch(e){}}
function favEvDate(){var b=$("gfav"),e=b&&b.getAttribute("data-ev")||"";return /^\d{4}-\d{2}-\d{2}$/.test(e)?e:null}
function favBtn(){var b=$("gfav");if(!b)return;var t=favOn?"Usuń z ulubionych":"Dodaj do ulubionych";b.hidden=false;b.classList.toggle("on",favOn);b.setAttribute("aria-pressed",String(favOn));b.title=t;b.setAttribute("aria-label",t);var l=b.querySelector(".l");if(l)l.textContent=favOn?"W ulubionych":"Do ulubionych"}
function favToast(h,err){var t=$("favtoast");if(!t){t=document.createElement("div");t.id="favtoast";t.setAttribute("role","status");document.body.appendChild(t)}
  t.className="favtoast show"+(err?" err":"");t.innerHTML=h;clearTimeout(favTT);favTT=setTimeout(function(){t.className="favtoast"},5000)}
async function favCheck(){var b=$("gfav"),k=document.body.getAttribute("data-key")||"";if(!b||!k||!sb)return;favReady=false;
  var kc=favKRead();favOn=!!(kc&&Object.prototype.hasOwnProperty.call(kc.m,k));favBtn();
  if(!me()){try{localStorage.removeItem("fav.k")}catch(e){}}
  if(me()){try{var r=await sb.from("favorites").select("seen,created_at").eq("game_key",k).maybeSingle();
    if(!r.error){favOn=!!r.data;favKSet(k,favOn,r.data?{c:"",t:String(r.data.created_at||""),s:String(r.data.seen||"")}:null)}
    if(!r.error&&r.data){favOn=true;var ev=favEvDate(),d=new Date(r.data.created_at),cd=isNaN(d)?"":d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),sn=r.data.seen||"";
      // wejście na stronę gry = nowość obejrzana (znika z „Nowości” w ulubionych)
      if(ev&&ev>sn&&ev>cd){sb.from("favorites").update({seen:ev}).eq("game_key",k).then(function(x){if(!x.error)favCAdd(0,true)},function(){})}}}catch(e){}}
  favReady=true;favBtn();
  // klik w serduszko, zanim skrypt strony się wczytał (strona gry ładuje go dopiero po pierwszym dotknięciu)
  if(window.__gpFavClick){window.__gpFavClick=0;var b2=$("gfav");if(b2)b2.click()}}
document.addEventListener("click",async function(e){var b=e.target.closest&&e.target.closest("#gfav");if(!b)return;
  if(!me()){openLogin();return}
  if(!favReady||favBusy)return;favBusy=true;var k=document.body.getAttribute("data-key")||"",on=!favOn;favOn=on;favBtn();
  try{var r=on?await sb.from("favorites").insert({game_key:k,seen:favEvDate()}):await sb.from("favorites").delete().eq("game_key",k);if(r.error)throw r.error;
    favCAdd(on?1:-1,false);favKSet(k,on,on?{c:"",t:new Date().toISOString(),s:favEvDate()||""}:null);try{var vs=JSON.parse(localStorage.getItem("view.snap")||"null");if(vs){delete vs["#/ulubione"];delete vs["#/steam"];localStorage.setItem("view.snap",JSON.stringify(vs))}}catch(e9){}   /* (9.12) zapamiętany wygląd Ulubionych nieaktualny */
    favToast(on?'♥ Dodano do ulubionych. Dostaniesz znak, gdy pojawi się aktualizacja. <a href="/#/ulubione">Moje ulubione →</a>':'Usunięto z ulubionych.')}
  catch(err){favOn=!on;favBtn();favToast("Nie udało się zapisać. Spróbuj ponownie za chwilę.",1)}
  favBusy=false});
async function loadRole(){myRole=null;if(!sb||!me())return;try{var r=await sb.rpc("my_role");if(!r.error){myRole=r.data||null;ROLOK=1}}catch(e){}renderUser();if(myRole==="mod"||myRole==="admin")subFetch(me().id)}

// ---- okienko logowania i rejestracji (kod skopiowany z index.html, żeby wyglądało i działało tak samo) ----
var PNAME={github:"GitHub",discord:"Discord",google:"Google"};
var PROVIDERS=["discord","google"],curKey=null,recov=false,REDIR=location.origin+"/";
var PICON={
discord:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path fill="#5865F2" d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
google:'<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 01-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.81z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3a7.2 7.2 0 01-10.7-3.78H1.37v3.1A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.36 14.31a7.2 7.2 0 010-4.62v-3.1H1.37a12 12 0 000 10.82l3.99-3.1z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44A11.5 11.5 0 0012 0 12 12 0 001.37 6.59l3.99 3.1A7.2 7.2 0 0112 4.75z"/></svg>'};
var TS_KEY="0x4AAAAAAFlm4-HEqU2giO-W",tsTok="",tsId=null,tsLoading=false;
function remember(){try{sessionStorage.setItem("wroc",JSON.stringify({w:location.pathname,t:Date.now()}))}catch(e){}}
function busy(t,txt){if(txt){t._o=t.textContent;t.textContent=txt;t.disabled=true;t.classList.add("busy")}else{t.disabled=false;if(t._o!=null)t.textContent=t._o;t.classList.remove("busy")}}
function ensureModal(){if($("cm"))return;
  var d=document.createElement("div");d.className="overlay";d.id="cm";d.innerHTML='<div class="box"><button class="mini" id="mclose" type="button" aria-label="Zamknij">✕</button><div id="mbody"></div></div>';document.body.appendChild(d);
  $("mclose").onclick=closeModal;
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeModal();
    if(e.key!=="Enter"||e.shiftKey||e.altKey||e.isComposing)return;var t=e.target;
    if(!t||t.tagName!=="INPUT"||!t.closest||!t.closest("#mbody"))return;var ty=(t.type||"").toLowerCase();if(ty==="checkbox"||ty==="radio"||ty==="button"||ty==="submit")return;
    var bs=$("mbody").querySelectorAll("button.btn.on:not([disabled]):not([data-mode]):not([data-oauth])");var b=bs.length?bs[bs.length-1]:null;if(b){e.preventDefault();b.click()}})}
function closeModal(){var m=$("cm");if(m)m.className="overlay"}
function mountCaptcha(n){var el=$("cft");tsTok="";tsId=null;if(!el)return;
  if(!window.turnstile){if(!tsLoading){tsLoading=true;var s=document.createElement("script");s.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";s.async=true;document.head.appendChild(s)}
    if((n||0)<40)setTimeout(function(){mountCaptcha((n||0)+1)},300);return}
  try{tsId=turnstile.render(el,{sitekey:TS_KEY,theme:"dark",language:"pl",callback:function(t){tsTok=t},"expired-callback":function(){tsTok=""},"error-callback":function(){tsTok=""}})}catch(e){tsId=null}}
function resetCaptcha(){tsTok="";try{if(window.turnstile&&tsId!==null)turnstile.reset(tsId)}catch(e){}}
function captchaWait(){return !!window.turnstile&&tsId!==null&&!tsTok}
function openModal(h){ensureModal();$("mbody").innerHTML=h;$("cm").className="overlay open";mountCaptcha()}
function partyView(title,text,btn,onok){
  var cols=["#ff9a3c","#ff4d64","#f0b04a","#4fcf8a","#8b6cf0","#4fb3ff"],c="";
  for(var i=0;i<28;i++){var l=Math.random()*100,d=(Math.random()*.5).toFixed(2),du=(1.6+Math.random()*1.4).toFixed(2),sz=6+Math.floor(Math.random()*7),rot=Math.floor(Math.random()*360);
    c+='<i style="left:'+l.toFixed(1)+'%;width:'+sz+'px;height:'+(sz*1.6).toFixed(0)+'px;background:'+cols[i%cols.length]+';animation-delay:'+d+'s;animation-duration:'+du+'s;transform:rotate('+rot+'deg)"></i>'}
  curKey=null;openModal('<div class="party"><div class="confetti" aria-hidden="true">'+c+'</div><div class="partyin"><div class="partyemo" aria-hidden="true">🎉</div><h2>'+title+'</h2><p class="msg">'+text+'</p><p class="btns" style="justify-content:center"><button class="btn on" type="button" id="partyok">'+btn+'</button></p></div></div>');
  $("partyok").onclick=onok}
function celebrate(email){
  partyView("Konto utworzone!","Wysłaliśmy link potwierdzający na adres <b>"+esc(email)+"</b>. Kliknij go (sprawdź też spam), a potem się zaloguj.","Rozumiem",closeModal)}
function loginHtml(mode){
  var p=PROVIDERS.map(function(x){return '<button class="btn" data-oauth="'+esc(x)+'" style="display:inline-flex;align-items:center;gap:8px">'+(PICON[x]||"")+'Kontynuuj przez '+esc(PNAME[x]||x)+'</button>'}).join(" ");
  var tabs='<div class="btns" style="justify-content:flex-start;margin-bottom:10px"><button class="btn'+(mode==="reg"?'':' on')+'" data-mode="login">Logowanie</button><button class="btn'+(mode==="reg"?' on':'')+'" data-mode="reg">Załóż konto</button></div>';
  var form=mode==="reg"
   ?'<div class="grid" style="grid-template-columns:1fr"><label>Nick na stronie<input id="rnick" maxlength="20" autocomplete="username" placeholder="3–20 znaków"></label><label>Adres e-mail<input type="email" id="remail" maxlength="200" autocomplete="email"></label><label>Hasło (min. 8 znaków)<input type="password" id="rpass" maxlength="72" autocomplete="new-password"></label><label>Powtórz hasło<input type="password" id="rpass2" maxlength="72" autocomplete="new-password"></label></div><div id="cft" style="margin-top:10px;min-height:0"></div><p class="btns" style="justify-content:flex-start;margin-top:10px"><button class="btn on" id="rsend">Załóż konto</button></p>'
   :'<div class="grid" style="grid-template-columns:1fr"><label>Adres e-mail<input type="email" id="lemail" maxlength="200" autocomplete="email"></label><label>Hasło<input type="password" id="lpass" maxlength="72" autocomplete="current-password"></label></div><div id="cft" style="margin-top:10px;min-height:0"></div><p class="btns" style="justify-content:flex-start;margin-top:10px"><button class="btn on" id="lsend">Zaloguj się</button><button class="btn" id="lforgot" type="button">Nie pamiętam hasła</button></p>';
  var alt=p?'<div class="orsep"><span>lub</span></div><div class="btns" style="justify-content:center">'+p+'</div>':"";
  return '<h2>Logowanie</h2>'+tabs+form+'<p class="msg" id="lmsg"></p>'+alt}
function forgotHtml(email){
  return '<h2>Nie pamiętasz hasła?</h2><p class="msg">Wpisz adres e-mail swojego konta, a wyślemy link do ustawienia nowego hasła.</p><div class="grid" style="grid-template-columns:1fr"><label>Adres e-mail<input type="email" id="femail" maxlength="200" autocomplete="email" value="'+esc(email||"")+'"></label></div><div id="cft" style="margin-top:10px;min-height:0"></div><p class="btns" style="justify-content:flex-start;margin-top:10px"><button class="btn on" id="fgo" type="button">Odśwież hasło</button><button class="btn" id="fback" type="button">← Wróć do logowania</button></p><p class="msg" id="cmsg"></p>'}
var PLERR=[
 [/For security purposes, you can only request this after (\d+) seconds?\.?/i,function(m,n){return "Ze względów bezpieczeństwa możesz ponowić tę prośbę dopiero po "+n+" s. Spróbuj za chwilę."}],
 [/email rate limit exceeded|over_email_send_rate_limit/i,function(){return "Wysłano zbyt wiele wiadomości e-mail. Spróbuj ponownie za jakiś czas."}],
 [/rate limit|too many requests|over_request_rate_limit/i,function(){return "Zbyt wiele prób. Spróbuj ponownie za chwilę."}],
 [/New password should be different from the old password\.?/i,function(){return "Nowe hasło musi być inne niż poprzednie."}],
 [/Password should be at least (\d+) characters\.?/i,function(m,n){return "Hasło musi mieć co najmniej "+n+" znaków."}],
 [/Password is known to be weak and easy to guess[^.]*\.?/i,function(){return "To hasło jest zbyt słabe lub zbyt popularne. Wybierz inne."}],
 [/Unable to validate email address: invalid format/i,function(){return "Nieprawidłowy format adresu e-mail."}],
 [/Email address .* is invalid/i,function(){return "Ten adres e-mail jest nieprawidłowy."}],
 [/User already registered/i,function(){return "Konto z tym adresem e-mail już istnieje. Użyj logowania."}],
 [/Signups not allowed for this instance|Signup is disabled/i,function(){return "Rejestracja jest obecnie wyłączona."}],
 [/Email not confirmed/i,function(){return "Najpierw potwierdź adres e-mail (link w mailu)."}],
 [/Invalid login credentials/i,function(){return "Nieprawidłowy e-mail lub hasło."}],
 [/captcha (verification|protection)|captcha_failed|captcha token/i,function(){return "Weryfikacja zabezpieczeń nie powiodła się. Odśwież stronę i spróbuj ponownie."}],
 [/Auth session missing!?/i,function(){return "Sesja wygasła. Zaloguj się ponownie."}],
 [/Failed to fetch|NetworkError|Load failed/i,function(){return "Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie."}],
 [/Error sending (confirmation|recovery) email/i,function(){return "Nie udało się wysłać wiadomości e-mail. Spróbuj ponownie później."}]
];
function plMsg(t){t=String(t==null?"":t);PLERR.forEach(function(p){t=t.replace(p[0],p[1])});return t}
function cmsg(t,err){var m=$("cmsg")||$("lmsg");if(m){m.textContent=plMsg(t);m.className="msg"+(err?" err":"")}}

// (23.12) klik zalogowanego, zanim wróci sesja: bez okna logowania – przycisk zapamiętany, klikany po sprawdzeniu sesji (logPonow w gpAuth);
// serduszko gry i gwiazdki mają swoją kolejkę (__gpFavClick, __ocPending)
var sesOk=false,LOGK=null;
function sesTok(){try{for(var i=0;i<localStorage.length;i++)if(/^sb-.*-auth-token$/.test(localStorage.key(i)))return true}catch(e){}return false}
function logPonow(){var q=LOGK;LOGK=null;if(!q)return;if(!me()){openLogin();return}if(q.el&&q.el.isConnected)q.el.click()}
function openLogin(){if(!sb)return alert("Logowanie jest chwilowo niedostępne.");
  if(!sesOk&&!me()&&sesTok()){var ev=window.event,t=ev&&ev.type==="click"&&ev.target&&ev.target.closest?ev.target.closest("button,a"):null;
    if(t&&t.id==="gfav"){window.__gpFavClick=1;return}LOGK={el:t&&!t.closest(".ocs")?t:null};return}
  openModal(loginHtml())}
document.addEventListener("click",async function(ev){
  var t=ev.target.closest&&ev.target.closest("button");if(!t||!sb)return;
  try{
      if(t.id==="gologin"){curKey=null;return openModal(loginHtml())}
      if(t.getAttribute("data-mode")){return openModal(loginHtml(t.getAttribute("data-mode")))}
      if(t.id==="lsend"){
        var em=$("lemail").value.trim(),pw=$("lpass").value;if(!/^\S+@\S+\.\S+$/.test(em))return cmsg("Podaj poprawny adres e-mail.",1);if(!pw)return cmsg("Podaj hasło.",1);
        if(captchaWait())return cmsg("Poczekaj chwilę na weryfikację zabezpieczeń i spróbuj ponownie.",1);busy(t,"Logowanie…");var r=await sb.auth.signInWithPassword({email:em,password:pw,options:{captchaToken:tsTok||undefined}});busy(t,0);resetCaptcha();
        return r.error?cmsg(/Email not confirmed/i.test(r.error.message)?"Najpierw potwierdź adres e-mail (link w mailu).":/Invalid login/i.test(r.error.message)?"Nieprawidłowy e-mail lub hasło.":"Nie udało się zalogować: "+r.error.message,1):closeModal()}
      if(t.id==="rsend"){
        var nk2=$("rnick").value.trim(),em2=$("remail").value.trim(),pw2=$("rpass").value;
        if(nk2.length<3||nk2.length>20)return cmsg("Nick musi mieć od 3 do 20 znaków.",1);if(!/^[A-Za-z0-9ĄĆĘŁŃÓŚŹŻąćęłńóśźż _.\-]+$/.test(nk2))return cmsg("Nick może zawierać litery, cyfry, spację oraz znaki _ . -",1);
        if(!/^\S+@\S+\.\S+$/.test(em2))return cmsg("Podaj poprawny adres e-mail.",1);
        if(pw2.length<8)return cmsg("Hasło musi mieć co najmniej 8 znaków.",1);
        if(pw2!==$("rpass2").value)return cmsg("Hasła nie są takie same.",1);
        if(captchaWait())return cmsg("Poczekaj chwilę na weryfikację zabezpieczeń i spróbuj ponownie.",1);busy(t,"Zakładam konto…");var r2=await sb.auth.signUp({email:em2,password:pw2,options:{data:{nick:nk2},emailRedirectTo:REDIR+"?potwierdzono=1",captchaToken:tsTok||undefined}});busy(t,0);resetCaptcha();
        if(r2.error)return cmsg(/already registered/i.test(r2.error.message)?"Konto z tym adresem e-mail już istnieje. Użyj logowania.":"Nie udało się założyć konta: "+r2.error.message,1);
        if(r2.data&&r2.data.user&&r2.data.user.identities&&!r2.data.user.identities.length)return cmsg("Konto z tym adresem e-mail już istnieje. Użyj logowania.",1);
        return r2.data&&r2.data.session?closeModal():celebrate(em2)}
      if(t.id==="lforgot"){
        var pre=$("lemail")?$("lemail").value.trim():"";curKey=null;openModal(forgotHtml(pre));var fe=$("femail");if(fe)fe.focus();return}
      if(t.id==="fback"){curKey=null;openModal(loginHtml("login"));return}
      if(t.id==="fgo"){
        var em3=$("femail").value.trim();if(!/^\S+@\S+\.\S+$/.test(em3))return cmsg("Wpisz poprawny adres e-mail.",1);
        if(captchaWait())return cmsg("Poczekaj chwilę na weryfikację zabezpieczeń i spróbuj ponownie.",1);busy(t,"Wysyłam…");var r3=await sb.auth.resetPasswordForEmail(em3,{redirectTo:REDIR,captchaToken:tsTok||undefined});busy(t,0);resetCaptcha();
        return r3.error?cmsg("Nie udało się wysłać: "+r3.error.message,1):partyView("Link wysłany!","Jeśli konto o adresie <b>"+esc(em3)+"</b> istnieje, wysłaliśmy na nie link do ustawienia nowego hasła. Sprawdź skrzynkę (także spam).","Rozumiem",closeModal)}
      if(t.getAttribute("data-oauth")){remember();var o=await sb.auth.signInWithOAuth({provider:t.getAttribute("data-oauth"),options:{redirectTo:location.origin+location.pathname}});if(o.error)cmsg(o.error.message,1);return}
  }catch(e){cmsg("Błąd: "+((e&&e.message)||e),1)}});

// ---- lista ----
// (12.12, prośba właściciela) jeden wspólny odtwarzacz dla przycisków ▶ na liście: klik = graj / pauza, inny wpis = przełącz.
// Postęp jako tło przycisku (--p), w miejscu czasu – ile zostało. Prędkość jak na stronie wpisu (lek.v).
function lkGraj(){if(window.__lkb)return;window.__lkb=1;var A=null,B=null;
  // (12.12) Pulpit: lkl_klik = włączone z listy, lkl_kon = dosłuchane ≥ 80% – raz na wpis na dobę (pamięć lek.z, jak na stronie wpisu; tu litery K / E), bez robotów i admina
  function zd(s,c){try{var D=new Date().toLocaleDateString("sv"),z={};try{z=JSON.parse(localStorage.getItem("lek.z")||"{}")}catch(e){}if(!z||z.d!==D||!z.k)z={d:D,k:{}};
    var k="/aktualnosci/"+s+"/",w=z.k[k]||"";if(w.indexOf(c)>=0)return;z.k[k]=w+c;localStorage.setItem("lek.z",JSON.stringify(z));
    if(navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(navigator.userAgent)||localStorage.getItem("gp.ja")==="1")return;
    if(window.gpZd&&gpZd(c==="K"?"lkl_klik":"lkl_kon"))return;fetch("https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/zdarzenie",{method:"POST",keepalive:true,headers:{apikey:"sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV",Authorization:"Bearer sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV","Content-Type":"application/json"},body:JSON.stringify({p_nazwa:c==="K"?"lkl_klik":"lkl_kon"})}).catch(function(){})}catch(e){}}
  function mm(s){s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+":"+("0"+s%60).slice(-2)}
  function stop(){if(!B)return;B.classList.remove("gra");B.style.removeProperty("--p");var c=B.querySelector(".lkc");if(c)c.textContent=c.getAttribute("data-c");B.setAttribute("aria-pressed","false")}
  document.addEventListener("gp-radio",function(){if(A)A.pause()}); // (30.12) włączone radio (radio.js) – lektor z listy milknie, i odwrotnie (gp-lektor)
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".lkb");if(!b)return;e.preventDefault();
    if(b===B&&A){if(A.paused)A.play().catch(function(){});else A.pause();return}
    if(A){A.pause();stop()}
    var a=new Audio(b.getAttribute("data-a")),v=1;try{v=parseFloat(localStorage.getItem("lek.v"))||1}catch(x){}if([1,1.25,1.5].indexOf(v)<0)v=1;
    A=a;B=b;a.preload="auto";var sl=b.getAttribute("data-s")||"",kon=0;if(sl)zd(sl,"K");
    a.addEventListener("play",function(){document.dispatchEvent(new Event("gp-lektor"));if(B===b){b.classList.add("gra");b.setAttribute("aria-pressed","true")}});
    a.addEventListener("pause",function(){if(B===b){b.classList.remove("gra");b.setAttribute("aria-pressed","false")}});
    a.addEventListener("timeupdate",function(){if(B!==b||!a.duration)return;b.style.setProperty("--p",(a.currentTime/a.duration*100).toFixed(1)+"%");var c=b.querySelector(".lkc");if(c)c.textContent="−"+mm(a.duration-a.currentTime);if(!kon&&sl&&a.currentTime>=a.duration*0.8){kon=1;zd(sl,"E")}});
    a.addEventListener("ended",function(){if(B===b){stop();A=null;B=null}});
    a.play().then(function(){a.playbackRate=v}).catch(function(){stop();A=null;B=null});a.playbackRate=v})}
function initList(){
  var q=$("q"),chips=document.querySelectorAll(".chip"),cat="";
  // (9.12) lista ma strony po 40 wpisów (.akpg). Szukanie / filtr kategorii = wyniki ze WSZYSTKICH wpisów: mały spis /aktualnosci/spis.json,
  // pobierany dopiero przy pierwszym użyciu (albo kliknięciu w pole szukania). Do czasu jego przyjścia – wyniki z tej strony.
  var PG=document.querySelector(".akpg"),WYN=$("akwyn"),SPIS=null,spisP=null;
  function spisLaduj(){if(!PG||spisP)return;spisP=fetch("/aktualnosci/spis.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(d){if(Array.isArray(d)){SPIS=d;apply()}else spisP=null}).catch(function(){spisP=null})}
  var MIES=["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"];
  // (10.12) dopisany bez F5 wpis też ma licznik rozmów „💬 n” (jak po F5) – liczby z pamięci akt.c / ostatniego pobrania
  try{window.__akc=JSON.parse(localStorage.getItem("akt.c")||"null")}catch(e){}
  // (12.12) ▶ lektor przy wpisie (tak samo jak lekBtn w news.mjs) – dla wyników z spis.json i wpisów doklejanych bez F5
  function lkBtn(x){if(!x.l||!/^https:\/\/cdn\.grypopolsku\.pl\/aktualnosci\/audio\/[a-z0-9-]+\.mp3$/.test(x.l))return"";var s=+x.lc||0,c=Math.floor(s/60)+":"+("0"+s%60).slice(-2);
    return '<button type="button" class="lkb" data-a="'+esc(x.l)+'" data-s="'+esc(x.s)+'" aria-label="Posłuchaj wpisu ('+c+')" title="Posłuchaj wpisu"><span class="lki"><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></span><span class="lkt">Posłuchaj</span><span class="lkc" data-c="'+c+'">'+c+'</span></button>'}
  lkGraj();
  function wynItem(x,zT){var u="/aktualnosci/"+encodeURIComponent(x.s)+"/",p=String(x.d||"").split("-"),dl=p.length===3?(+p[2])+" "+MIES[+p[1]-1]+" "+p[0]:"",im=x.h||x.i||"";
    var j={slug:x.s,t:String(x.t).slice(0,200),k:String(x.c||"").slice(0,40),img:/^(https:\/\/cdn\.grypopolsku\.pl\/|\/img\/)/.test(im)?im:"",d:x.d||""};
    var ini=String(x.t).replace(/[^\p{L}\p{N} ]/gu,"").trim().split(/\s+/).slice(0,2).map(function(w){return w[0]}).join("").toUpperCase()||"G.";
    return '<div class="it"'+(zT?' data-t="'+esc((x.t+" "+x.x+" "+x.c).toLowerCase())+'"':'')+' data-c="'+esc(x.c)+'"><a class="cov" href="'+u+'" aria-label="'+esc(x.t)+'">'+(x.i?'<img src="'+esc(x.i)+'" alt="" loading="lazy">':esc(ini))+'</a><div><div class="nmeta"><span class="etag '+esc(x.cc||"c-ogl")+'">'+esc(x.c)+'</span> <span class="d">'+esc(dl)+'</span>'+
      '<span class="ulh nul" role="button" tabindex="0" aria-pressed="false" aria-label="Zapisz na później" title="Zapisz na później (Moje ulubione → Aktualności)" data-ul="n" data-j="'+esc(JSON.stringify(j))+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></span></div>'+
      '<h3><a href="'+u+'">'+esc(x.t)+'</a></h3><p class="ex">'+esc(x.x)+'</p><div class="bar">'+(zT?'<a class="pb" href="'+u+'#komentarze" data-cnt="'+esc(x.s)+'">💬 '+(+((window.__akc||{})["news:"+x.s])||0)+'</a>':'')+'<a class="more" href="'+u+'">Czytaj i komentuj →</a>'+lkBtn(x)+'</div></div></div>'}
  function apply(){var s=(q.value||"").toLowerCase().trim(),n=0,els=document.querySelectorAll("[data-t]"),widok=cat==="Premiery"||cat==="Zwiastuny";
    var wsz=!!(PG&&SPIS&&!widok&&(s||cat)),h="";
    // (6.12) widoki „Premiery” / „Zwiastuny” (data-v) – tylko pod swoim filtrem, wtedy bez listy wpisów i bez ramki na telefonie
    els.forEach(function(el){var v=el.hasAttribute("data-v"),ok=v?cat===el.getAttribute("data-c"):!wsz&&(!cat||el.getAttribute("data-c")===cat)&&(!s||el.getAttribute("data-t").indexOf(s)>-1);el.classList.toggle("h",!ok);if(ok)n++});
    if(wsz)SPIS.forEach(function(x){if((!cat||x.c===cat)&&(!s||(x.t+" "+x.x+" "+x.c).toLowerCase().indexOf(s)>-1)){h+=wynItem(x);n++}});
    if(WYN&&WYN.__h!==h){WYN.innerHTML=h;WYN.__h=h;if(h&&window.UL&&UL.maluj)UL.maluj()}
    if(PG)PG.classList.toggle("h",!!(widok||s||cat));if(PG&&!widok&&(s||cat))spisLaduj();
    var mi=document.querySelector(".akmini");if(mi)mi.classList.toggle("h",widok);
    $("empty").style.display=n?"none":""}
  q.addEventListener("input",apply);q.addEventListener("focus",spisLaduj);
  // (9.12) przeglądarka trzyma stronę Aktualności do 10 min (GitHub Pages) – po przejściu z innej karty nowego wpisu nie było widać bez F5.
  // Na pierwszej stronie listy sprawdzamy małą listę 10 najnowszych i dopisujemy na górze to, czego tu jeszcze nie ma.
  // (1.01.2027) to samo po powrocie na kartę (najwyżej co 10 minut); kto czyta listę niżej, temu niczego nie przesuwamy – wpis dojdzie przy następnym powrocie
  function nowsze(wroc){if(wroc&&window.pageYOffset>300){ODS.a=0;return}fetch("/aktualnosci/najnowsze.json",{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(d){
    var pierwszy=document.querySelector(".panel .hero, .panel .it[data-t]");if(!Array.isArray(d)||!pierwszy)return;var jest={},nowe="";
    document.querySelectorAll(".panel .hero h3 a, .panel .it[data-t] h3 a").forEach(function(a){jest[a.getAttribute("href")]=1});
    for(var i=0;i<d.length;i++){if(jest["/aktualnosci/"+d[i].s+"/"])break;nowe+=wynItem(d[i],true)}
    if(!nowe)return;var przed=pierwszy.previousElementSibling;pierwszy.insertAdjacentHTML("beforebegin",nowe);
    // (10.12) wyróżniony (złota ramka) ma być najnowszy wpis – jak po F5: stary „hero” staje się zwykłym wpisem, pierwszy dopisany dostaje „hero”
    var nw1=przed?przed.nextElementSibling:pierwszy.parentNode.firstElementChild;if(pierwszy.classList.contains("hero")&&nw1&&nw1!==pierwszy&&nw1.classList.contains("it")){pierwszy.classList.remove("hero");pierwszy.classList.add("it");nw1.classList.remove("it");nw1.classList.add("hero")}
    apply();if(window.UL&&UL.maluj)UL.maluj()}).catch(function(){if(wroc)ODS.a=0})}
  if(!/\/strona\/\d+\/?$/.test(location.pathname)){nowsze();nowszeNewsy=function(){nowsze(1)}}
  // (11.12) nowy pasek: widoki (.akseg [data-w]: "" = Wiadomości, Premiery, Zwiastuny = wideo) + zakładki kategorii i menu „Więcej” (.akbar [data-c]).
  // Jedna zmienna „cat” jak wcześniej: widok albo kategoria. Adres: #premiery, #zwiastuny, #<kategoria> (np. #zapowiedz, #za-darmo).
  var SEG=[].slice.call(document.querySelectorAll(".akseg button[data-w]")),TABS=[].slice.call(document.querySelectorAll(".akbar [data-c]")),MORE=document.querySelector(".akmore"),POP=$("akpop"),TB=document.querySelector(".aktabs");
  function jestWidok(c){return c==="Premiery"||c==="Zwiastuny"}
  function stan(){var w=jestWidok(cat),wm=null;
    var pd=document.documentElement;if(pd.hasAttribute("data-prem")!==(cat==="Premiery"))pd.toggleAttribute("data-prem",cat==="Premiery"); // (29.12) kalendarz premier na całą szerokość (premiery.css)
    SEG.forEach(function(b){var o=b.getAttribute("data-w")===(w?cat:"");if(b.classList.contains("on")!==o)b.classList.toggle("on",o);b.setAttribute("aria-pressed",o)});
    TABS.forEach(function(b){var o=!w&&b.getAttribute("data-c")===cat;if(b.classList.contains("on")!==o)b.classList.toggle("on",o);if(b.classList.contains("akt"))b.setAttribute("aria-pressed",o);if(o&&b.classList.contains("akpi"))wm=b});
    if(MORE){var kl="akt akmore"+(MORE.classList.contains("otw")?" otw":"")+(wm?" on "+((wm.className.match(/c-[a-z]+/)||[""])[0]):""),t=wm?wm.getAttribute("data-l"):"Więcej";if(MORE.className!==kl)MORE.className=kl;if(MORE.firstChild.textContent!==t)MORE.firstChild.textContent=t}
    if(TB&&TB.classList.contains("h")!==w)TB.classList.toggle("h",w)}
  function wybierz(c,anim){var zr=false,go=function(){if(zr)return;zr=true;cat=c;stan();apply()},d=document.documentElement; // (11.12) zapas: gdy przeglądarka wstrzyma klatki (karta w tle), filtr i tak działa po 250 ms
    if(anim)setTimeout(go,250);
    if(anim&&document.startViewTransition&&!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))document.startViewTransition(go);else go();
    d.removeAttribute("data-akv");d.removeAttribute("data-akk");var st=$("akkst");if(st)st.remove()} // (6.12) znaczniki z pierwszej klatki niepotrzebne – dalej rządzi apply()
  function hashDla(c){if(c==="Premiery")return "#premiery";if(c==="Zwiastuny")return "#zwiastuny";var h="";TABS.forEach(function(b){if(c&&b.getAttribute("data-c")===c)h="#"+b.getAttribute("data-k")});return h}
  function zamknijMenu(){if(!POP)return;if(POP.hidePopover){try{POP.hidePopover()}catch(e){}}POP.classList.remove("open");if(MORE){MORE.classList.remove("otw");MORE.setAttribute("aria-expanded","false")}}
  function klik(c){wybierz(c,true);zamknijMenu();var h=hashDla(c);if(location.hash!==h)history.replaceState(null,"",location.pathname+location.search+h);zHash.o=h}
  SEG.forEach(function(b){b.addEventListener("click",function(){klik(b.getAttribute("data-w")||"")})});
  TABS.forEach(function(b){b.addEventListener("click",function(){klik(b.getAttribute("data-c")||"");if(b.classList.contains("akt")&&b.scrollIntoView&&TB&&TB.scrollWidth>TB.clientWidth)b.scrollIntoView({block:"nearest",inline:"center",behavior:"smooth"})})});
  // (11.12) telefon: przyklejone zostają tylko zakładki – pasek wysuwa się w górę o wysokość przełączników i szukajki
  (function(){var N=document.querySelector(".akbar");if(!N||!TB)return;var ost="";var lic=function(){var v=-TB.offsetTop+"px";if(v!==ost){ost=v;N.style.setProperty("--akst",v)}};lic();if(window.ResizeObserver)new ResizeObserver(lic).observe(N);else addEventListener("resize",lic)})();
  // menu „Więcej”: wbudowany popover przeglądarki (Esc / klik obok zamyka); starsze przeglądarki – zwykłe pokaż/ukryj
  if(MORE&&POP){var natyw=typeof POP.showPopover==="function";
    // (11.12) miejsce menu ustawiane PRZED pokazaniem (beforetoggle) – wcześniej przez 1 klatkę rysowało się w lewym górnym rogu (zgłoszenie właściciela)
    var poz=function(){if(window.matchMedia&&matchMedia("(max-width:640px)").matches){POP.style.left=POP.style.top=POP.style.right="";return}
      var r=MORE.getBoundingClientRect();POP.style.right="auto";POP.style.left=Math.max(8,Math.min(r.right,document.documentElement.clientWidth-8)-320)+"px";POP.style.top=(r.bottom+6)+"px"};
    var ustaw=function(o){MORE.classList.toggle("otw",o);MORE.setAttribute("aria-expanded",o)};
    if(natyw){POP.addEventListener("beforetoggle",function(e){if(e.newState==="open")poz()});POP.addEventListener("toggle",function(e){ustaw(e.newState==="open")})}
    else{MORE.removeAttribute("popovertarget");MORE.addEventListener("click",function(e){e.stopPropagation();var o=!POP.classList.contains("open");if(o)poz();POP.classList.toggle("open",o);ustaw(o)});
      document.addEventListener("click",function(e){if(POP.classList.contains("open")&&!POP.contains(e.target)){POP.classList.remove("open");ustaw(false)}})}
    var pozO=function(){if(MORE.classList.contains("otw"))poz()};
    addEventListener("scroll",pozO,{passive:true});addEventListener("resize",pozO)}
  // #premiery / #zwiastuny / #<kategoria> – od razu właściwy widok (linki „Pełny kalendarz →”, „Wszystkie zwiastuny →”, link do kategorii z Discorda)
  function zHash(){var h=location.hash.slice(1),c=null;
    if(h==="premiery-kalendarz"){if(window.__prw)__prw("k");h="premiery"} // (29.12) link prosto do kalendarza miesięcznego
    if(h==="premiery"||h==="zwiastuny"){var w=h==="premiery"?"Premiery":"Zwiastuny";if(SEG.some(function(b){return b.getAttribute("data-w")===w}))c=w}
    else if(h)TABS.forEach(function(b){if(b.getAttribute("data-k")===h)c=b.getAttribute("data-c")});
    if(c!==null){if(c!==cat||zHash.o===undefined)wybierz(c);if(jestWidok(c)&&zHash.o!==undefined&&location.hash!==zHash.o)window.scrollTo(0,0)} // (6.12) widoki: strona zawsze od góry (prośba właściciela)
    else{if(zHash.o!==undefined&&cat&&!h)wybierz("");document.documentElement.removeAttribute("data-akv");document.documentElement.removeAttribute("data-akk");var st=$("akkst");if(st)st.remove()}
    zHash.o=location.hash}
  zHash();addEventListener("hashchange",zHash);
  // (6.12) zwiastuny: po 24 na stronie, na dole numery stron (1 2 3 … jak w katalogu)
  (function(){var g=document.querySelector(".zwgrid");if(!g)return;var el=[].slice.call(g.children),N=24,ile=Math.ceil(el.length/N);if(ile<2){g.classList.add("zwok");return}
    var pg=document.createElement("nav");pg.className="pager zwpg";pg.setAttribute("aria-label","Strony zwiastunów");g.parentNode.insertBefore(pg,g.nextSibling);
    function nr(n){var a=[],i;for(i=1;i<=ile;i++)if(i===1||i===ile||Math.abs(i-n)<=2)a.push(i);else if(a[a.length-1]!=="…")a.push("…");return a}
    function idz(n,przewin){n=Math.max(1,Math.min(ile,n));el.forEach(function(e,i){var d=i>=(n-1)*N&&i<n*N?"":"none";if(e.style.display!==d)e.style.display=d});g.classList.add("zwok");
      pg.innerHTML=(n>1?'<button type="button" class="btn" data-zp="'+(n-1)+'" aria-label="Poprzednia strona">←</button>':'')+nr(n).map(function(i){return i==="…"?'<span class="gap">…</span>':'<button type="button" class="btn'+(i===n?' on':'')+'" data-zp="'+i+'"'+(i===n?' aria-current="page"':'')+'>'+i+'</button>'}).join("")+(n<ile?'<button type="button" class="btn" data-zp="'+(n+1)+'" aria-label="Następna strona">→</button>':'');
      if(przewin){var t=g.closest(".akv")||g;t.scrollIntoView({block:"start",behavior:"smooth"})}}
    pg.addEventListener("click",function(e){var b=e.target.closest("[data-zp]");if(b)idz(+b.getAttribute("data-zp"),true)});idz(1)})();
  // zwiastun: okienko z odtwarzaczem YouTube (youtube-nocookie), Esc / klik obok = zamknij
  document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-yt].zwk,[data-yt].pxyt");if(!b)return;e.preventDefault();
    var o=document.createElement("div");o.className="zwov";o.innerHTML='<div class="zwbox"><button type="button" class="zwx" aria-label="Zamknij">✕</button><iframe src="https://www.youtube-nocookie.com/embed/'+encodeURIComponent(b.getAttribute("data-yt"))+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Zwiastun"></iframe></div>';
    function zam(){o.remove();document.removeEventListener("keydown",esc)}function esc(k){if(k.key==="Escape")zam()}
    o.onclick=function(k){if(k.target===o||k.target.closest(".zwx"))zam()};document.addEventListener("keydown",esc);document.body.appendChild(o)});
  // (5.12) liczniki rozmów od razu z pamięci („akt.c”), baza w tle – tekst zmienia się tylko przy innej liczbie
  function pokaz(c){window.__akc=c;document.querySelectorAll("[data-cnt]").forEach(function(el){var t="💬 "+(c["news:"+el.getAttribute("data-cnt")]||0);if(el.textContent!==t)el.textContent=t})}
  try{var c0=JSON.parse(localStorage.getItem("akt.c")||"null");if(c0&&typeof c0==="object")pokaz(c0)}catch(e){}
  if(!sb)return;
  sb.from("tawerna_wpisy").select("gra,odpowiedzi").like("gra","news:%").limit(2000).then(function(r){   // (2.12) rozmowy = wpisy z Tawerny + odpowiedzi
    if(r.error)return;var c={};r.data.forEach(function(x){c[x.gra]=(c[x.gra]||0)+1+(+x.odpowiedzi||0)});
    pokaz(c);try{localStorage.setItem("akt.c",JSON.stringify(c))}catch(e){}},function(){})}

// ---- ROZMOWY (2.12): pod grą i pod wpisem w Aktualnościach są wpisy z Tawerny (tawerna_wpisy z gra = klucz strony).
// Wpis napisany tutaj trafia też do Tawerny (bez tytułu – „krótki wpis”). Odpowiedzi i ❤️ wspólne z Tawerną. Stare komentarze = archiwum.
var KEY="",armed=null,W=[],O=[],MS={},openT={},drafts={},RP={},RZS="nowe",RZF={},RZA={},RZC={},RZH=null;   // RZF = otwarte pole odpowiedzi, RZA = pokazane wszystkie odpowiedzi, RZC = rozwinięty długi wpis, RZH = ostatnio narysowana lista
function can(c){var u=me();var r=u&&rolaZ(u.id);return !!u&&(c.user_id===u.id||r==="mod"||r==="admin")}
// „Lubię to” pod rozmową (30.12, właściciel: znowu kciuk zamiast serduszka z 1.12 – serduszko na stronie znaczy „zapisz do ulubionych”; ten sam obrazek w tawerna.js)
var SERCE='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',SERCE_ON=SERCE.replace('fill="none"','fill="currentColor"').replace('<path d="M7 10v12"/>','');
var RZM=["sty","lut","mar","kwi","maj","cze","lip","sie","wrz","paź","lis","gru"];
function rzKiedy(t){var d=new Date(t),m=Math.floor((Date.now()-d.getTime())/6e4);if(m<1)return "przed chwilą";if(m<60)return m+" min";if(m<1440)return Math.floor(m/60)+" godz.";if(m<2880)return "wczoraj";if(m<10080)return Math.floor(m/1440)+" dni";return d.getDate()+" "+RZM[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?" "+d.getFullYear():"")}
var RZFM=/(^|\n)[ \t]*(#{2,3}[ \t]|[-*•][ \t]|\d{1,2}[.)][ \t]|\[\/?zwijane|\[zdj[eę]cie[ \t]+\d|```)|\*\*[^*\n]+\*\*|(^|[\s(])\*[^*\s][^*\n]*\*/i;
// (26.12) okno do kopiowania („```”) – jak kodHtml() / kodOk() / kodKop() w tawerna.js; „Kopiuj” tylko pod wpisami ekipy strony i twórców (rolę wpisuje baza)
var KODROLE={admin:1,mod:1,dev:1,opiekun:1};
function kodHtml(l,ok){var t=l.join("\n").replace(/^\n+|\s+$/g,"");return t?'<div class="twkod"><code>'+esc(t)+'</code>'+(ok?'<button type="button" data-a="kodkop">Kopiuj</button>':'')+'</div>':""}
function kodKop(b){var c=b.parentNode.querySelector("code"),t=c.textContent;
  function ok(){b.textContent="Skopiowano ✓";b.classList.add("ok");clearTimeout(b._t);b._t=setTimeout(function(){b.textContent="Kopiuj";b.classList.remove("ok")},1800)}
  function nie(){var s=getSelection(),z=document.createRange();z.selectNodeContents(c);s.removeAllRanges();s.addRange(z);favToast("Tekst jest zaznaczony – teraz go skopiuj.")}
  if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,nie);else nie()}
function rzIn(h){return h.split(/(<[^>]+>)/).map(function(p,i){if(i%2)return p;return p.replace(/\*\*([^*\n]+?)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s).,!?:;]|$)/g,"$1<i>$2</i>")}).join("")}
// (30.12) zdjęcia w środku tekstu Tawerny („[zdjęcie 2]”) – jak ZDRE / zdjW() w tawerna.js; pod tekstem zostają tylko niewstawione
var ZDRE=/^\s*\[zdj[eę]cie\s+(\d{1,2})\]\s*$/i;
function zdjW(s,z){var w={},kod=false;String(s||"").split("\n").forEach(function(l){if(/^\s*```\s*$/.test(l)){kod=!kod;return}var m=!kod&&ZDRE.exec(l);if(m&&z[m[1]-1])w[m[1]-1]=1});return w}
function rzTx(t,rola,z,href){t=String(t==null?"":t);if(!RZFM.test(t))return rzTx0(t);   // formatowanie jak w Tawernie (**b**, *i*, ## , - , 1. , [zwijane], ```)
  var out="",par=[],lst=null,zw=0,kod=null,kop=!!KODROLE[rola];
  function fp(){if(par.length){out+='<p>'+par.map(function(x){return rzIn(rzTx0(x))}).join("<br>")+'</p>';par=[]}}
  function fl(){if(lst){out+='</'+lst+'>';lst=null}}
  t.replace(/\r/g,"").split("\n").forEach(function(l){var m;
    if(/^\s*```\s*$/.test(l)){if(kod){out+=kodHtml(kod,kop);kod=null}else{fp();fl();kod=[]}return}
    if(kod){kod.push(l);return}
    if((m=ZDRE.exec(l))){fp();fl();var zu=z&&z[m[1]-1];if(zu)out+='<a class="rzimg n1" href="'+href+'"><img src="'+esc(zu)+'" alt="Zdjęcie '+(+m[1])+'" loading="lazy"></a>';return}
    if((m=l.match(/^\s*\[zwijane:?\s*([^\]]*)\]\s*$/i))){fp();fl();out+='<details class="rzzw"><summary>'+rzIn(esc(m[1].trim()||"Więcej"))+'</summary>';zw++;return}
    if(/^\s*\[\/zwijane\]\s*$/i.test(l)){fp();fl();if(zw){zw--;out+='</details>'}return}
    if((m=l.match(/^\s*#{2,3}\s+(.+)$/))){fp();fl();out+='<h3>'+rzIn(rzTx0(m[1]))+'</h3>';return}
    if((m=l.match(/^\s*[-*•]\s+(.+)$/))){fp();if(lst!=="ul"){fl();out+='<ul>';lst="ul"}out+='<li>'+rzIn(rzTx0(m[1]))+'</li>';return}
    if((m=l.match(/^\s*(\d{1,2})[.)]\s+(.+)$/))){fp();if(lst!=="ol"){fl();out+='<ol'+(+m[1]>1?' start="'+(+m[1])+'"':'')+'>';lst="ol"}out+='<li>'+rzIn(rzTx0(m[2]))+'</li>';return}
    if(!l.trim()){fp();fl();return}
    fl();par.push(l)});
  if(kod)out+=kodHtml(kod,kop);
  fp();fl();while(zw-->0)out+='</details>';
  return '<div class="rzf">'+out+'</div>'}
var RZTAG=/https?:\/\/[^\s<]+|(^|[\s(])#([\p{L}\p{N}_]{2,40})|(^|[\s(])@([\p{L}\p{N}_.\-]{2,31})/gu;   // (30.12) #tagi i @wzmianki klikalne jak w Tawernie (tx() w tawerna.js)
function rzTx0(t){return esc(t).replace(RZTAG,function(u,p1,tag,p2,nk){
  if(tag!==undefined)return /^\d+$/.test(tag)?u:p1+'<a class="rzhs" href="/tawerna/?szukaj='+encodeURIComponent("#"+tag)+'">#'+tag+'</a>';
  if(nk!==undefined){var og=(nk.match(/[.\-]+$/)||[""])[0];nk=nk.slice(0,nk.length-og.length);return nk.length<2?u:p2+'<a class="rzhs" href="/#/profil/'+encodeURIComponent(nk)+'">@'+nk+'</a>'+og}
  var c=u.replace(/[.,;:!?)\]]+$/,"");return '<a href="'+c+'" target="_blank" rel="nofollow ugc noopener">'+c+'</a>'+u.slice(c.length)})}
function rzUrl(w){var s=stSlug(w.tytul||"");if(s.length>60){s=s.slice(0,61);s=s.slice(0,s.lastIndexOf("-"))||s.slice(0,60)}return "/tawerna/"+w.id+(s?"-"+s:"")+"/"}   // tak samo jak wUrl() w tawerna.js
function rzOdpN(n){return n===1?"odpowiedź":"odpowiedzi"}
function rzBadge(x){var r=x.rola;if(r==="admin")return '<span class="modb">Admin</span>';if(r==="mod")return '<span class="modb">Moderator</span>';if(r==="dev"||x.ranga==="DEV")return '<span class="devb">DEV</span>';if(x.ranga)return '<span class="opb">'+esc(x.ranga)+'</span>';return ''}
function rzKto(x){return '<b>'+(x.user_id?'<a class="cnick" href="/#/profil/'+esc(x.user_id)+'" title="Zobacz profil">'+esc(x.author||"Gracz")+'</a>':esc(x.author||"Gracz"))+'</b>'+lvBadge(x.user_id)+rzBadge(x)}
function rzSerce(k,x){var on=!!MS[k+x.id];return '<button type="button" data-a="serce" data-o="'+k+'" data-i="'+x.id+'" class="lkh'+(on?' liked':'')+'" aria-pressed="'+on+'" title="Lubię to">'+(on?SERCE_ON:SERCE)+(+x.serca?'<span>'+(+x.serca)+'</span>':'')+'</button>'}
// (30.12, właściciel wybrał makietę „Karty”) rozmowa = osobna karta, odpowiedzi od razu widoczne w ciemniejszym bloku, „Usuń” pod „⋯”
function rzI(d,s){return '<svg width="'+(s||18)+'" height="'+(s||18)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'}
var RZI={dol:'<path d="M6 9l6 6 6-6"/>',gora:'<path d="M6 15l6-6 6 6"/>',odp:'<path d="M20.5 11.5a8 8 0 0 1-11.8 7L4 20l1.5-4.5a8 8 0 1 1 15-4z"/>',kropki:'<path d="M6 12h.1M12 12h.1M18 12h.1" stroke-width="2.8"/>'};
function rzMenu(k,x){return can(x)?'<span class="rzme"><button type="button" class="rzmb" data-a="menu" aria-label="Więcej" title="Więcej" aria-haspopup="true" aria-expanded="false">'+rzI(RZI.kropki,20)+'</button><span class="rzmn" hidden><button type="button" data-a="del" data-o="'+k+'" data-i="'+x.id+'">Usuń</button></span></span>':''}
function rzMenuZ(b){document.querySelectorAll("#komentarze .rzmn:not([hidden])").forEach(function(m){if(b&&m===b.nextElementSibling)return;m.hidden=true;m.previousElementSibling.setAttribute("aria-expanded","false")})}
document.addEventListener("click",function(e){if(!(e.target.closest&&e.target.closest(".rzme")))rzMenuZ()});
document.addEventListener("keydown",function(e){if(e.key==="Escape")rzMenuZ()});
function rzZd(w){return (Array.isArray(w.zdjecia)?w.zdjecia:[]).filter(function(u){return /^https:\/\/cdn\.grypopolsku\.pl\//.test(u)})}
function rzHr(w,wp){return wp?rzUrl(wp)+"#odp-"+w.id:rzUrl(w)}
function rzImg(w,wp){var z=rzZd(w),wt=zdjW(w.tresc,z);z=z.filter(function(u,i){return !wt[i]}).slice(0,4);return z.length?'<a class="rzimg n'+z.length+'" href="'+rzHr(w,wp)+'">'+z.map(function(u){return '<img src="'+esc(u)+'" alt="Zrzut ekranu" loading="lazy">'}).join("")+'</a>':''}
function rzPole(id,ph,k,btn,msg){return av(myAvatar(),nick())+'<textarea class="t" id="'+id+'" rows="1" maxlength="3000" placeholder="'+ph+'" aria-label="'+ph+'"></textarea>'+cnarz(k,btn)+'<p class="msg" id="'+msg+'"></p>'}
// pole rośnie razem z tekstem (do 320 px, dalej się przewija)
function rzWys(t){t.style.height="";if(t.value&&t.scrollHeight>t.clientHeight+2)t.style.height=Math.min(t.scrollHeight,320)+"px";t.style.overflowY=t.value&&t.scrollHeight>320?"auto":""}
document.addEventListener("input",function(e){var t=e.target;if(t&&t.tagName==="TEXTAREA"&&t.closest("#komentarze"))rzWys(t)});
function odpHtml(o,w){return '<div class="rzo" id="odp-'+o.id+'">'+av(o.avatar_url,o.author)+'<div class="cmain"><div class="rzg"><div class="cmeta">'+rzKto(o)+'<span>'+esc(rzKiedy(o.created_at))+'</span>'+(w.rozwiazanie_id===o.id?'<span class="rzok">✓ Rozwiązanie</span>':'')+'</div>'+rzMenu("o",o)+'</div>'+(o.tresc?'<div class="cbody">'+rzTx(o.tresc,o.rola,rzZd(o),rzHr(o,w))+'</div>':'')+rzImg(o,w)+
  '<div class="act">'+rzSerce("o",o)+'<button type="button" data-a="reply" data-i="'+w.id+'" data-p="'+o.id+'">Odpowiedz</button></div></div></div>'}
// odpowiedzi: gdy jest ich więcej niż 3, widać 2 ostatnie i „Pokaż N wcześniejszych”
function rzWcz(n){var d=n%10,s=n%100;return n+" "+(d>=2&&d<=4&&(s<10||s>=20)?"wcześniejsze":"wcześniejszych")+"<em> odpowiedzi</em>"}
function threadHtml(w,reps){
  var f=RZF[w.id],n=reps.length,u=n>3&&!RZA[w.id]?n-2:0,rp=RP[w.id],na=rp&&O.filter(function(o){return o.id===rp})[0];
  var form=!f?'':me()?'<div class="rform cin">'+(na?'<p class="msg rzna">Odpowiadasz <b>'+esc(na.author||"Gracz")+'</b> <button class="linkb" type="button" data-a="nopar" data-i="'+w.id+'" aria-label="Odpowiedz na cały wpis">✕</button></p>':'')+rzPole("rb"+w.id,"Twoja odpowiedź…",w.id,'<button class="btn pri" type="button" data-a="rsend" data-i="'+w.id+'">Wyślij</button>',"rm"+w.id)+'</div>'
    :'<p class="msg">Aby odpowiedzieć, <button class="linkb" type="button" data-a="login">zaloguj się</button>.</p>';
  return '<div class="thread" id="th'+w.id+'">'+(n>3?'<button type="button" class="rzwc" data-a="wcz" data-i="'+w.id+'">'+(u?"<span>Pokaż "+rzWcz(u)+"</span>"+rzI(RZI.gora):"<span>Pokaż mniej<em> odpowiedzi</em></span>"+rzI(RZI.dol))+'</button>':'')+reps.slice(u).map(function(o){return odpHtml(o,w)}).join("")+form+'</div>'}
// długi wpis skrócony (liczone z tekstu, nie z wysokości – nic nie skacze po narysowaniu); „Czytaj całość” rozwija na miejscu
function rzDl(t){t=String(t||"");return t.length>700||t.split("\n").length>11}
function wpisHtml(w,reps,pier){var n=reps.length,otw=openT[w.id]===undefined?pier:openT[w.id],tr=n&&otw||RZF[w.id],dl=rzDl(w.tresc),kt=[],os={};
  reps.forEach(function(o){var k=o.user_id||o.author;if(!os[k]&&kt.length<3){os[k]=1;kt.push(av(o.avatar_url,o.author))}});
  return '<article class="rzw" id="wpis-'+w.id+'"><div class="rzg">'+av(w.avatar_url,w.author)+'<div class="cmeta">'+rzKto(w)+'<span>'+esc(rzKiedy(w.created_at))+'</span>'+(w.przypiety?'<span class="rzpn"><i class=ik-pin></i> Przypięte</span>':'')+(w.rozwiazanie_id?'<span class="rzok">✓ Rozwiązane</span>':'')+'</div>'+rzMenu("w",w)+'</div>'+
    (w.bez_tytulu?'':'<a class="rzt" href="'+rzUrl(w)+'">'+esc(w.tytul)+'</a>')+(w.tresc?'<div class="cbody'+(dl&&!RZC[w.id]?' rzcl':'')+'">'+rzTx(w.tresc,w.rola,rzZd(w),rzHr(w))+'</div>':'')+(dl?'<button type="button" class="rzwc" data-a="calosc" data-i="'+w.id+'">'+(RZC[w.id]?"Zwiń"+rzI(RZI.gora):"Czytaj całość"+rzI(RZI.dol))+'</button>':'')+rzImg(w)+(w.yt?'<a class="rzyt" href="https://www.youtube.com/watch?v='+esc(w.yt)+'" target="_blank" rel="noopener">▶ Film na YouTube</a>':'')+
    '<div class="act">'+rzSerce("w",w)+(n&&!tr?'<button type="button" class="rzod" data-a="thread" data-i="'+w.id+'"><span class="rzkt">'+kt.join("")+'</span>'+n+' '+rzOdpN(n)+rzI(RZI.dol)+'</button>':'<button type="button" data-a="reply" data-i="'+w.id+'" data-p="0">'+rzI(RZI.odp,20)+'Odpowiedz</button>')+
    '<a class="rztw" href="'+rzUrl(w)+'">W Tawernie</a></div>'+(tr?threadHtml(w,reps):'')+'</article>'}
function renderList(){
  document.querySelectorAll("textarea[id^=rb]").forEach(function(t){drafts[t.id]=t.value});
  var rep={};O.forEach(function(o){(rep[o.wpis_id]=rep[o.wpis_id]||[]).push(o)});
  var lst=W.slice().sort(function(a,b){if(a.przypiety!==b.przypiety)return a.przypiety?-1:1;
    if(RZS==="pop"){var d=((+b.serca||0)+(rep[b.id]||[]).length*2)-((+a.serca||0)+(rep[a.id]||[]).length*2);if(d)return d}
    return a.created_at<b.created_at?1:-1});
  // licznik i „Wszystkie w Tawernie →” są obok tytułu (link jest w HTML strony od początku – nic nie zjeżdża). (2.12) artykuł ma swoje subforum
  var c=$("ccount"),l=$("rzall"),ile=W.length+O.length;if(c)c.textContent=l?ile||"":ile;
  if(l)l.href=!ile?"/tawerna/?gra="+encodeURIComponent(KEY):(/^news:/.test(KEY)?"/tawerna/artykul/"+encodeURIComponent(KEY.slice(5)):"/tawerna/gra/"+encodeURIComponent(KEY))+"/"
  // od razu widać odpowiedzi pierwszej rozmowy, która je ma; pozostałe rozwija „n odpowiedzi”
  var pier=(lst.filter(function(w){return rep[w.id]})[0]||{}).id;
  var h=(lst.length>1?'<div class="rztabs"><button type="button" data-a="sort" data-s="nowe" class="'+(RZS==="nowe"?"on":"")+'" aria-pressed="'+(RZS==="nowe")+'">Najnowsze</button><button type="button" data-a="sort" data-s="pop" class="'+(RZS==="pop"?"on":"")+'" aria-pressed="'+(RZS==="pop")+'">Najpopularniejsze</button></div>':'')+
    (lst.length?lst.map(function(w){return wpisHtml(w,rep[w.id]||[],w.id===pier)}).join(""):'<p class="msg">Nikt jeszcze nic nie napisał. Bądź pierwszy!</p>');
  if(h!==RZH||!$("clist").querySelector(".rzw,.msg")){RZH=h;$("clist").innerHTML=h;   // ta sama treść nie jest wstawiana drugi raz
    Object.keys(drafts).forEach(function(k){var t=$(k);if(t&&drafts[k]){t.value=drafts[k];rzWys(t)}})}
  rzSkok()}
// skok do wpisu / odpowiedzi z adresu: #wpis-12, #odp-5, stare #komentarz-40 i #komentarze-c40 (mapa tawerna_z_komentarzy), #komentarze-lista
var RZJ=0;
async function rzSkok(){if(RZJ||!W.length)return;var h=location.hash,m,el=null;
  if((m=/^#(wpis|odp)-(\d+)$/.exec(h))){if(m[1]==="odp"){var o=O.filter(function(x){return x.id===+m[2]})[0];if(o){RZJ=1;openT[o.wpis_id]=RZA[o.wpis_id]=true;renderList();RZJ=0}}else if(!RZC[m[2]]){RZJ=1;RZC[m[2]]=true;renderList();RZJ=0}el=$(m[1]+"-"+m[2])}
  else if((m=/^#komentarz(e-c|-)(\d+)$/.exec(h))){RZJ=1;try{var r=await sb.from("tawerna_z_komentarzy").select("wpis_id,odp_id").eq("kom_id",+m[2]).maybeSingle();if(r.data){var rw=r.data.wpis_id;RZC[rw]=true;if(r.data.odp_id)openT[rw]=RZA[rw]=true;if(m[1]==="e-c")openT[rw]=RZF[rw]=true;renderList();el=$(r.data.odp_id?"odp-"+r.data.odp_id:"wpis-"+r.data.wpis_id)}}catch(e){}}
  else if(h==="#komentarze-lista"||h==="#rozmowy"){RZJ=1;var go=function(){var l=$("clist");if(l){l.scrollIntoView({block:"start"});window.scrollBy(0,-16)}};go();setTimeout(go,500);return}
  else return;
  RZJ=1;if(!el)el=$("komentarze");if(el){el.scrollIntoView({block:"center"});el.classList.add("chl");setTimeout(function(){el.classList.remove("chl")},2600)}}
// Rozmowy tej strony zapamiętane w przeglądarce (localStorage „kr”, 20 ostatnio oglądanych stron) – pokazujemy je od razu, a w tle pobieramy świeże
// (2.12) moje ❤️ też w pamięci (z numerem konta) – tylko gdy to samo konto jest zalogowane; po wylogowaniu nie używane
function rzMoje(uid){var u=me();if(u)return u.id===uid;try{return Object.keys(localStorage).some(function(k){return /^sb-.*-auth-token$/.test(k)})}catch(e){return false}}
function kcGet(){try{var c=JSON.parse(localStorage.getItem("kr")||"{}");return c[KEY]||null}catch(e){return null}}
function kcSet(){try{var c=JSON.parse(localStorage.getItem("kr")||"{}");var u=me();c[KEY]={t:Date.now(),w:W.slice(0,60),o:O.slice(-200),u:u?u.id:"",m:u?MS:{}};var k=Object.keys(c).sort(function(a,b){return c[b].t-c[a].t});k.slice(20).forEach(function(x){delete c[x]});localStorage.setItem("kr",JSON.stringify(c))}catch(e){}}
try{localStorage.removeItem("kc")}catch(e){}   // stara pamięć komentarzy
var RZW="id,user_id,author,avatar_url,rola,ranga,rodzaj,tytul,tresc,bez_tytulu,zdjecia,yt,przypiety,rozwiazanie_id,odpowiedzi,serca,created_at,edited_at";
async function loadComments(){
  var kc=!W.length?kcGet():null;if(kc&&kc.w&&kc.w.length){W=kc.w;O=kc.o||[];if(kc.u&&kc.m&&rzMoje(kc.u))MS=kc.m;renderList()}
  try{
    var r=await sb.from("tawerna_wpisy").select(RZW).eq("gra",KEY).order("created_at",{ascending:false}).limit(200);
    if(r.error)throw r.error;
    var ids=r.data.map(function(w){return w.id}),o={data:[]};
    if(ids.length){o=await sb.from("tawerna_odp").select("id,wpis_id,parent_id,user_id,author,avatar_url,rola,ranga,tresc,zdjecia,serca,created_at").in("wpis_id",ids).order("created_at",{ascending:true}).limit(3000);if(o.error)throw o.error}
    var ms={},u=me();if(u&&ids.length){var s=await sb.from("tawerna_serca").select("obiekt,obiekt_id").eq("user_id",u.id).limit(5000);if(!s.error)s.data.forEach(function(x){ms[x.obiekt+x.obiekt_id]=1})}
    var zm=JSON.stringify(r.data)!==JSON.stringify(W)||JSON.stringify(o.data)!==JSON.stringify(O)||JSON.stringify(ms)!==JSON.stringify(MS)||!(kc&&kc.w&&kc.w.length);/* (2.12) bez wpisów w pamięci zawsze rysujemy – inaczej zostawało „Wczytywanie rozmów…” */W=r.data;O=o.data;MS=ms;kcSet();
    if(zm)renderList();
    lvFetch(W.map(function(x){return x.user_id}).concat(O.map(function(x){return x.user_id}))).then(function(ok){if(ok)renderList()})}
  catch(e){if(!(kc&&kc.w&&kc.w.length)){RZH=null;$("clist").innerHTML='<p class="msg err">Nie udało się wczytać rozmów.</p>'}}}
function renderForm(){var f=$("cform"),nw=/^news:/.test(KEY);
  // (16.12, właściciel) bez podpisu „Pytania, wrażenia… Każdy wpis widać też w Tawernie”; na wąskim polu krótsza podpowiedź, żeby się nie ucinała
  f.innerHTML=me()?'<div class="cform cin">'+rzPole("cbody",nw?(f.clientWidth<400?'Co o tym myślisz?':'Napisz, co o tym myślisz…'):f.clientWidth>940?'Jak działa spolszczenie? Masz pytanie albo problem z instalacją?':f.clientWidth<400?'Napisz o spolszczeniu…':'Napisz o tym spolszczeniu…',"c",'<button class="btn pri" id="csend" type="button">Wyślij</button>',"cfmsg")+'</div>'
   :'<div class="cform rzgo"><p>'+(nw?'Zaloguj się, żeby napisać, co o tym myślisz.':'Zaloguj się, żeby o coś zapytać albo napisać, jak działa spolszczenie.')+'</p><button class="btn pri" id="cgologin" type="button">Zaloguj się</button></div>'}
async function send(body,wpis,msgEl,btn){
  var u=me();if(!u)return;body=body.trim();var k=wpis||"c",im=CIMG[k]||[];
  if(!body&&!(wpis&&im.length)){msgEl.textContent=wpis?"Napisz odpowiedź albo dodaj zdjęcie.":im.length?"Dopisz parę słów do zdjęcia.":"Napisz coś.";msgEl.className="msg err";return}
  btn.disabled=true;btn.classList.add("busy");
  try{for(var i=0;i<im.length;i++)if(!im[i].url){msgEl.className="msg";msgEl.textContent="Wgrywam zdjęcie "+(i+1)+"/"+im.length+"…";im[i].url=await cWgraj(im[i])}}
  catch(e){btn.disabled=false;btn.classList.remove("busy");msgEl.textContent="Nie udało się wgrać zdjęcia: "+(e.message||e);msgEl.className="msg err";return}
  msgEl.textContent="";var zd=im.map(function(x){return x.url});
  var w=wpis?await sb.from("tawerna_odp").insert({wpis_id:wpis,parent_id:RP[wpis]||null,tresc:body,zdjecia:zd}):await sb.from("tawerna_wpisy").insert({rodzaj:"dyskusja",gra:KEY,bez_tytulu:true,tresc:body,zdjecia:zd});
  btn.disabled=false;btn.classList.remove("busy");
  if(w.error){msgEl.textContent="Nie udało się wysłać: "+plErr(w.error.message);msgEl.className="msg err";return}
  delete CIMG[k];var th=$("cth-"+k);if(th)th.innerHTML="";
  return true}
// ---- (2.12) emoji i zdjęcia w rozmowach pod grą / wpisem – jak w Tawernie (zdjęcia: WebP w przeglądarce, funkcja „tawerna-zdjecie” → R2, do 4) ----
var CEMO=[["Buźki","😀 😁 😂 🤣 😅 😊 🙂 😉 😍 🥰 😎 🤩 🥳 😜 🤪 🤔 🤨 😏 😒 🙄 😬 😮 😱 😳 🥺 😢 😭 😤 😡 🤬 🤯 😴 🤢 🥶 🥵 🤡 💀 👻 🤖 👽"],
  ["Gesty","👍 👎 👏 🙌 🙏 👋 🤝 ✌️ 🤞 👌 🤙 💪 👀 🫡 🤷 🤦 ✍️ 👉"],
  ["Gry","🎮 🕹️ 👾 🏆 🥇 🎯 🎲 🧩 ⚔️ 🛡️ 🏹 🗡️ 💣 🧙 🧟 🐉 🏰 🗺️ 🚀 🏎️ ⚽ 💰 💎 🍄"],
  ["Inne","❤️ 🧡 💔 🔥 💯 ✨ ⭐ 🎉 ✅ ❌ ⚠️ ❓ ❗ 💡 🐛 🔧 ⚙️ 💾 📦 📸 🎬 💬 📝 ⏳ 🇵🇱 🍺 🍕 ☕"]];
var CIK={emo:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01" stroke-width="2.6"/></svg>',
  img:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>'};
var CIMG={},CEMT=null;   // zdjęcia czekające w formularzu („c” = nowy wpis, numer = odpowiedź pod wpisem); pole, do którego wstawiamy emoji
function cthHtml(k){return (CIMG[k]||[]).map(function(x,i){return '<span class="cth"><img src="'+x.src+'" alt="Zdjęcie '+(i+1)+'"><button type="button" data-a="cimgx" data-k="'+k+'" data-n="'+i+'" aria-label="Usuń zdjęcie">✕</button></span>'}).join("")}
function cnarz(k,btn){var n=(CIMG[k]||[]).length;return '<div class="cths" id="cth-'+k+'">'+cthHtml(k)+'</div><div class="ctool"><label class="cic cfile'+(n>=4?' off':'')+'" title="Zdjęcia (do 4) – możesz też wkleić Ctrl+V">'+CIK.img+'<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-cf="'+k+'" aria-label="Dodaj zdjęcia"></label>'+
  '<button type="button" class="cic" data-a="cemo" data-k="'+k+'" title="Emoji" aria-label="Wstaw emoji" aria-haspopup="true">'+CIK.emo+'</button><span class="csp"></span>'+btn+'</div>'}
function cPole(k){return $(k==="c"?"cbody":"rb"+k)}
function cMsg(k){return $(k==="c"?"cfmsg":"rm"+k)}
function cRysuj(k){var th=$("cth-"+k);if(th)th.innerHTML=cthHtml(k);var f=document.querySelector('[data-cf="'+k+'"]');if(f){f.disabled=(CIMG[k]||[]).length>=4;f.parentNode.classList.toggle("off",f.disabled)}}
function cPrep(f){return new Promise(function(ok,no){if(!/^image\/(jpeg|png|webp|gif|bmp)$/i.test(f.type||""))return no(new Error("„"+f.name+"” – wybierz JPG, PNG albo WebP."));if(f.size>25*1024*1024)return no(new Error("„"+f.name+"” jest za duże (najwyżej 25 MB)."));
  (window.createImageBitmap?createImageBitmap(f):Promise.reject()).then(function(bm){var M=1600,k=Math.min(1,M/Math.max(bm.width,bm.height)),W=Math.round(bm.width*k),H=Math.round(bm.height*k),cv=document.createElement("canvas");cv.width=W;cv.height=H;
    var x=cv.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(bm,0,0,W,H);if(bm.close)bm.close();var typ="image/webp",u=cv.toDataURL(typ,.82);
    if(u.indexOf("data:image/webp")!==0){var j=document.createElement("canvas");j.width=W;j.height=H;var y=j.getContext("2d");y.fillStyle="#fff";y.fillRect(0,0,W,H);y.drawImage(cv,0,0);typ="image/jpeg";u=j.toDataURL(typ,.85)}
    ok({typ:typ,dane:u.split(",")[1],src:u})},function(){no(new Error("Nie udało się odczytać „"+f.name+"”."))})})}
async function cDodaj(k,files){var a=[].slice.call(files||[]),m=cMsg(k),wolne=4-(CIMG[k]||[]).length;if(!a.length)return;
  if(!me()){openLogin();return}
  if(a.length>wolne){if(m){m.textContent="Najwyżej 4 zdjęcia.";m.className="msg err"}a=a.slice(0,Math.max(0,wolne))}
  for(var i=0;i<a.length;i++){try{(CIMG[k]=CIMG[k]||[]).push(await cPrep(a[i]))}catch(e){if(m){m.textContent=e.message;m.className="msg err"}}}
  cRysuj(k)}
async function cWgraj(x){var r=await sb.functions.invoke("tawerna-zdjecie",{body:{action:"wgraj",typ:x.typ,dane:x.dane}});
  if(r.error){var j={};try{j=r.error.context&&r.error.context.json?await r.error.context.json():{}}catch(e){}throw new Error(j.error||r.error.message||"błąd")}
  if(!r.data||!r.data.url)throw new Error(r.data&&r.data.error||"brak adresu zdjęcia");return r.data.url}
function cEmoZamknij(){var p=document.querySelector(".cemop");if(p)p.remove()}
function cEmoOtworz(b,k){if(document.querySelector(".cemop")){var by=CEMT===k;cEmoZamknij();if(by)return}CEMT=k;
  var p=document.createElement("div");p.className="cemop";p.setAttribute("role","dialog");p.setAttribute("aria-label","Emoji");
  p.innerHTML=CEMO.map(function(x){return '<div class="cemoh">'+x[0]+'</div><div class="cemog">'+x[1].split(" ").map(function(e){return '<button type="button" data-emo="'+e+'" aria-label="'+e+'">'+e+'</button>'}).join("")+'</div>'}).join("");
  document.body.appendChild(p);var r=b.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight,x=Math.max(8,Math.min(r.left+scrollX-8,scrollX+document.documentElement.clientWidth-w-8)),y=r.bottom+scrollY+6;
  if(r.bottom+h+10>innerHeight&&r.top>h+10)y=r.top+scrollY-h-6;p.style.left=x+"px";p.style.top=y+"px";
  p.addEventListener("click",function(e){var e2=e.target.closest("[data-emo]");if(!e2)return;var t=cPole(CEMT);if(!t){cEmoZamknij();return}
    var a=t.selectionStart||t.value.length,z=t.selectionEnd||a,em=e2.getAttribute("data-emo");t.value=t.value.slice(0,a)+em+t.value.slice(z);t.focus();t.setSelectionRange(a+em.length,a+em.length);t.dispatchEvent(new Event("input",{bubbles:true}))})}
document.addEventListener("click",function(e){var p=document.querySelector(".cemop");if(p&&!p.contains(e.target)&&!(e.target.closest&&e.target.closest('[data-a="cemo"]')))cEmoZamknij()});
document.addEventListener("keydown",function(e){if(e.key==="Escape")cEmoZamknij()});
document.addEventListener("change",function(e){var f=e.target;if(f&&f.getAttribute&&f.hasAttribute("data-cf")){var k=f.getAttribute("data-cf");cDodaj(k==="c"?"c":+k,f.files);f.value=""}});
// Ctrl+V ze zdjęciem (Lightshot, Print Screen, „Kopiuj obraz”)
document.addEventListener("paste",function(e){var t=e.target;if(!t||!t.closest||!t.closest("#komentarze")||t.tagName!=="TEXTAREA")return;var cd=e.clipboardData;if(!cd)return;
  var pl=[].slice.call(cd.files||[]).filter(function(f){return /^image\//.test(f.type)});
  if(!pl.length)pl=[].slice.call(cd.items||[]).filter(function(i){return i.kind==="file"&&/^image\//.test(i.type)}).map(function(i){return i.getAsFile()}).filter(Boolean);
  if(!pl.length)return;e.preventDefault();var k=t.id==="cbody"?"c":+String(t.id).replace(/^rb/,"");if(!k&&k!=="c")return;
  cDodaj(k,pl.map(function(f,i){return new File([f],"zrzut-"+(i+1)+"."+((f.type.split("/")[1])||"png"),{type:f.type})}))});
function initPost(){
  KEY=document.body.getAttribute("data-tw")||document.body.getAttribute("data-key")||"";   // (17.12) rozmowy = klucz gry w Tawernie (data-tw, gdy id gry ≠ adres strony – np. GTA 1 DRE)
  if(!sb){$("cform").hidden=true;$("clist").innerHTML='<p class="msg">Rozmowy są chwilowo niedostępne.</p>';return}
  renderForm();loadComments();
  document.addEventListener("click",async function(ev){
    var t=ev.target.closest&&ev.target.closest("button");if(!t||!t.closest("#komentarze"))return;
    try{
      if(t.id==="cgologin"){openLogin();return}
      if(t.id==="csend"){if(await send($("cbody").value,0,$("cfmsg"),t)){$("cbody").value="";rzWys($("cbody"));$("cfmsg").textContent="";RZS="nowe";loadComments()}return}
      var a=t.getAttribute("data-a"),id=+t.getAttribute("data-i");
      if(a==="kodkop"){kodKop(t);return}
      if(a==="sort"){RZS=t.getAttribute("data-s");renderList();return}
      if(a==="cemo"){var ck=t.getAttribute("data-k");cEmoOtworz(t,ck==="c"?"c":+ck);return}
      if(a==="cimgx"){var ik=t.getAttribute("data-k");ik=ik==="c"?"c":+ik;(CIMG[ik]||[]).splice(+t.getAttribute("data-n"),1);cRysuj(ik);return}
      if(a==="serce"){var u=me();if(!u){openLogin();return}
        var k=t.getAttribute("data-o"),on=!MS[k+id];t.disabled=true;
        var r=await sb.rpc("tawerna_serce",{p_obiekt:k,p_id:id,p_on:on});t.disabled=false;
        if(r.error){alert("Błąd: "+plErr(r.error.message));return}
        if(on)MS[k+id]=1;else delete MS[k+id];(k==="w"?W:O).forEach(function(x){if(x.id===id)x.serca=+r.data||0});kcSet();renderList();return}
      if(a==="login"){openLogin();return}
      if(a==="menu"){var mn=t.nextElementSibling;rzMenuZ(t);mn.hidden=!mn.hidden;t.setAttribute("aria-expanded",String(!mn.hidden));return}
      if(a==="calosc"){RZC[id]=!RZC[id];renderList();if(!RZC[id]){var wk=$("wpis-"+id);if(wk&&wk.getBoundingClientRect().top<0)wk.scrollIntoView({block:"start"})}return}
      if(a==="wcz"){RZA[id]=!RZA[id];renderList();return}
      if(a==="thread"){openT[id]=true;renderList();return}
      if(a==="reply"){if(!me()){openLogin();return}var dp=+t.getAttribute("data-p"),ot=$("rb"+id);
        if(!dp&&ot&&!RP[id]&&!ot.value.trim()&&!(CIMG[id]||[]).length)delete RZF[id];   // drugie kliknięcie „Odpowiedz” przy pustym polu chowa pole
        else{RZF[id]=openT[id]=true;if(dp)RP[id]=dp;else delete RP[id]}
        renderList();var tr=$("rb"+id);if(tr)tr.focus();return}
      if(a==="nopar"){delete RP[id];renderList();return}
      if(a==="rsend"){var okk=await send($("rb"+id).value,id,$("rm"+id),t);if(okk){$("rb"+id).value="";drafts["rb"+id]="";delete RP[id];delete RZF[id];openT[id]=true;loadComments()}return}
      if(a==="del"){var ko=t.getAttribute("data-o"),ak=ko+id;
        if(armed!==ak){armed=ak;t.textContent="Na pewno?";setTimeout(function(){if(armed===ak){armed=null;t.textContent="Usuń"}},3000);return}
        armed=null;var d=await sb.from(ko==="w"?"tawerna_wpisy":"tawerna_odp").delete().eq("id",id);if(d.error)alert("Błąd: "+plErr(d.error.message));else loadComments()}
    }catch(e){alert("Błąd: "+((e&&e.message)||e))}});
  }

// Enter wysyła komentarz lub odpowiedź (Shift+Enter = nowy wiersz)
document.addEventListener("keydown",function(e){
  if(e.key!=="Enter"||e.shiftKey||e.altKey||e.isComposing)return;var t=e.target;
  if(!t||t.tagName!=="TEXTAREA"||!t.classList.contains("t"))return;
  var box=t.closest(".cin,.rform");if(!box)return;var b=box.querySelector('button[data-a="rsend"],#csend');
  if(b&&!b.disabled){e.preventDefault();b.click()}});
// ===== OCENY SPOLSZCZEŃ (strony gier): gwiazdki 1–5 przy każdym fanowskim spolszczeniu =====
// Średnie rysuje skrypt strony (window.__ocDraw / __ocRefresh); tu: moje oceny i zapis kliknięcia (tabela „oceny”).
function ocGra(){return document.body.getAttribute("data-key")||""}
async function ocMine(){if(!document.querySelector(".ocn[data-sp]"))return;var u=me(),m={};
  if(sb&&u){try{var r=await sb.from("oceny").select("sp,ocena").eq("gra",ocGra());if(!r.error)(r.data||[]).forEach(function(x){m[x.sp]=x.ocena})}catch(e){}}
  window.__ocMoje=m;if(window.__ocDraw)window.__ocDraw();if(u&&window.__ocPending)ocRate();ocmZapisz()}
// (2.12) moje oceny zapamiętane (localStorage „ocm”, z numerem konta, 200 gier) – na stronie gry „Twoja ocena” od razu; po wylogowaniu znika
function ocmZapisz(){var u=me();try{if(!u){localStorage.removeItem("ocm");return}var c=JSON.parse(localStorage.getItem("ocm")||"null");if(!c||c.u!==u.id)c={u:u.id,g:{}};var k=ocGra(),m=window.__ocMoje||{};
  delete c.g[k];if(Object.keys(m).length)c.g[k]=m;var ks=Object.keys(c.g);ks.slice(0,Math.max(0,ks.length-200)).forEach(function(x){delete c.g[x]});localStorage.setItem("ocm",JSON.stringify(c))}catch(e){}}
// (30.12) strona ocen (#/oceny): „Twoje oceny” i licznik dnia w pamięci „ov.c” zmieniają się od razu, zapamiętany wygląd idzie do kosza
function ovPamiec(sp,v,prev){try{var u=me(),c=JSON.parse(localStorage.getItem("ov.c")||"null"),k=ocGra()+"|"+sp,vs=JSON.parse(localStorage.getItem("view.snap")||"null");
  if(c&&u&&c.u===u.id){if(c.j&&Array.isArray(c.j.o))c.j={n:c.j.n+(prev?0:1),s:c.j.s+v-(prev||0),o:[[k,v]].concat(c.j.o.filter(function(x){return x[0]!==k})).slice(0,12)};
    if(Array.isArray(c.d)&&c.dz===new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw"}).format(new Date())){var d=c.d.filter(function(x){return x[0]===k})[0];if(d)d[1]=v;else if(!prev)c.d.push([k,v])}
    localStorage.setItem("ov.c",JSON.stringify(c))}
  if(vs&&vs["#/oceny"]){delete vs["#/oceny"];localStorage.setItem("view.snap",JSON.stringify(vs))}}catch(e){}}
async function ocRate(){var p=window.__ocPending;if(!p)return;var u=me();
  if(!sb){window.__ocPending=null;favToast("Ocenianie jest chwilowo niedostępne.",true);return}
  if(!u){openLogin();return}   // ocena czeka na zalogowanie (onAuthStateChange → ocMine → ocRate)
  window.__ocPending=null;var my=window.__ocMoje||(window.__ocMoje={}),prev=my[p.sp];if(prev===p.v)return;
  my[p.sp]=p.v;if(window.__ocDraw)window.__ocDraw();ocmZapisz();
  try{var r=await sb.from("oceny").upsert({user_id:u.id,gra:ocGra(),sp:p.sp,ocena:p.v,updated_at:new Date().toISOString()},{onConflict:"user_id,gra,sp"});
    if(r.error)throw r.error;ovPamiec(p.sp,p.v,prev);
    favToast(prev?"Zmieniono ocenę na "+p.v+"/5.":"Dzięki za ocenę ("+p.v+"/5)!");if(window.__ocRefresh)window.__ocRefresh()}
  catch(e){if(prev)my[p.sp]=prev;else delete my[p.sp];if(window.__ocDraw)window.__ocDraw();var em=String(e&&e.message||"");favToast(/limit/i.test(em)?"Możesz ocenić najwyżej 3 spolszczenia dziennie. Wróć jutro! (Zmiana swojej oceny nie liczy się do limitu.)":"Nie udało się zapisać oceny: "+esc(plErr(em)),true)}}
window.__ocRate=ocRate;
// Tawerna (i inne podstrony ze swoim skryptem) używają tego samego połączenia, logowania i roli; „gp-auth” = zmiana zalogowania/roli
window.__gp={sb:sb,me:me,nick:nick,avatar:myAvatar,role:function(){return myRole},login:function(){openLogin()},av:av,toast:function(t,e){favToast(t,e)},
  liczniki:function(){var u=me();if(u)powFetch(u.id)},
  // (6.12) nowe liczby powiadomień / wiadomości od razu w pasku (np. Tawerna po przeczytaniu rozmowy; test „bez odświeżania”)
  ustawLiczby:function(pn,mn){var u=me();if(!u)return;if(POWN.u!==u.id)POWN={u:u.id,n:0,m:0,s:0};if(pn!=null)POWN.n=+pn||0;if(mn!=null)POWN.m=+mn||0;renderUser()}}; // (2.12) czat w Tawernie: po przeczytaniu rozmowy pasek u góry od razu bez starej liczby
// (2.12) po wylogowaniu: z pamięci znikają moje ❤️ (rozmowy „kr”), wpisy Tawerny z moimi głosami/sercami, własny profil i pulpit admina
function prywCzysc(){try{if(!localStorage.getItem("sb-qbozpokxgtspwdxvbevv-auth-token"))["ul.c","mod.c","kar.c"].forEach(function(k){localStorage.removeItem(k)})}catch(e){}try{var c=JSON.parse(localStorage.getItem("kr")||"{}")||{},z=false;Object.keys(c).forEach(function(k){if(c[k]&&c[k].u){delete c[k].u;delete c[k].m;z=true}});if(z)localStorage.setItem("kr",JSON.stringify(c));
  ["tw.f","tw.t","tw.pf"].forEach(function(k){var m=JSON.parse(localStorage.getItem(k)||"{}")||{},y=false;Object.keys(m).forEach(function(x){if(m[x]&&m[x].u){delete m[x];y=true}});if(y)localStorage.setItem(k,JSON.stringify(m))});localStorage.removeItem("pul.c");localStorage.removeItem("tw.me");localStorage.removeItem("tw.cp");localStorage.removeItem("ocm");localStorage.removeItem("hdr.h")}catch(e){}}
// (2.12) konto założone po kliknięciu zachęty w „Bezpieczeństwie pliku” (rej.z = czas kliknięcia) → +1 „tz_rej” na Pulpicie (baza sprawdza świeżość konta i liczy raz)
function rejZ(){try{var u=me(),t=+localStorage.getItem("rej.z")||0;if(!t)return;if(Date.now()-t>864e5){localStorage.removeItem("rej.z");return}if(!u||!sb)return;
  localStorage.removeItem("rej.z");var rs=localStorage.getItem("rej.s"),zr=rs==="pb"?"pb_rej":rs==="st"?"st_rej":"tz_rej",fk=localStorage.getItem("rej.fav")||"";localStorage.removeItem("rej.s");localStorage.removeItem("rej.fav");
  // (3.12) „Powiadom mnie” po kliknięciu Pobierz: gra od razu do ulubionych (powiadomienie o nowej wersji) – także gdy ktoś miał już konto
  if(fk&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fk))sb.from("favorites").insert({game_key:fk,seen:new Date().toISOString().slice(0,10)}).then(function(){if(typeof favCheck==="function")favCheck()},function(){});
  if(Date.parse(u.created_at||0)<t-60000)return;sb.rpc("zdarzenie",{p_nazwa:zr}).then(function(){},function(){})}catch(e){}}
function gpAuth(){sesOk=true;window.__gp.ready=1;if(!me())prywCzysc();rejZ();try{document.dispatchEvent(new Event("gp-auth"))}catch(e){}logPonow()}
function boot(){
  var pg=document.body.getAttribute("data-page");
  if(pg==="list")initList();
  if(!sb){renderUser();if(pg==="post")initPost();gpAuth();return}
  sb.auth.getSession().then(function(r){session=r.data.session;sesOk=true;renderUser();favCheck();ocMine();
    // sesja zamknięta na serwerze (np. „Wyloguj” na innym urządzeniu) → wylogowanie tylko tutaj, żeby strona nie udawała zalogowania
    if(session)setTimeout(function(){sb.auth.getUser(session&&session.access_token).then(function(u){var m=String(u.error&&(u.error.code||u.error.message)||"");if(u.error&&/session|jwt|not.found|expired|missing|invalid/i.test(m))sb.auth.signOut({scope:"local"})}).catch(function(){})},1500);
    // (30.12) rozmowy od razu (z pamięci przeglądarki), nie dopiero po odpowiedzi bazy o roli – po F5 strona była na chwilę krótsza i wracała w inne miejsce; rola z pamięci (rolaZ), lista rysowana drugi raz tylko, gdy się zmieniła
    var u0=me(),r0=u0?rolaZ(u0.id):null;if(pg==="post")initPost();
    return loadRole().then(function(){if(pg!=="post")renderUser();else if(W.length&&(myRole||null)!==(r0||null))renderList()})}).then(gpAuth,function(){renderUser();if(pg==="post"&&!KEY)initPost();gpAuth()});
  sb.auth.onAuthStateChange(function(ev,s){var was=me(),wasId=was&&was.id,rolaPrzed=myRole;session=s;if(s&&s.user)setTimeout(rejZ,0);if(s&&s.user){try{sessionStorage.removeItem("wroc")}catch(e){}}setTimeout(function(){renderUser();if(!!was!==!!me()){favCheck();ocMine()}
  // ta sama osoba (np. odświeżenie sesji po powrocie do karty) – nie rysujemy od nowa pola komentarza i listy (wpisany tekst zostaje)
  if(wasId&&me()&&me().id===wasId)return;loadRole().then(function(){if(pg==="post"&&KEY){renderForm();renderList()}gpAuth()})},0)});
}
boot();
})();
