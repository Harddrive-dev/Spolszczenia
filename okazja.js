// GryPoPolsku.pl – ramka „Gra w promocji” na stronie gry (16.12.2026, wątek Okazje).
// Dane: https://statystyki.grypopolsku.pl/okazje.json (VPS, co 30 min, IsThereAnyDeal, tylko oficjalne sklepy) – lista „nasze” = gry z katalogu od −25%.
// Pamięć przeglądarki „ok.c” jest WSPÓLNA ze stroną /okazje/ ({t, nasze, hity}) – kto był na Okazjach, widzi ramkę od pierwszej klatki.
// Wczytywany zwykłym <script> zaraz za swoim miejscem (<div id="okzg" data-gra="…">): rysuje z pamięci, plik z serwera sprawdza w tle
// i przerysowuje tylko przy zmianie. Promocja po terminie (pole „do”) albo dane starsze niż 2 dni = ramka się chowa.
(function(){
  var el=document.getElementById("okzg");if(!el)return;
  var GRA=el.getAttribute("data-gra")||"",URL="https://statystyki.grypopolsku.pl/okazje.json",KL="ok.c",STARE=2*864e5;
  if(!document.getElementById("okzg-css")){var st=document.createElement("style");st.id="okzg-css";st.textContent=
    '.okzg{margin:14px 0 0;border:1px solid color-mix(in srgb,var(--ok) 55%,transparent);background:color-mix(in srgb,var(--ok) 9%,var(--surface));border-radius:14px;padding:12px 14px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px}'+
    '.okzg .ozl{flex:1 1 260px;min-width:0;display:flex;flex-direction:column;gap:5px}'+
    '.okzg .ozh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:11.5px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--ok)}'+
    '.okzg .ozq{font-size:11px;letter-spacing:0;text-transform:none;font-weight:900;border-radius:5px;padding:2px 7px}.okzg .ozq.r{background:#3d8bff;color:#fff}.okzg .ozq.y{background:#b57cff;color:#14120f}.okzg .ozq.m{background:#d9b3ff;color:#14120f}'+
    '.okzg .ozc{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}.okzg .ozp{background:#4c8b2b;color:#fff;font-weight:900;font-size:15px;border-radius:7px;padding:2px 8px}'+
    '.okzg .ozn{font-size:24px;font-weight:900;color:var(--text)}.okzg s{color:var(--muted);font-size:14px}.okzg .ozs{color:var(--muted);font-size:14px}'+
    '.okzg .ozt{font-size:13px;font-weight:700;color:var(--muted)}.okzg .ozt.pilne{color:#e5484d}'+
    '.okzg .ozr{display:flex;flex-direction:column;gap:6px;align-items:stretch;min-width:190px}'+
    '.okzg .ozb{display:block;text-align:center;padding:10px 16px;border-radius:11px;background:#4c8b2b;color:#fff;font-weight:800;text-decoration:none;transition:transform .15s,filter .15s,box-shadow .15s}.okzg .ozb:hover{transform:translateY(-2px);filter:brightness(1.1);box-shadow:0 6px 16px rgba(0,0,0,.25);color:#fff}'+
    '.okzg .oza{text-align:center;font-weight:700;font-size:13.5px;color:var(--accent);text-decoration:none}.okzg .oza:hover{text-decoration:underline}'+
    '.okzg .ozi{flex-basis:100%;font-size:11.5px;color:var(--muted)}.okzg .ozi a{color:inherit}';
    document.head.appendChild(st)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function zl(v){v=+v;return isFinite(v)?(v===0?"0":v.toFixed(2).replace(".",","))+" zł":""}
  function url(u){return /^https:\/\//i.test(u||"")?String(u):""}
  function sklep(n){n=String(n||"");return /epic game/i.test(n)?"Epic Games":/^gog/i.test(n)?"GOG":n}
  function jak(g){if(g.darmo)return "";if(g.hl)return '<span class="ozq r" title="Najniższa cena w historii">Rekord</span>';var c=+g.cena;
    if(g.l1!=null&&c<=+g.l1+0.001)return '<span class="ozq y" title="Najniższa cena od roku">Najtaniej od roku</span>';
    if(g.l3!=null&&c<=+g.l3+0.001)return '<span class="ozq m" title="Najniższa cena od 3 miesięcy">Najtaniej od 3 mies.</span>';return ""}
  function ile(s){if(!s)return "";var h=(new Date(s)-Date.now())/36e5;if(!(h>0))return "";if(h<24)return '<span class="ozt pilne">Promocja kończy się za '+Math.max(1,Math.round(h))+' godz.</span>';
    var d=Math.round(h/24);return '<span class="ozt">Promocja potrwa jeszcze '+(d===1?"1 dzień":d+" dni")+'</span>'}
  function znajdz(D){if(!D||!D.t||Date.now()-new Date(D.t)>STARE)return null;var a=D.nasze||[];
    for(var i=0;i<a.length;i++){var g=a[i];if(g&&g.gra===GRA&&url(g.url)&&!(g.do&&new Date(g.do)<=Date.now()))return g}return null}
  function html(g){if(!g)return "";var f=!!g.darmo,u=url(g.url),sk=esc(sklep(g.sklep)),low=+g.low;
    return '<section class="okzg" aria-label="Gra w promocji"><div class="ozl"><div class="ozh">'+(f?'Gra za darmo':'Gra w promocji')+jak(g)+'</div>'+
      '<div class="ozc">'+(f?'<span class="ozp">ZA DARMO</span>':'<span class="ozp">−'+Math.round(+g.cut||0)+'%</span><span class="ozn">'+esc(zl(g.cena))+'</span>'+(+g.reg>0?'<s>'+esc(zl(g.reg))+'</s>':''))+'<span class="ozs">w sklepie '+sk+'</span></div>'+
      ile(g.do)+(!f&&!g.hl&&isFinite(low)&&g.low!=null&&low<+g.cena?'<span class="ozt">Najtaniej było '+esc(zl(low))+'</span>':'')+'</div>'+
      '<div class="ozr"><a class="ozb" href="'+esc(u)+'" target="_blank" rel="noopener nofollow">'+(f?'Odbierz':'Kup')+' w '+sk+' ↗</a><a class="oza" href="/okazje/?ok='+encodeURIComponent(g.id||"")+'">Wszystkie okazje →</a></div>'+
      '<div class="ozi">Ceny w zł, sprawdzane co 30 minut · źródło: <a href="https://isthereanydeal.com/" target="_blank" rel="noopener">IsThereAnyDeal</a>. Spolszczenie pobierzesz za darmo przyciskiem „Pobierz”.</div></section>'}
  var ost=null;function rys(D){var h=html(znajdz(D));if(h===ost)return;ost=h;el.innerHTML=h;el.hidden=!h}
  var D=null;try{D=JSON.parse(localStorage.getItem(KL)||"null")}catch(e){}
  rys(D);
  // świeży plik w tle (GitHub Pages i VPS same pilnują pamięci podręcznej); zapis do „ok.c” tylko pełnych danych – ten sam format co strona Okazji
  if(!D||!D.t||Date.now()-new Date(D.t)>10*6e4)fetch(URL,{cache:"no-cache"}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||!d.t||!Array.isArray(d.nasze))return;if(!D||D.t!==d.t){D={t:d.t,nasze:d.nasze,hity:d.hity||[]};try{localStorage.setItem(KL,JSON.stringify(D))}catch(e){}}rys(D)}).catch(function(){});
})();
