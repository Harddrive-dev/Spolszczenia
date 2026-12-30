// GryPoPolsku.pl – „🔥 Popularne teraz” (13.12.2026): gry najczęściej pobierane i oglądane w ostatnich 24 h / 7 dniach.
// Dane: https://statystyki.grypopolsku.pl/popularne.json (nasz serwer VPS, Umami; odświeżane co 15 min) – { t, d1:[…], d7:[…] },
// pozycja: { gra: adres strony /gra/<gra>/, n: nazwa, img: okładka, pl: platforma, pob: kliknięcia „Pobierz”, wej: osoby na stronie gry, wynik }.
// Wczytywany zwykłym <script> zaraz za swoim miejscem (jak twtk.js), więc rysuje od razu z pamięci przeglądarki („pop.c”), a plik z serwera
// sprawdza w tle i przerysowuje tylko przy zmianie. Gdy serwer nie odpowiada, a w pamięci nic nie ma (albo dane są starsze niż 2 dni) – sekcja się chowa.
// Miejsca: data-pop="a" – strona główna, pasek 10 okładek pod wyszukiwarką (przełącznik Dziś / 7 dni, pamięć „pop.o”);
//          data-pop="c" – strona gry, ramka 6 gier nad „Podobne gry” (data-bez = ta gra, nie pokazujemy jej samej).
(function(){
  var URL="https://statystyki.grypopolsku.pl/popularne.json",KL="pop.c",KO="pop.o",STARE=2*864e5;
  if(!document.getElementById("pop-css")){var st=document.createElement("style");st.id="pop-css";st.textContent=
    '.popa{margin:18px 0 8px}.popa .poph{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 10px}.popa .poph h2{margin:0;font-size:20px}.popa .poph small{color:var(--muted);font-size:12.5px}'+
    '.popt{margin-left:auto;display:flex;gap:4px;background:color-mix(in srgb,var(--text) 4%,transparent);border:1px solid var(--line);border-radius:999px;padding:3px}.popt button{font:inherit;font-size:12.5px;font-weight:600;padding:4px 12px;border:0;border-radius:999px;background:none;color:var(--muted);cursor:pointer;transition:background .15s,color .15s}.popt button:hover{color:var(--text);background:color-mix(in srgb,var(--accent) 16%,transparent)}.popt button.on{background:var(--accent);color:#1a0d0d}'+
    '.popr{display:flex;gap:10px;overflow-x:auto;padding:4px 2px 12px;scrollbar-width:thin}.popc{flex:1 0 96px;min-width:96px;max-width:150px;text-decoration:none;color:inherit;transition:transform .15s}.popc:hover{transform:translateY(-3px)}'+
    '.popc .pci{position:relative;display:block;aspect-ratio:3/4;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:color-mix(in srgb,var(--text) 6%,transparent);transition:border-color .15s,box-shadow .15s}.popc:hover .pci{border-color:var(--accent);box-shadow:0 6px 16px rgba(0,0,0,.4)}.popc .pci img{width:100%;height:100%;object-fit:cover;display:block}'+
    '.popc .pcn{position:absolute;left:7px;bottom:5px;font:900 44px/.8 system-ui,sans-serif;color:#fff;-webkit-text-stroke:3px var(--accent);paint-order:stroke fill;text-shadow:0 4px 10px rgba(0,0,0,.6)}.popc .pci::after{content:"";position:absolute;top:0;right:0;width:74px;height:46px;background:radial-gradient(ellipse at top right,rgba(0,0,0,.6),transparent 70%);pointer-events:none}.popc .pcf{position:absolute;z-index:2;top:4px;right:6px;display:flex;flex-direction:column;align-items:flex-end;line-height:1;color:#fff;text-shadow:0 1px 3px #000,0 0 10px #000}.popc .pcf em{font-style:normal;font-weight:900;font-size:15px}.popc .pcf i{font-style:normal;font-weight:700;font-size:9px;margin-top:1px}'+
    '.popc b{margin-top:8px;font-size:13.5px;line-height:1.25;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.popc small{display:block;color:var(--muted);font-size:12px}.popc .pcd{display:none;font-style:normal}.popc.sz .pci{animation:popsz 1.2s ease-in-out infinite alternate}.popc.sz b{height:2.5em;display:block}@keyframes popsz{to{opacity:.55}}'+
    '.popl{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.popl a{display:flex;gap:10px;align-items:center;min-width:0;text-decoration:none;color:inherit;border:1px solid var(--line);border-radius:10px;padding:8px;transition:transform .15s,border-color .15s,box-shadow .15s}.popl a:hover{transform:translateY(-2px);border-color:var(--accent);box-shadow:0 4px 12px rgba(0,0,0,.3)}'+
    '.popl img{width:46px;height:62px;object-fit:cover;border-radius:6px;flex:0 0 46px}.popl i{font-style:normal;font-weight:900;color:var(--accent);font-size:18px;min-width:16px}.popl span{min-width:0}.popl b{font-size:15px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.popl small{display:block;color:var(--muted);font-size:12.5px;margin-top:3px}.popc2 h2 small{margin-left:auto;font-weight:400;color:var(--muted);font-size:13px}.popc2 h2{display:flex;align-items:center;gap:8px}'+
    '@media(max-width:820px){.popl{grid-template-columns:1fr 1fr}}@media(max-width:560px){.popl{grid-template-columns:1fr}.popc{flex:0 0 112px;max-width:none}.popc .pcn{font-size:40px}.popc .pcf em{font-size:14px}.popc .pcf i{font-size:8.5px}}';
    document.head.appendChild(st)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function pam(){try{var c=JSON.parse(localStorage.getItem(KL)||"null");return c&&c.d&&Date.now()-(c.t||0)<STARE?c:null}catch(e){return null}}
  function osob(n){return n===1?"osoba":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"osoby":"osób"}   // (24.12) 2 osoby, 5 osób
  function pobr(n){return n===1?"pobranie":n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?"pobrania":"pobrań"}
  function ok(x){return x&&/^[a-z0-9-]+$/.test(x.gra||"")&&x.n&&/^https:\/\//.test(x.img||"")}
  function lista(d,o,bez){return ((d&&d[o])||[]).filter(function(x){return ok(x)&&x.gra!==bez})}
  // „Dziś” – gdy w 24 h jest za mało gier (pierwsze dni, noc), bierzemy 7 dni
  function okres(d,ile,bez){var o="d1";try{o=localStorage.getItem(KO)==="d7"?"d7":"d1"}catch(e){}if(o==="d1"&&lista(d,"d1",bez).length<Math.min(ile,5))o="d7";return o}
  function htmlA(d){var o=okres(d,10),L=lista(d,o).slice(0,10),dwa=lista(d,"d1").length>=5&&lista(d,"d7").length>=5;if(L.length<3)return "";
    return '<div class="poph"><h2>🔥 Popularne teraz</h2><small>najczęściej pobierane i oglądane'+(dwa?'':o==="d7"?' w 7 dni':' w ostatnich 24 godzinach')+'</small>'+
      (dwa?'<span class="popt" role="group" aria-label="Okres"><button type="button" data-popo="d1"'+(o==="d1"?' class="on" aria-pressed="true"':'')+' title="ostatnie 24 godziny">24 godz.</button><button type="button" data-popo="d7"'+(o==="d7"?' class="on" aria-pressed="true"':'')+'>7 dni</button></span>':'')+
      '</div><div class="popr">'+L.map(function(x,i){var f=x.pob>0?"<em>🔥 "+x.pob+"</em><i>"+pobr(x.pob)+"</i>":"<em>👁 "+(x.wej||0)+"</em><i>"+osob(x.wej||0)+"</i>";
        return '<a class="popc" href="/gra/'+x.gra+'/" title="'+esc(x.n)+'"><span class="pci"><img loading="lazy" alt="" src="'+esc(x.img)+'"><span class="pcf" title="'+(x.pob>0?esc(x.pob+" "+pobr(x.pob)):esc((x.wej||0)+" "+osob(x.wej||0)+" na stronie gry"))+'">'+f+'</span><span class="pcn">'+(i+1)+'</span></span><b>'+esc(x.n)+'</b><small><span>'+esc(x.pl||"PC")+'</span><em class="pcd">'+(x.pob>0?x.pob+" "+pobr(x.pob):(x.wej||0)+" "+osob(x.wej||0)+" na stronie")+'</em></small></a>'}).join("")+'</div>'}
  function htmlC(d,bez){var o=lista(d,"d1",bez).length>=6?"d1":"d7",L=lista(d,o,bez).slice(0,6);if(L.length<3)return "";
    return '<h2 class="ch">🔥 Popularne teraz na GryPoPolsku <small>'+(o==="d1"?"ostatnie 24 h":"ostatnie 7 dni")+'</small></h2><div class="popl">'+L.map(function(x,i){
      return '<a href="/gra/'+x.gra+'/"><i>'+(i+1)+'</i><img loading="lazy" alt="" src="'+esc(x.img)+'"><span><b>'+esc(x.n)+'</b><small>'+(x.pob>0?"⬇ "+x.pob+" "+pobr(x.pob)+(o==="d1"?" w 24 h":" w 7 dni"):"👁 "+(x.wej||0)+" "+osob(x.wej||0)+" na stronie")+'</small></span></a>'}).join("")+'</div>'}
  // szkielet na pierwszą wizytę (bez pamięci) – miejsce zajęte od początku, żeby strona nie skakała, gdy dojdą dane
  function szkielet(){var h='<div class="poph"><h2>🔥 Popularne teraz</h2><small>najczęściej pobierane i oglądane</small><span class="popt" style="visibility:hidden"><button type="button" tabindex="-1">Dziś</button><button type="button" tabindex="-1">7 dni</button></span></div><div class="popr" aria-hidden="true">';for(var i=0;i<10;i++)h+='<span class="popc sz"><span class="pci"></span><b></b><small>&nbsp;</small></span>';return h+'</div>'}
  // (17.12, prośba właściciela) zmiana listy z animacją: okładki płynnie przesuwają się na nowe miejsca, nowe gry wjeżdżają,
  // zmieniony numer / liczba pobrań „podskakuje”. Tylko pasek na stronie głównej (data-pop="a"); pierwsze rysowanie z pamięci – bez animacji.
  var RUCH=!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)&&!!Element.prototype.animate;
  function przed(el){var m={},r=el.querySelector(".popr");if(r)[].forEach.call(r.querySelectorAll("a.popc"),function(a){var k=a.getAttribute("href"),n=a.querySelector(".pcn"),f=a.querySelector(".pcf em");m[k]={r:a.getBoundingClientRect(),n:n&&n.textContent,f:f&&f.textContent}});return {m:m,sl:r?r.scrollLeft:0,sz:!!(r&&r.querySelector(".sz"))}}
  function animuj(el,S){var r=el.querySelector(".popr");if(!r)return;if(S.sl)r.scrollLeft=S.sl;var w=r.getBoundingClientRect(),i=0;
    [].forEach.call(r.querySelectorAll("a.popc"),function(a){var k=a.getAttribute("href"),o=S.m[k],n=a.getBoundingClientRect();
      if(n.right<w.left-20||n.left>w.right+20)return; // poza widokiem (telefon) – bez animacji
      if(o){var dx=o.r.left-n.left,dy=o.r.top-n.top;if(Math.abs(dx)>1||Math.abs(dy)>1)a.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],{duration:520,easing:"cubic-bezier(.2,.8,.2,1)"});
        var nn=a.querySelector(".pcn"),ff=a.querySelector(".pcf em");
        if(nn&&nn.textContent!==o.n)nn.animate([{transform:"scale(1)"},{transform:"scale(1.35)"},{transform:"scale(1)"}],{duration:420,delay:300,easing:"ease-out"});
        if(ff&&ff.textContent!==o.f)ff.animate([{transform:"scale(1)"},{transform:"scale(1.3)"},{transform:"scale(1)"}],{duration:420,delay:300,easing:"ease-out"})}
      else a.animate([{opacity:0,transform:"translateY(14px) scale(.94)"},{opacity:1,transform:"none"}],{duration:420,delay:(S.sz?0:120)+30*i++,easing:"cubic-bezier(.2,.8,.2,1)",fill:"backwards"})})}
  function rysuj(el,d,anim){var h=d?(el.dataset.pop==="c"?htmlC(d,el.dataset.bez||""):htmlA(d)):"";
    if(h===el.__h)return;el.__h=h;
    if(!h){el.style.display="none";el.innerHTML="";return}
    var S=anim&&RUCH&&el.dataset.pop==="a"&&el.style.display!=="none"?przed(el):null;
    el.innerHTML=h;el.style.display="";if(S)animuj(el,S)}
  var E=document.querySelectorAll("[data-pop]"),el=E[E.length-1];if(!el||el.__pop)return;el.__pop=1;
  el.classList.add(el.dataset.pop==="c"?"popc2":"popa");
  var c=pam();
  if(c)rysuj(el,c.d);else if(el.dataset.pop!=="c"){el.innerHTML=szkielet();el.style.display=""}
  el.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-popo]");if(!b)return;try{localStorage.setItem(KO,b.dataset.popo)}catch(x){}var cc=pam();if(cc)rysuj(el,cc.d,1)});
  // serwer w tle; błąd ≠ „pusto” – zostaje to, co w pamięci (chyba że jej nie ma)
  var tm=0,tPop=0,czeka=0;
  function pobierz(){fetch(URL,{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()}).then(function(d){
      if(!d||!Array.isArray(d.d1)||!Array.isArray(d.d7))throw new Error("format");
      var stary=pam(),nowy=JSON.stringify(d);
      try{localStorage.setItem(KL,JSON.stringify({t:Date.now(),d:d}))}catch(e){}
      try{window.dispatchEvent(new Event("gp-pop"))}catch(e){}   // (28.12) strona ocen (#/oceny) bierze stąd listę „Czekają na pierwszą ocenę” (pole cz)
      if(!stary||JSON.stringify(stary.d)!==nowy)rysuj(el,d,1)})
    .catch(function(){if(!pam())rysuj(el,null)}).then(zaplanuj)}
  pobierz();
  // (14.12) odświeżanie razem z serwerem: serwer liczy listę co 15 min (pole t = kiedy policzył),
  // więc następne pobranie = t + 15 min + 45 s; gdy serwer jeszcze nie zdążył (to samo t) – ponów za 1 min.
  // Karta w tle nie pobiera nic; po powrocie do karty – od razu, jeśli czas już minął.
  function zaplanuj(){clearTimeout(tm);var c=pam(),t=c&&c.d&&Date.parse(c.d.t),za=t?t+9e5+45e3-Date.now():6e4;
    if(t&&t===tPop)za=Date.now()-t>18e5?3e5:6e4;tPop=t;tm=setTimeout(function(){if(document.hidden)czeka=1;else pobierz()},Math.min(Math.max(za,3e4),9e5+45e3))}
  document.addEventListener("visibilitychange",function(){if(!document.hidden&&czeka){czeka=0;pobierz()}});
})();
