/* GryPoPolsku.pl – ulubione premiery, zwiastuny i newsy (6.12.2026; newsy 9.12).
   Serduszka ♡ przy premierach i zwiastunach (Aktualności) + zakładki „Czekam na premierę” / „Zapisane zwiastuny” w Ulubionych (index.html).
   (9.12) ♡ przy newsach (lista Aktualności i artykuł) → zakładka „Aktualności” w Ulubionych.
   Dane: tabele ulub_premiery (igdb, n, d, p, pl, img), ulub_zwiastuny (yt, t, g, k) i ulub_newsy (slug, t, k, img, d) – każdy widzi tylko swoje.
   Z pamięci najpierw: ul.c {u, p, z, n} (tylko dla zalogowanego w tej przeglądarce), baza w tle; błąd bazy = nic nie zmieniamy.
   Strona główna: globalne me()/sb/openModal(loginHtml()); Aktualności i inne: window.__gp z news.js. */
(function(){
  if(window.UL)return;
  var K="ul.c";
  function G(){var g=window.__gp||null;
    return {sb:(g&&g.sb)||window.sb||null,
      me:function(){try{return g&&g.me?g.me():(typeof window.me==="function"?window.me():null)}catch(e){return null}},
      login:function(){try{if(g&&g.login)return g.login();if(typeof window.openModal==="function"&&typeof window.loginHtml==="function")return window.openModal(window.loginHtml())}catch(e){}location.href="/?zaloguj=1&wroc="+encodeURIComponent(location.pathname+location.hash)},
      toast:function(t,e){try{if(g&&g.toast)return g.toast(t,e);if(typeof window.favToast==="function")return window.favToast(t,e)}catch(x){}}}}
  function tokUid(){try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^sb-.*-auth-token$/.test(k)){var x=JSON.parse(localStorage.getItem(k));return x&&x.user&&x.user.id||null}}}catch(e){}return null}
  var S={u:null,p:{},z:{},n:{},ok:false},sluch=[];
  // typ → [tabela, kolumna klucza, kolumny do wczytania]
  var TB={p:["ulub_premiery","igdb","igdb,n,d,p,pl,img,dodano"],z:["ulub_zwiastuny","yt","yt,t,g,k,dodano"],n:["ulub_newsy","slug","slug,t,k,img,d,dodano"]};
  function klucz(typ,d){return String(d&&d[TB[typ][1]])}
  function zapisz(){try{if(S.u)localStorage.setItem(K,JSON.stringify({u:S.u,p:S.p,z:S.z,n:S.n}))}catch(e){}}
  function pow(){maluj();sluch.forEach(function(f){try{f()}catch(e){}})}
  (function(){var u=tokUid();if(!u)return;try{var c=JSON.parse(localStorage.getItem(K)||"null");if(c&&c.u===u){S.u=u;S.p=c.p||{};S.z=c.z||{};S.n=c.n||{}}}catch(e){}})();
  var ladT=0,ruch=0; // ruch = ile razy kliknięto tu serduszko (1.01.2027)
  function wczytaj(){var g=G(),u=g.me(),t=++ladT,ru=ruch;
    if(!u){if(CZ&&sesja()){CZ=null;g.login()}if(!tokUid()){S={u:null,p:{},z:{},n:{},ok:true};try{localStorage.removeItem(K)}catch(e){}pow()}return}
    if(!g.sb)return;
    // (9.12) trzy tabele równolegle; błąd = nic nie zmieniamy (zostaje pamięć), następne gp-auth ponowi
    var T=["p","z","n"];
    Promise.all(T.map(function(x){return g.sb.from(TB[x][0]).select(TB[x][2]).limit(500)})).then(function(r){
      if(t!==ladT||r.some(function(x){return x.error}))return;if(ru!==ruch){setTimeout(wczytaj,1500);return}var N={u:u.id,p:{},z:{},n:{},ok:true};
      T.forEach(function(x,i){(r[i].data||[]).forEach(function(y){N[x][klucz(x,y)]=y})});
      // (1.01.2027) lista sprawdzana też po powrocie na kartę – rysujemy tylko, gdy coś doszło albo zniknęło (np. serduszko kliknięte na telefonie)
      var byl=S.ok&&S.u===N.u,zm=T.some(function(x){var a=Object.keys(S[x]),b=N[x];return a.length!==Object.keys(b).length||a.some(function(k){return !b[k]})});
      S=N;zapisz();if(!byl||zm)pow();if(byl&&zm)vsUsun();dokoncz()},function(){})}
  function mapa(typ){return S[typ]||S.z}
  function czy(typ,k){return !!mapa(typ)[String(k)]}
  // (9.12) zapamiętany wygląd „Moje ulubione” (view.snap) jest po zmianie nieaktualny – usuwamy, chyba że widok jest na ekranie (zapisze się sam)
  function vsUsun(){try{var c=JSON.parse(localStorage.getItem("view.snap")||"null");if(c&&c["#/ulubione"]&&!(window.gpH&&gpH()==="#/ulubione")){delete c["#/ulubione"];localStorage.setItem("view.snap",JSON.stringify(c))}}catch(e){}}
  // (23.12) sesja jeszcze się sprawdza (jest zapisane logowanie) – serduszko czeka zamiast otwierać okno logowania
  var CZ=null;
  function sesja(){return window.__gp?!!window.__gp.ready:!!window.authReady}
  function dokoncz(){var q=CZ;CZ=null;if(q&&czy(q.t,klucz(q.t,q.d))===q.b)przelacz(q.t,q.d)}
  function przelacz(typ,d){var g=G(),u=g.me();if(!u){if(tokUid()&&!sesja()&&TB[typ]){CZ={t:typ,d:d,b:czy(typ,klucz(typ,d))};return}g.login();return}
    if(!g.sb||!TB[typ])return;if(S.u!==u.id){S={u:u.id,p:{},z:{},n:{},ok:false}}
    var m=mapa(typ),k=klucz(typ,d),bylo=m[k],t=TB[typ][0],kol=TB[typ][1];ruch++;
    if(bylo)delete m[k];else m[k]=Object.assign({dodano:new Date().toISOString()},d);zapisz();pow();vsUsun();
    var q=bylo?g.sb.from(t).delete().eq(kol,typ==="p"?+k:k):g.sb.from(t).upsert(d,{onConflict:"user_id,"+kol,ignoreDuplicates:true});
    q.then(function(r){if(r&&r.error){if(bylo)m[k]=bylo;else delete m[k];zapisz();pow();g.toast("Nie udało się zapisać – spróbuj za chwilę.",true)}
      else if(!bylo)g.toast(typ==="p"?"Zapisano w Ulubionych → Czekam na premierę":typ==="n"?"Zapisano w Ulubionych → Aktualności":"Zapisano w Ulubionych → Zapisane zwiastuny")},
      function(){if(bylo)m[k]=bylo;else delete m[k];zapisz();pow();g.toast("Nie udało się zapisać – spróbuj za chwilę.",true)})}
  // serduszka na stronie: [data-ul="p" data-j='{"igdb":…}'] / [data-ul="z" data-j='{"yt":…}'] / [data-ul="n" data-j='{"slug":…}'] – zmieniamy tylko to, co się zmieniło
  var UL_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';
  function maluj(){document.querySelectorAll("[data-ul]").forEach(function(b){var j;try{j=JSON.parse(b.getAttribute("data-j"))}catch(e){return}
    var ty=b.getAttribute("data-ul");if(!TB[ty])return;var on=czy(ty,klucz(ty,j));
    if(b.classList.contains("on")!==on){b.classList.toggle("on",on);if(!b.querySelector("svg"))b.innerHTML=UL_SVG;b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Usuń z ulubionych":"Dodaj do ulubionych");b.title=on?"W Ulubionych – kliknij, aby usunąć":"Dodaj do Ulubionych"}})}
  function klik(e){var b=e.target.closest&&e.target.closest("[data-ul]");if(!b)return;e.preventDefault();e.stopPropagation();var j;try{j=JSON.parse(b.getAttribute("data-j"))}catch(x){return}
    przelacz(b.getAttribute("data-ul"),j)}
  document.addEventListener("click",klik,true);
  document.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target.hasAttribute&&e.target.hasAttribute("data-ul"))klik(e)},true);
  // odtwarzacz zwiastuna w okienku (Ulubione na stronie głównej)
  function graj(id){if(!/^[A-Za-z0-9_-]{11}$/.test(id||""))return;var o=document.createElement("div");o.className="ulov";
    o.innerHTML='<div class="ulbox"><button type="button" class="ulx" aria-label="Zamknij">✕</button><iframe src="https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Zwiastun"></iframe></div>';
    function zam(){o.remove();document.removeEventListener("keydown",esc)}function esc(k){if(k.key==="Escape")zam()}
    o.onclick=function(k){if(k.target===o||k.target.closest(".ulx"))zam()};document.addEventListener("keydown",esc);document.body.appendChild(o)}
  var st=document.createElement("style");st.textContent=".ulov{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.82);display:grid;place-items:center;padding:16px}.ulbox{position:relative;width:min(1100px,100%);aspect-ratio:16/9}.ulbox iframe{width:100%;height:100%;border:0;border-radius:12px;background:#000}.ulx{position:absolute;top:-44px;right:0;width:36px;height:36px;border-radius:50%;border:0;background:#fff;color:#000;font-size:16px;cursor:pointer}";
  document.head.appendChild(st);
  window.UL={czy:czy,przelacz:przelacz,wczytaj:wczytaj,graj:graj,maluj:maluj,ok:function(){return S.ok},u:function(){return S.u},
    lista:function(typ){var m=mapa(typ);return Object.keys(m).map(function(k){return m[k]})},sluchaj:function(f){sluch.push(f)}};
  document.addEventListener("gp-auth",wczytaj);
  if(window.__gp&&window.__gp.ready)wczytaj(); // (9.12) sesja sprawdzona, zanim ulub.js się wczytał (skrypt „defer”) – inaczej zapisane czekałyby do następnego gp-auth
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",maluj);else maluj();
})();
