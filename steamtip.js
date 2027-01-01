// GryPoPolsku.pl – podpowiedź „Nowość: Twoje gry ze Steam” poza stroną główną (3.12.2026):
// strony gier, platform, Aktualności, Tawerna. Wczytuje ją /licznik.js, tylko gdy nikt jej jeszcze nie zamknął (localStorage steam.tip).
// Strona główna ma własne okienko (index.html, #steamtip) – ten sam klucz steam.tip, więc „Nie teraz” działa wszędzie naraz.
(function(){
  var LS;try{LS=localStorage;if(LS.getItem("steam.tip"))return}catch(e){return}
  if(window.gpH||location.pathname==="/"||location.pathname==="/index.html"||document.getElementById("steamtip"))return;
  var zal=false;try{for(var i=0;i<LS.length;i++)if(/^sb-.*-auth-token$/.test(LS.key(i))){zal=true;break}}catch(e){}
  if(zal){try{if(LS.getItem("steam.c")||LS.getItem("steam.row"))return}catch(e){}}   // konto Steam już połączone
  function zd(n){try{if(navigator.webdriver||/bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(navigator.userAgent)||LS.getItem("gp.ja")==="1")return;var K="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
    if(window.gpZd&&gpZd(n))return;fetch("https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/zdarzenie",{method:"POST",keepalive:true,headers:{apikey:K,Authorization:"Bearer "+K,"Content-Type":"application/json"},body:JSON.stringify({p_nazwa:n})}).catch(function(){})}catch(e){}}
  function widać(el){return !!(el&&el.offsetParent!==null&&el.getBoundingClientRect().width>0)}
  var d=null,kot=null;
  function ustaw(){if(!d||!kot)return;var r=kot.getBoundingClientRect(),w=Math.min(280,window.innerWidth-32);
    d.style.width=w+"px";d.style.top=(r.bottom+window.pageYOffset+8)+"px";d.style.left=Math.max(16,Math.min(r.left+window.pageXOffset,window.innerWidth-w-16))+"px"}
  function zamknij(){try{LS.setItem("steam.tip","1")}catch(e){}if(d){d.remove();d=null}removeEventListener("resize",ustaw)}
  function pokaz(){
    try{if(LS.getItem("steam.tip"))return}catch(e){}
    var st=document.createElement("style");st.textContent=".stipx{position:absolute;z-index:60;background:var(--surface);border:1px solid var(--accent);border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.45;color:var(--text);box-shadow:0 8px 24px rgba(0,0,0,.35);box-sizing:border-box;animation:stipx .25s ease-out}@keyframes stipx{from{opacity:0;transform:translateY(-6px)}}.stipx b{display:block;font-size:14.5px;margin-bottom:3px}.stipx .r{display:flex;gap:8px;margin-top:10px}.stipx .r button{border-radius:999px;font:inherit;font-size:13px;font-weight:700;padding:6px 12px;cursor:pointer;border:2px solid var(--accent);transition:filter .15s,border-color .15s,color .15s}.stipx .r .y{background:var(--accent);color:var(--onacc,#1f1513)}.stipx .r .y:hover{filter:brightness(1.08)}.stipx .r .n{background:transparent;color:var(--muted);border-color:var(--line)}.stipx .r .n:hover{border-color:var(--accent);color:var(--text)}@media (prefers-reduced-motion:reduce){.stipx{animation:none}}";
    document.head.appendChild(st);
    d=document.createElement("div");d.className="stipx";d.setAttribute("role","dialog");d.setAttribute("aria-label","Nowość: Twoje gry ze Steam");
    d.innerHTML='<b>Nowość: Twoje gry ze Steam</b>Połącz konto Steam, a pokażemy, które z Twoich gier mają polską wersję.<div class="r"><button type="button" class="y">'+(zal?"Połącz Steam":"Zaloguj się")+'</button><button type="button" class="n">Nie teraz</button></div>';
    document.body.appendChild(d);ustaw();addEventListener("resize",ustaw);
    // (4.12) pasek u góry bywa jeszcze nieułożony (style doczytują się chwilę) – okienko lądowało wtedy w lewym górnym rogu; ustawiamy je ponownie
    addEventListener("load",ustaw);[300,900,2000,4000].forEach(function(t){setTimeout(ustaw,t)});
    try{if(!LS.getItem("steam.tipn")){LS.setItem("steam.tipn","1");zd("st_pok")}}catch(e){}
    d.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
      if(b.className==="n"){zamknij();return}
      zd("st_klik");zamknij();
      if(zal){location.href="/#/steam";return}
      try{LS.setItem("rej.z",String(Date.now()));LS.setItem("rej.s","st")}catch(e2){}
      var ul=document.getElementById("ulogin");
      if(ul&&ul.onclick&&!ul.getAttribute("onclick"))ul.click();
      else if(window.__gpLoad){window.__gpWantLogin=1;window.__gpLoad()}
      else location.href="/#/steam"})}
  // czekamy, aż pasek u góry będzie gotowy (w Aktualnościach i Tawernie rysuje go news.js)
  var n=0,iv=setInterval(function(){var b=document.querySelector(".sbtn");
    if(widać(b))kot=b;else if(n>=20){var u=document.getElementById("uchip");if(widać(u))kot=u}
    if(kot){clearInterval(iv);pokaz()}else if(++n>40)clearInterval(iv)},150);
})();
