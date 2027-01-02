/* (24.12) NOWY WYGLĄD – dla wszystkich; ?nowy=0 pokazuje stary (pamięć „wyg2” = "0"), ?nowy=1 wraca do nowego. Kod jest w 2 miejscach: index.html i aktualnosci/theme.js; po zmianie nowy.css podnieść W2V w obu. */
(function(){try{var W2V="10",q=location.search.match(/[?&]nowy=([01])/),h=document.documentElement;if(q){if(q[1]==="0")localStorage.setItem("wyg2","0");else localStorage.removeItem("wyg2")}
  if(localStorage.getItem("wyg2")==="0")return;h.classList.add("wyg2");
  document.write('<link rel="preload" href="/czcionki/onest-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/czcionki/onest-latin-ext.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/nowy.css?v='+W2V+'">')}catch(e){}})();
// Motyw: jasny / ciemny / Halloween / Jesień. Halloween jest domyślny 24.10–2.11 (podgląd: ?halloween=1, wyłączenie: ?halloween=0),
// Jesień (jeż pod jabłonią) jest domyślna 3–30.11 (podgląd: ?jesien=1, wyłączenie: ?jesien=0), Święta (czapka Mikołaja) wyłączone 24.12.2026 na prośbę właściciela (zostaje tylko podgląd: ?swieta=1).
// Przycisk w prawym górnym rogu przełącza motyw.
(function(){var d=new Date(),m=d.getMonth()+1,n=d.getDate(),h=document.documentElement;
  var q=location.search.match(/[?&]halloween=(\d)/),on=q?q[1]==="1":((m===10&&n>=24)||(m===11&&n<=2));
  var qa=location.search.match(/[?&]jesien=(\d)/),au=qa?qa[1]==="1":(m===11&&n>=3&&n<=30);
  var qs=location.search.match(/[?&]swieta=(\d)/),sw=!!qs&&qs[1]==="1";
  window.__hwEvent=on;window.__auEvent=au;window.__swEvent=sw;var cur=null;
  function store(){return localStorage}
  function mark(){var b=document.querySelectorAll(".tb");for(var i=0;i<b.length;i++){var a=b[i].getAttribute("data-t")===(cur||"auto"),c=b[i].getAttribute("data-t")===(cur||(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));b[i].className="tb"+(b[i].getAttribute("data-t")==="halloween"?" tb-hw":"")+(a?" on":"")+(c?" cur":"");b[i].setAttribute("aria-pressed",a?"true":"false")}}
  function apply(x){cur=x;h.classList.remove("hw");h.classList.remove("jes");h.classList.remove("swi");h.removeAttribute("data-theme");
    if(x==="halloween")h.classList.add("hw");else if(x==="autumn")h.classList.add("jes");else if(x==="xmas")h.classList.add("swi");else if(x==="light"||x==="dark")h.setAttribute("data-theme",x);mark()}
  window.__setTheme=function(x){try{store().setItem("theme",x)}catch(e){}apply(x)};
  window.__markTheme=mark;
  var x=null;try{x=store().getItem("theme")}catch(e){}
  if(!on&&x==="halloween")x=null;if(!au&&x==="autumn")x=null;if(!sw&&x==="xmas")x=null;
  if(!x)x=on?"halloween":(au?"autumn":(sw?"xmas":null));
  if(on){h.classList.add("hwev");var l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Creepster&display=swap";document.head.appendChild(l)}
  if(au)h.classList.add("auev");if(sw)h.classList.add("swev");
  apply(x)})();
(function(){document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest(".hbar .themes .tb"),w=document.querySelector(".hbar .themes");if(!w)return;
  if(t&&t.classList.contains("cur")&&!w.classList.contains("open")){w.classList.add("open");return}w.classList.remove("open")})})();
/* (10.12) jeden czy dwa rzędy paska – od pierwszej klatki jak przy ostatniej wizycie przy tej samej szerokości okna (wspólna pamięć „hdr.dwa” ze stroną główną);
   bez tego pasek zaczynał w jednym rzędzie i po chwili przeskakiwał na dwa – cała strona zjeżdżała o ~36 px (Tawerna, Aktualności, strony gier i platform) */
// (15.12) Tawerna jest szersza (1480 px) – pasek ma tam inną szerokość, więc osobna pamięć „hdr.dwa.tw” (inaczej strona główna i Tawerna nadpisywałyby sobie wynik)
var HDK=/^\/tawerna(\/|$)/.test(location.pathname)?"hdr.dwa.tw":"hdr.dwa",HDTW=true;   // (15.12 wieczorem, właściciel: „żeby było to wszędzie”) pasek ZAWSZE w dwóch rzędach na wszystkich stronach   // (15.12) w Tawernie pasek ZAWSZE w dwóch rzędach – tak jak na stronie głównej
(function(){try{var dw=JSON.parse(localStorage.getItem(HDK)||"null");if(!HDTW&&(!dw||dw.w!==innerWidth||!dw.d))return;
  function f(){var h=document.querySelector("header.hbar");if(h){h.classList.add("dwa");return true}return false}
  if(f())return;var mo=new MutationObserver(function(){if(f())mo.disconnect()});mo.observe(document.documentElement,{childList:true,subtree:true});
  document.addEventListener("DOMContentLoaded",function(){mo.disconnect()})}catch(e){}})();
(function(){var kol=0;function fit(){var h=document.querySelector("header.hbar");if(!h)return;var b=h.querySelector(".btns"),l=h.querySelector(".hlogo"),r=h.querySelector(".hright");if(!b)return;
  h.classList.remove("dwa");var bb=b.getBoundingClientRect(),za=b.scrollWidth>b.clientWidth+2||(l&&l.scrollWidth>l.clientWidth+2)||(l&&l.getBoundingClientRect().right>bb.left+2)||(r&&bb.right>r.getBoundingClientRect().left+2);
  if(za||HDTW)h.classList.add("dwa");try{localStorage.setItem(HDK,JSON.stringify({w:innerWidth,d:za?1:0}))}catch(e){}}
  function plan(){if(kol)return;kol=requestAnimationFrame(function(){kol=0;fit()})}
  window.__fitHbar=fit;addEventListener("resize",plan);
  function start(){fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);var r=document.querySelector("header.hbar .hright");if(r&&window.ResizeObserver)new ResizeObserver(plan).observe(r)}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start()})();
