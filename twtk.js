// GryPoPolsku.pl – pasek „Ostatnio w Tawernie” (5.12.2026): przesuwające się najnowsze wpisy z Tawerny (z ostatnich 7 dni).
// Wczytywany zwykłym <script> zaraz za <div id="twtk"> (strona główna, strony gier, platform, Aktualności…; nie w Tawernie),
// więc pasek – ze stylem i treścią z pamięci przeglądarki (tw.tick) – jest gotowy przed pierwszym rysowaniem; baza w tle najwyżej co 2 min.
(function(){
  if(!document.getElementById("twtk-css")){var st=document.createElement("style");st.id="twtk-css";st.textContent='.twtk{display:flex;align-items:center;gap:10px;height:38px;margin:14px 0;padding:0 6px 0 4px;border:1px solid var(--line);border-radius:999px;background:var(--surface);overflow:hidden;font-size:14px}.main>.twtk{margin-inline:min(0px,calc(50% - min(624px,50vw - 24px)))}.twtk-l{flex:none;padding:5px 12px;border-radius:999px;background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--accent);font-weight:700;text-decoration:none;white-space:nowrap;transition:background .15s}.twtk-l:hover{background:color-mix(in srgb,var(--accent) 28%,transparent)}.twtk-v{flex:1;min-width:0;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(90deg,transparent,#000 24px,#000 calc(100% - 24px),transparent)}.twtk-t{display:flex;width:max-content;will-change:transform}.twtk-t>div{display:flex;align-items:center;white-space:nowrap}.twtk-t a{color:var(--text);text-decoration:none;padding:4px 6px;border-radius:8px;transition:color .15s}.twtk-t a:hover{color:var(--accent)}.twtk-t a b{font-weight:700}.twtk-t a span{color:var(--muted)}.twtk-t i{font-style:normal;color:var(--muted);padding:0 8px}.twtk-t.st{animation:none}.twtk-t.st a{color:var(--muted)}@media (prefers-reduced-motion:reduce){.twtk-v{overflow-x:auto}.twtk-t{animation:none}.twtk-t>div[aria-hidden]{display:none}}.inview .twtk{display:none}.inview .twtk{display:none}';document.head.appendChild(st)}
  if(!document.getElementById("twtk"))return;

  var U="https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/tawerna_wpisy",K="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV",box=document.getElementById("twtk"),tr=document.getElementById("twtkt"),ost="";
  function e(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function slug(t){return String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
  function url(w){var s=slug(w.tytul||"");if(s.length>60){s=s.slice(0,61);s=s.slice(0,s.lastIndexOf("-"))||s.slice(0,60)}return "/tawerna/"+w.id+(s?"-"+s:"")+"/"}
  function ago(ts){var m=(Date.now()-new Date(ts))/6e4;if(!(m>=0))return "";if(m<1)return "przed chwilą";if(m<60)return Math.floor(m)+" min";if(m<1440)return Math.floor(m/60)+" godz.";var d=Math.floor(m/1440);return d===1?"wczoraj":d+" dni"}
  function maluj(L){var sw=Date.now()-7*864e5;L=(L||[]).filter(function(w){return new Date(w.created_at)>sw});
    var k=JSON.stringify(L.map(function(w){return [w.id,w.tytul,w.author]}));if(k===ost&&tr.firstChild)return;ost=k;
    if(!L.length){tr.className="twtk-t st";tr.innerHTML='<a href="/tawerna/">Masz pytanie o spolszczenie albo chcesz pogadać o grach? Zajrzyj do Tawerny →</a>';return}
    var h=L.map(function(w){return '<a href="'+url(w)+'"><b>'+e(w.author||"Gracz")+'</b> '+e(String(w.tytul||"").slice(0,70))+' <span>· '+ago(w.created_at)+'</span></a>'}).join('<i>•</i>');
    tr.className="twtk-t";tr.innerHTML='<div>'+h+'<i>•</i></div><div aria-hidden="true">'+h+'<i>•</i></div>';
    W=0;ruch()}
  // (6.12) przesuwanie skryptem ze stałą prędkością (35 px/s) zamiast animacji CSS: po powrocie z innej karty, zmianie czcionki
  // albo szerokości pasek nie przyspiesza (szerokość mierzona na bieżąco, krok czasu najwyżej 0,1 s); stoi po najechaniu / dotknięciu / Tab
  var X=0,W=0,T0=0,RAF=0,RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  function krok(t){RAF=0;if(!tr.firstChild||tr.classList.contains("st")){tr.style.transform="";return}
    var dt=T0?Math.min(.1,(t-T0)/1000):0;T0=t;
    if(!W||W<50)W=tr.firstChild.offsetWidth;
    if(W>=50&&!box.matches(":hover,:focus-within")&&!box.classList.contains("stop")&&!document.hidden){X+=35*dt;if(X>=W){X-=W;W=tr.firstChild.offsetWidth}tr.style.transform="translateX("+(-X).toFixed(1)+"px)"}
    RAF=requestAnimationFrame(krok)}
  function ruch(){if(RM)return;T0=0;if(!RAF)RAF=requestAnimationFrame(krok)}
  document.addEventListener("visibilitychange",function(){T0=0});addEventListener("resize",function(){W=0});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){W=0});
  var c=null;try{c=JSON.parse(localStorage.getItem("tw.tick"))}catch(x){}
  if(c&&c.l)maluj(c.l);else tr.innerHTML='<a href="/tawerna/">&nbsp;</a>';
  if(!c||Date.now()-(+c.t||0)>12e4){
    fetch(U+"?select=id,tytul,author,created_at&order=created_at.desc&limit=8&created_at=gt."+encodeURIComponent(new Date(Date.now()-7*864e5).toISOString()),{headers:{apikey:K,Authorization:"Bearer "+K}})
      .then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(L){if(!Array.isArray(L))return;try{localStorage.setItem("tw.tick",JSON.stringify({t:Date.now(),l:L}))}catch(x){}maluj(L)}).catch(function(){})}
  // (5.12) liczenie na Pulpicie (funkcja „zdarzenie”): tw_pok – pasek widziany (raz na przeglądarkę na dobę), tw_klik – klik w wpis albo „🍺 Tawerna” na pasku
  function zd(n,keep){try{if(navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(navigator.userAgent)||localStorage.getItem("gp.ja")==="1")return;
    fetch("https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/zdarzenie",{method:"POST",keepalive:!!keep,headers:{apikey:K,Authorization:"Bearer "+K,"Content-Type":"application/json"},body:JSON.stringify({p_nazwa:n})}).catch(function(){})}catch(x){}}
  try{var dz=new Date().toLocaleDateString("sv",{timeZone:"Europe/Warsaw"});if(localStorage.getItem("tw.pok")!==dz){localStorage.setItem("tw.pok",dz);setTimeout(function(){zd("tw_pok")},1500)}}catch(x){}
  box.addEventListener("click",function(ev){if(ev.target.closest&&ev.target.closest("a"))zd("tw_klik",true)});
  // telefon: dotknięcie zatrzymuje / wznawia przesuwanie (klik w wpis i tak go otwiera)
  box.addEventListener("touchstart",function(){box.classList.toggle("stop")},{passive:true});

})();
