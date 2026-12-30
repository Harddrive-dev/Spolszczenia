// (30.12) 📻 Radio w Aktualnościach: newsy czytane przez lektora, jeden po drugim (tak jak radio na Discordzie: dżingiel → news, co 3 newsy muzyka).
// Przycisk #rdb jest w HTML listy (news.mjs), pasek na dole rysuje się dopiero po włączeniu. Nic się nie pobiera, dopóki ktoś nie kliknie.
// Po przejściu do innego wpisu w tej samej karcie radio gra dalej od tego samego miejsca (sessionStorage radio.s); głośność: localStorage radio.v.
(function(){
  if(window.__radio)return;window.__radio=1;
  var CDN="https://cdn.grypopolsku.pl/aktualnosci/radio/",ILE=12,MUZ=3,CO=10*60*1000;
  var OKL=/^https:\/\/cdn\.grypopolsku\.pl\/aktualnosci\/audio\/[a-z0-9-]+\.mp3$/,OKI=/^https:\/\/cdn\.grypopolsku\.pl\//;
  var L=[],listaCzas=0,G=null,P=null,Z=null,bar=null,S=null,czeka=false,nrGr=0,glos=1,blok=false;
  // S = stan: k rodzaj (d dżingiel / n news / m muzyka), n news, sl posłuchane adresy, il ile newsów od muzyki, u numer utworu, t sekunda, g czy gra
  function nowy(){return{k:"d",n:null,sl:[],il:0,u:0,t:0,g:false}}
  function zapisz(){try{if(!S)sessionStorage.removeItem("radio.s");else{if(G&&!czeka&&G.currentTime)S.t=G.currentTime;S.kiedy=Date.now();sessionStorage.setItem("radio.s",JSON.stringify(Object.assign({},S,{g:S.g||blok})))}}catch(e){}}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function mm(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+("0"+s%60).slice(-2)}
  function lista(){if(L.length&&Date.now()-listaCzas<CO)return Promise.resolve();
    return fetch("/aktualnosci/spis.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
      var l=(Array.isArray(d)?d:[]).filter(function(x){return x&&x.s&&x.t&&OKL.test(x.l||"")}).slice(0,ILE).map(function(x){return{s:x.s,t:x.t,l:x.l,i:OKI.test(x.i||"")?x.i:"",lc:+x.lc||0}});
      if(l.length){L=l;listaCzas=Date.now()}}).catch(function(){})}
  // pierwszy nieposłuchany od góry – świeży news wchodzi więc sam jako następny; gdy wszystkie posłuchane, od początku
  function nastepny(){var w=L.filter(function(x){return S.sl.indexOf(x.s)<0&&!(S.n&&S.k==="n"&&x.s===S.n.s)});return w[0]||L.filter(function(x){return !S.n||x.s!==S.n.s})[0]||L[0]||null}
  function adres(){return S.k==="n"?S.n.l:S.k==="m"?CDN+"muzyka-"+(S.u%3+1)+".mp3":CDN+"dzingiel.mp3"}

  // ---- odtwarzanie ----
  function przygotuj(){if(G)return;G=new Audio();P=new Audio();P.preload="none";G.preload="auto";P.src=CDN+"podklad.mp3";
    try{glos=parseFloat(localStorage.getItem("radio.v"));if(!(glos>=0&&glos<=1))glos=1}catch(e){glos=1}
    G.volume=P.volume=glos;
    G.addEventListener("ended",function(){dalej(false)});
    G.addEventListener("error",function(){if(!S||!G.src)return;nrGr++;if(nrGr>3){S.g=false;rys();return}setTimeout(function(){if(S&&S.g)dalej(true)},600)});
    G.addEventListener("playing",function(){nrGr=0;czeka=false;rys()});
    G.addEventListener("pause",function(){if(!G.ended)tlo()});
    G.addEventListener("play",tlo);
    G.addEventListener("timeupdate",postep)}
  function tlo(){if(S&&S.k==="n"&&!G.paused){if(P.paused){var p=P.play();if(p)p.catch(function(){})}}else if(!P.paused)P.pause()}
  function graj(od){if(!S)return;var a=adres();if(G.src!==a){G.src=a;try{P.currentTime=0}catch(e){}}
    czeka=!!od;if(od){var ust=function(){G.removeEventListener("loadedmetadata",ust);try{G.currentTime=Math.max(0,od-1)}catch(e){}czeka=false};if(G.readyState>0)ust();else G.addEventListener("loadedmetadata",ust)}
    S.g=true;rys();zapisz();opis();
    var p=G.play();if(p)p.catch(function(e){if(S&&e&&e.name==="NotAllowedError"){S.g=false;blok=true;rys();document.addEventListener("click",odblokuj)}})}
  // po „wstecz” przeglądarka czasem nie pozwala grać bez kliknięcia: gramy dalej po pierwszym kliknięciu gdziekolwiek na stronie
  function odblokuj(e){document.removeEventListener("click",odblokuj);if(blok&&S&&!(e.target.closest&&e.target.closest(".rdp,#rdb,.lkb,.lek")))start()}
  function dalej(przeskocz){if(!S)return;
    if(S.k==="n"&&S.n&&S.sl.indexOf(S.n.s)<0){S.sl.push(S.n.s);S.il++}
    if(L.length&&L.every(function(x){return S.sl.indexOf(x.s)>=0}))S.sl=S.n?[S.n.s]:[];
    if(L.length<2)S.sl=[];
    var byl=S.k;S.t=0;
    if(!przeskocz&&byl==="n"&&S.il>=MUZ){S.il=0;S.k="m";S.u++;graj();lista();return}
    if(!przeskocz&&byl!=="d"){S.k="d";graj();lista().then(rys);var nx=nastepny();if(nx){Z=new Audio();Z.preload="auto";Z.src=nx.l}return}
    var n=nastepny();if(!n){stop();return}
    S.k="n";S.n=n;Z=null;graj()}
  function start(){przygotuj();cicho();blok=false;
    if(S&&(S.n||S.k!=="d")){graj(G.src===adres()?0:S.t);return}
    S=nowy();S.g=true;
    var p=P.play();if(p)p.then(function(){if(S&&S.k!=="n")P.pause()}).catch(function(){}); // telefon: drugi dźwięk też musi ruszyć po kliknięciu
    graj();rys();licz();lista().then(function(){if(!S)return;if(!L.length){stop();return}rys()})}
  function pauza(){if(!S)return;S.g=blok=false;if(G){G.pause();P.pause()}zapisz();rys()}
  function stop(){S=null;blok=false;if(G){G.pause();G.removeAttribute("src");G.load();P.pause()}zapisz();rys();if("mediaSession" in navigator)navigator.mediaSession.metadata=null}
  function przel(){S&&S.g?pauza():start()}
  // inny dźwięk na stronie: radio włączone = lektor milknie, lektor albo film włączony = radio na pauzie
  function cicho(){document.dispatchEvent(new Event("gp-radio"));document.querySelectorAll("audio").forEach(function(a){if(!a.paused)a.pause()});powiedz("gram")}
  document.addEventListener("gp-lektor",pauzaJesli);
  document.addEventListener("play",function(e){if(e.target!==G&&e.target!==P)pauzaJesli()},true);
  document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("[data-yt]"))pauzaJesli()},true);
  function pauzaJesli(){if(S&&S.g)pauza()}
  // druga karta ze stroną: gra tylko jedna
  var K=null,ktos=false;try{K=new BroadcastChannel("gp-radio");K.onmessage=function(e){if(e.data==="gram")pauzaJesli();else if(e.data==="gra ktos?"&&S&&S.g&&G&&!G.paused)K.postMessage("tak");else if(e.data==="tak")ktos=true}}catch(e){}
  function powiedz(t){if(K)try{K.postMessage(t)}catch(e){}}

  // ---- pasek na dole ----
  var IK={p:'<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    n:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5.5v13l9-6.5zM16 5.5h2.6v13H16z"/></svg>',
    x:'<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    v:'<svg viewBox="0 0 24 24" aria-hidden="true" class="ln"><path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>'};
  function zbuduj(){bar=document.createElement("section");bar.className="rdp";bar.setAttribute("aria-label","Radio GryPoPolsku");
    bar.innerHTML='<div class="rdl"><i></i></div><a class="rdc" tabindex="-1" aria-hidden="true"></a><div class="rdt"><span class="rde"><span class="rdq" aria-hidden="true"><i></i><i></i><i></i></span><b></b><time></time></span><a class="rdn"></a></div><div class="rdd"><span>Następnie</span><b></b></div>'+
      '<div class="rdk"><label class="rdv" title="Głośność">'+IK.v+'<input type="range" min="0" max="100" step="1" aria-label="Głośność radia"></label><button type="button" class="rdg" aria-label="Pauza">'+IK.p+'</button><button type="button" class="rds" aria-label="Następny news" title="Następny news">'+IK.n+'</button><button type="button" class="rdx" aria-label="Wyłącz radio" title="Wyłącz radio">'+IK.x+'</button></div>';
    bar.querySelector(".rdg").onclick=przel;bar.querySelector(".rds").onclick=function(){przygotuj();cicho();if(L.length)dalej(true);else lista().then(function(){if(S)dalej(true)})};bar.querySelector(".rdx").onclick=stop;
    var v=bar.querySelector(".rdv input");v.value=Math.round(glos*100);v.oninput=function(){glos=v.value/100;if(G)G.volume=P.volume=glos;v.style.setProperty("--v",v.value+"%");try{localStorage.setItem("radio.v",String(glos))}catch(e){}};v.style.setProperty("--v",v.value+"%");
    var pr=new Audio();pr.volume=.5;if(pr.volume!==.5)bar.classList.add("bezv"); // iPhone: głośność tylko przyciskami telefonu
    document.body.appendChild(bar)}
  function ust(el,t){if(el.textContent!==t)el.textContent=t}
  function rys(){var b=document.getElementById("rdb"),g=!!(S&&S.g);
    if(b){b.classList.toggle("gra",g);b.setAttribute("aria-pressed",g);b.setAttribute("aria-label",g?"Zatrzymaj radio":"Włącz radio");ust(b.querySelector("b"),g?"Radio gra":"Włącz radio")}
    document.documentElement.classList.toggle("rdon",!!S);
    if(!S){if(bar){bar.remove();bar=null}return}
    if(!bar)zbuduj();bar.classList.toggle("gra",g);bar.querySelector(".rdg").setAttribute("aria-label",g?"Pauza":"Graj");
    var n=S.k==="n"?S.n:null,nx=nastepny(),a=bar.querySelector(".rdn"),c=bar.querySelector(".rdc"),pok=n||(S.k==="d"?nx:null);
    ust(bar.querySelector(".rde b"),!g?(blok?"Wznów radio":"Radio – pauza"):S.k==="m"?"Przerwa na muzykę":n?"Teraz leci":"Za chwilę");
    ust(a,pok?pok.t:S.k==="m"?"Zaraz wracamy z newsami":"Radio GryPoPolsku");
    [a,c].forEach(function(x){var u=pok?"/aktualnosci/"+encodeURIComponent(pok.s)+"/":"";if((x.getAttribute("href")||"")!==u){if(u)x.setAttribute("href",u);else x.removeAttribute("href")}});a.title=pok?pok.t:"";
    var im=pok&&pok.i?'url("'+pok.i+'")':"";if(c.dataset.i!==im){c.dataset.i=im;c.style.backgroundImage=im}
    var d=bar.querySelector(".rdd"),po=n||S.k==="m"?nx:null;d.classList.toggle("h",!po);ust(d.querySelector("b"),po?po.t:"");if(S.k!=="n")postep()}
  function postep(){if(!bar||!S)return;var n=S.k==="n",d=(G&&G.duration)||(n&&S.n.lc)||0,t=G&&!czeka?G.currentTime:S.t;
    bar.querySelector(".rdl i").style.width=n&&d?Math.min(100,t/d*100).toFixed(2)+"%":"0";ust(bar.querySelector("time"),n?mm(t)+" / "+mm(d||S.n.lc):"")}
  // tytuł i przyciski na zablokowanym ekranie telefonu / klawiaturze
  function opis(){if(!("mediaSession" in navigator)||!window.MediaMetadata)return;var m=navigator.mediaSession,n=S.k==="n"?S.n:null;
    m.metadata=new MediaMetadata({title:n?n.t:S.k==="m"?"Przerwa na muzykę":"Radio GryPoPolsku",artist:"Radio GryPoPolsku.pl",artwork:n&&n.i?[{src:n.i}]:[{src:"/icon-192.png",sizes:"192x192",type:"image/png"}]});
    try{m.setActionHandler("play",start);m.setActionHandler("pause",pauza);m.setActionHandler("nexttrack",function(){dalej(true)})}catch(e){}}
  // ile osób włącza radio (Umami, raz na dobę; bez robotów i admina)
  function licz(){try{var D=new Date().toLocaleDateString("sv");if(localStorage.getItem("radio.z")===D||navigator.webdriver||localStorage.getItem("gp.ja")==="1")return;if(window.gpZd&&gpZd("radio_klik"))localStorage.setItem("radio.z",D)}catch(e){}}

  // ---- przejście na inną stronę Aktualności ----
  function wznow(){var s=null;try{s=JSON.parse(sessionStorage.getItem("radio.s")||"null")}catch(e){}
    if(!s||!Array.isArray(s.sl)||!/^[dnm]$/.test(s.k)||(s.k==="n"&&!(s.n&&OKL.test(s.n.l||""))))return;
    if(s.n&&!OKI.test(s.n.i||""))s.n.i="";
    var gral=s.g&&Date.now()-(s.kiedy||0)<20000;S=s;S.g=false;przygotuj();rys();lista().then(rys);
    if(!gral)return;S.g=true;rys();ktos=false;powiedz("gra ktos?");
    setTimeout(function(){if(!S||!S.g)return;if(ktos){S=null;zapisz();rys();return}G.src=adres();graj(S.t)},120)}
  addEventListener("pagehide",function(){if(!S)return;zapisz();if(G)G.pause()});
  addEventListener("pageshow",function(e){if(e.persisted){if(G)G.pause();S=null;wznow();if(!S)rys()}});
  document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("#rdb"))przel()});
  wznow();
})();
