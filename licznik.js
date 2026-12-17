// GryPoPolsku.pl – mały licznik (2.12.2026), bez ciasteczek i bez danych osobowych.
// (13.12) Statystyki liczy Umami na naszym serwerze (statystyki.grypopolsku.pl, skrypt licznik.js z data-website-id):
//  – „Teraz na stronie” bierze Pulpit z Umami (osoby z ostatnich 5 min) – koniec sygnału „jestem” co 45 s do Supabase (funkcja „obecny”);
//  – kliknięcie linku z data-pob="<gra>" (przyciski „Pobierz”) = zdarzenie Umami „pobierz” {gra} (+ od 14.12 gs = "<gra>|<spolszczenie>" z data-sp – Statystyki twórców); gdy Umami nie działa (np. bloker) – jak dawniej funkcja Supabase „pobranie”;
//  – window.gpZd(nazwa) – zdarzenia z pasków i zachęt do Umami (zwraca true); false = Umami niedostępny albo zdarzenie *_rej (zostaje w Supabase, sprawdza konto).
//  Pulpit sumuje stare liczby z Supabase i nowe z Umami. Przeglądarka admina się nie liczy (gp.ja + umami.disabled).
(function(){
  var U="https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/",K="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
  function rpc(f,b,keep){try{fetch(U+f,{method:"POST",keepalive:!!keep,headers:{apikey:K,Authorization:"Bearer "+K,"Content-Type":"application/json"},body:JSON.stringify(b)}).catch(function(){})}catch(e){}}
  window.gpZd=function(n,d){try{if(/_rej$/.test(n)||!window.umami||typeof umami.track!=="function")return false;umami.track(n,d);return true}catch(e){return false}};
  // (14.12) „1 osoba = 1 pobranie”: ta sama przeglądarka liczy się raz na spolszczenie na dobę (pamięć pob.z {klucz: data}); kolejne kliknięcia dalej pobierają plik, tylko licznik stoi
  function pobRaz(k){try{var d=new Date(),dz=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate(),z=JSON.parse(localStorage.getItem("pob.z")||"{}"),n={};
    if(z[k]===dz)return false;for(var x in z)if(z[x]===dz)n[x]=dz;n[k]=dz;localStorage.setItem("pob.z",JSON.stringify(n));return true}catch(e){return true}}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-pob]");if(!a)return;var g=a.getAttribute("data-pob"),sp=a.getAttribute("data-sp");if(!pobRaz(sp?g+"|"+sp:g))return;if(!window.gpZd("pobierz",sp?{gra:g,gs:g+"|"+sp}:{gra:g}))rpc("pobranie",{p_gra:g},true)},true);
  window.gpLicznikStop=function(){try{localStorage.setItem("umami.disabled","1")}catch(e){}};   // Pulpit admina: ta przeglądarka przestaje się liczyć
})();
// 3) (3.12) podpowiedź „Twoje gry ze Steam” poza stroną główną – doczytywana tylko, gdy nikt jej jeszcze nie zamknął
(function(){try{if(localStorage.getItem("steam.tip")||location.pathname==="/"||location.pathname==="/index.html")return;var s=document.createElement("script");s.src="/steamtip.js?v=4";s.defer=true;document.head.appendChild(s)}catch(e){}})();
// 3b) (6.12) pulsujący napis „NOWOŚCI” nad przyciskiem Aktualności – na każdej stronie
(function(){try{
  var st=document.createElement("style");
  st.textContent='.btn.aknav{position:relative;overflow:visible}.hbar .btns{padding-top:11px!important;margin-top:-7px}'+
    '.aknw{position:absolute;top:-9px;left:50%;transform:translateX(-50%);padding:1px 6px;border-radius:999px;background:#ff3b30;color:#fff;font-size:9.5px;font-weight:800;letter-spacing:.06em;line-height:13px;border:2px solid var(--bg);pointer-events:none;white-space:nowrap;animation:aknw 1.6s ease-in-out infinite}'+
    '@keyframes aknw{0%,100%{transform:translateX(-50%) scale(1);box-shadow:0 0 0 0 rgba(255,59,48,.55)}50%{transform:translateX(-50%) scale(1.1);box-shadow:0 0 0 4px rgba(255,59,48,0)}}'+
    '@media (prefers-reduced-motion:reduce){.aknw{animation:none}}';
  document.head.appendChild(st);
  function maluj(){[].forEach.call(document.querySelectorAll('.btns a.btn[href="/aktualnosci/"]'),function(a){if(a.querySelector(".aknw"))return;a.classList.add("aknav");var b=document.createElement("span");b.className="aknw";b.textContent="NOWOŚCI";b.setAttribute("aria-hidden","true");a.appendChild(b)})}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",maluj);else maluj();
}catch(e){}})();
// 4) (5.12) Tawerna w pasku u góry: liczba nowych wpisów od ostatniej wizyty w Tawernie („Tawerna 3”) + jeden błysk przycisku na wizytę.
//    Najpierw liczba z pamięci (tw.nw), baza w tle najwyżej co 3 min (samo „ile”, zapytanie HEAD – bez treści). Błąd = nic nie zmieniamy.
//    Kto nie był jeszcze w Tawernie – liczymy wpisy z ostatnich 7 dni. Wejście do Tawerny zeruje licznik (tw.byl).
(function(){try{
  var U="https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/tawerna_wpisy",K="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV",teraz=Date.now(),ls=localStorage;
  function get(k){try{return JSON.parse(ls.getItem(k))}catch(e){return null}}
  function set(k,v){try{ls.setItem(k,JSON.stringify(v))}catch(e){}}
  // (6.12) zalogowany: „ostatnia wizyta” pamięta też serwer (tawerna_bylem / tawerna_nowe) – wspólna dla urządzeń; token sesji z pamięci przeglądarki
  function tok(){try{var x=get("sb-qbozpokxgtspwdxvbevv-auth-token");return x&&x.access_token&&(+x.expires_at||0)*1000>Date.now()+3e4?x.access_token:null}catch(e){return null}}
  function rpc(f,body,keep){var t=tok();if(!t)return null;return fetch("https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/"+f,{method:"POST",keepalive:!!keep,headers:{apikey:K,Authorization:"Bearer "+t,"Content-Type":"application/json"},body:JSON.stringify(body||{})})}
  if(location.pathname.indexOf("/tawerna")===0){var byl=function(ev){var t=Date.now();set("tw.byl",t);set("tw.nw",{n:0,t:t,od:t});var r=rpc("tawerna_bylem",{},!!ev);if(r)r.catch(function(){})};byl();addEventListener("pagehide",byl);return}
  var st=document.createElement("style");
  // (5.12) liczba jako kółko w rogu przycisku (jak przy 🔔) – przycisk się nie poszerza; rządek dostaje u góry miejsce na kółko (padding + ujemny margines = układ bez zmian)
  st.textContent='.btn.twnav{position:relative}.hbar .btns{padding-top:9px;margin-top:-7px}'+
    '.twnw{position:absolute;top:-7px;right:-6px;min-width:20px;height:20px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#ff3b30;color:#fff;font-size:11.5px;font-weight:800;line-height:16px;text-align:center;font-variant-numeric:tabular-nums;border:2px solid var(--bg);pointer-events:none}'+
    '.btn.twbl{background-image:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.38) 50%,transparent 65%);background-size:250% 100%;background-repeat:no-repeat;animation:twbl 1s cubic-bezier(.45,0,.55,1) 1 both,twbg 1.2s ease-in-out 1}'+
    '@keyframes twbl{from{background-position:150% 0}to{background-position:-50% 0}}@keyframes twbg{0%,100%{box-shadow:0 0 0 0 transparent}45%{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 35%,transparent);border-color:var(--accent);color:var(--accent)}}'+
    '@media (prefers-reduced-motion:reduce){.btn.twbl{animation:none;background-image:none}}';
  document.head.appendChild(st);
  function linki(){return [].slice.call(document.querySelectorAll('.btns a.btn[href="/tawerna/"]'))}
  // (6.12) kółko = element z data-licz="tw" (wspólne liczby strony: liczUstaw w index.html / news.js); bez nich – to samo tutaj
  function maluj(n){linki().forEach(function(a){a.classList.add("twnav");var b=a.querySelector(".twnw"),t=n>9?"9+":String(n);
    if(!b){b=document.createElement("span");b.className="twnw";b.setAttribute("data-licz","tw");b.setAttribute("data-lf","9");b.style.display="none";a.appendChild(b)}
    if(!window.liczUstaw){var d=n>0?"":"none";if(b.textContent!==(n>0?t:""))b.textContent=n>0?t:"";if(b.style.display!==d)b.style.display=d}
    var ti=n>0?n+" "+(n===1?"nowy wpis":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"nowe wpisy":"nowych wpisów")+" w Tawernie od Twojej ostatniej wizyty":"";if(ti){if(a.title!==ti)a.title=ti}else if(a.hasAttribute("title"))a.removeAttribute("title")});
    if(window.liczUstaw)window.liczUstaw("tw",n)}
  var od=+get("tw.byl")||teraz-7*864e5,c=get("tw.nw");
  if(!tok())maluj(0);   // (6.12) kółko z liczbą tylko dla zalogowanych
  else if(c&&c.od===od)maluj(+c.n||0);
  if(!c||c.od!==od||teraz-(+c.t||0)>18e4){
    // zalogowany – liczy serwer (od późniejszej wizyty: na koncie albo w tej przeglądarce); błąd = nic nie zmieniamy
    var zr=rpc("tawerna_nowe",{p_od:get("tw.byl")?new Date(od).toISOString():null});
    if(zr){zr.then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(x){if(!x||x.n==null)return;var o=Math.max(Date.parse(x.od)||0,+get("tw.byl")||0)||od;
      if(get("tw.byl")||Date.parse(x.od)>teraz-7*864e5+6e4){var by=+get("tw.byl")||0;set("tw.byl",o);if(o!==by)try{dispatchEvent(new Event("gp-twbyl"))}catch(e){}}/* (17.12) strona główna przelicza „nowe” w Ostatnich rozmowach */set("tw.nw",{n:+x.n||0,t:Date.now(),od:+get("tw.byl")||od});maluj(+x.n||0)}).catch(function(){});}
    else if(false){   // (6.12) goście – bez liczby (było: zapytanie HEAD o nowe wpisy)
    var ja=get("ja.c"),q="?select=id&created_at=gt."+encodeURIComponent(new Date(od).toISOString())+(ja&&/^[0-9a-f-]{36}$/.test(ja.id||"")?"&user_id=neq."+ja.id:"");
    fetch(U+q,{method:"HEAD",headers:{apikey:K,Authorization:"Bearer "+K,Prefer:"count=exact"}}).then(function(r){
      var m=r.ok&&/\/(\d+)$/.exec(r.headers.get("content-range")||"");if(!m)return;var n=+m[1];set("tw.nw",{n:n,t:Date.now(),od:od});maluj(n)}).catch(function(){})}}
  // (5.12) Pulpit: klik w przycisk Tawerna, gdy było przy nim kółko z liczbą nowych wpisów (tw_kol)
  document.addEventListener("click",function(ev){var a=ev.target.closest&&ev.target.closest(".btns a.btn.twnav");var kb=a&&a.querySelector(".twnw");if(!kb||kb.style.display==="none")return; // (6.12) kółko jest zawsze w przycisku – liczy się tylko widoczne
    try{if(navigator.webdriver||ls.getItem("gp.ja")==="1")return;if(window.gpZd&&gpZd("tw_kol"))return;fetch("https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/zdarzenie",{method:"POST",keepalive:true,headers:{apikey:K,Authorization:"Bearer "+K,"Content-Type":"application/json"},body:JSON.stringify({p_nazwa:"tw_kol"})}).catch(function(){})}catch(x){}},true);
  // błysk – (6.12) co 4 sekundy (tylko gdy karta jest widoczna)
  function blysk(){if(document.hidden)return;linki().forEach(function(a){a.classList.add("twnav","twbl");setTimeout(function(){a.classList.remove("twbl")},1300)})}
  setTimeout(function(){blysk();setInterval(blysk,4000)},1200)
}catch(e){}})();
