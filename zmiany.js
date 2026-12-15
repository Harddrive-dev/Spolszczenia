// (15.12) „Zmiany od razu” – prośba właściciela: po edycji gry albo dodaniu nowej strona gry ma od razu pokazywać nowe dane,
// a automat buduje pełną stronę w tle (ok. 3 min: sync.yml + publikacja GitHub Pages).
//  • Strona gry (/gra/<adres>/, body data-key): pobiera zmiany zatwierdzone PO zbudowaniu katalogu (katalog-czas.json → approved_changes_od).
//    Brak zmian dla tej gry = nic się nie dzieje (nic nie miga). Są zmiany = ramka „Ten wpis zmienił się przed chwilą” + w karcie spolszczenia
//    od razu nowa wersja, link „Pobierz” i „Co nowego”; nowy plik = „sprawdzimy go wkrótce” zamiast starego wyniku skanu.
//  • 404 pod /gra/<adres>/ (nowa gra, strony jeszcze nie ma): tymczasowa karta z danymi ze zgłoszenia (okładka, nazwa, platforma, autor, wersja, Pobierz).
//  • W obu przypadkach co 20 s sprawdza, czy automat skończył (nowy katalog-czas.json / strona gry istnieje) i wtedy sam wczytuje pełną stronę.
(function(){
  if(window.__gpZm)return;window.__gpZm=1;
  var SB="https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/approved_changes_od",A="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
  var m404=document.documentElement.getAttribute("data-gp404")==="1";
  var K=m404?((location.pathname.match(/^\/gra\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/)||[])[1]||""):(document.body&&document.body.getAttribute("data-key"))||"";
  if(!K){document.documentElement.classList.remove("gpcz");return}
  function slug(t){return String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function url(u){return /^https?:\/\//i.test(String(u||"").trim())?String(u).trim():""}
  function host(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return ""}}
  function kt(){return fetch("/katalog-czas.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){return j&&j.t?String(j.t):""}).catch(function(){return ""})}
  // zmiany tej gry: nowe zgłoszenie z tym adresem + edycje głównego spolszczenia (bez dodatkowych – d.sp)
  function zmiany(t){return fetch(SB,{method:"POST",headers:{apikey:A,Authorization:"Bearer "+A,"Content-Type":"application/json"},body:JSON.stringify({p_od:t})})
    .then(function(r){return r.ok?r.json():[]}).then(function(rows){var nw=null,ch={},ile=0;(rows||[]).forEach(function(r){var d=r&&r.data||{};
      if(r.kind==="new"){var id=/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(d.id||""))?String(d.id):slug(d.game||r.game||"");if(id===K){nw=Object.assign({},d,{game:d.game||r.game,_t:r.created_at});ile++}}
      else if((r.kind==="modedit"||r.kind==="edit")&&d.key===K&&!d.sp)(d.changes||[]).forEach(function(c){if(c&&c.field){ch[c.field]={from:c.from,to:c.to};ile++}})});
      return {nw:nw,ch:ch,ile:ile}}).catch(function(){return {nw:null,ch:{},ile:0}})}
  function czekaj(t0,czy){var n=0,iv=setInterval(function(){if(++n>45){clearInterval(iv);return}   // najwyżej ok. 15 min
    (czy?fetch(location.pathname,{method:"HEAD",cache:"no-store"}).then(function(r){return r.ok}):kt().then(function(t){return t&&t!==t0})).then(function(ok){if(ok){clearInterval(iv);location.reload()}}).catch(function(){})},20000)}
  var CSS='.gpzm{border:1px solid color-mix(in srgb,var(--accent,#e8905f) 45%,transparent);background:color-mix(in srgb,var(--accent,#e8905f) 10%,transparent);border-radius:14px;padding:12px 16px;margin:0 0 16px;font-size:14px;line-height:1.45;text-align:left}'+
    '.gpzm b{color:var(--accent,#e8905f)}.gpzm .spn{display:inline-block;width:12px;height:12px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;margin-right:8px;vertical-align:-1px;animation:gpzs 1s linear infinite}@keyframes gpzs{to{transform:rotate(360deg)}}'+
    '.gpzn{display:block;color:var(--muted,#c8b3a4);font-size:13px;margin-top:6px}';
  function styl(){if(document.getElementById("gpzmcss"))return;var s=document.createElement("style");s.id="gpzmcss";s.textContent=CSS;document.head.appendChild(s)}
  var NAZWY={ver:"wersja",link:"link do pobrania",zmiany:"„Co nowego”",zmianyV:"",status:"status",author:"autor",opis:"opis",genre:"gatunek",img:"okładka",instr:"instrukcja",prog:"postęp",type:"rodzaj",tworcy:"twórcy",linki:"linki",yt:"film",steam:"Steam",lore:"lektor",gamereader:"lektor",dub:"dubbing",premiera:"data premiery",spolszczenia:"dodatkowe spolszczenia",wazne:"ostrzeżenie"};

  // ---------- strona gry: podmiana w miejscu ----------
  function naStronie(z,t0){if(!z.ile)return;var ch=z.ch,ok={},a=document.querySelector('a[data-pob][data-sp="main"]'),spr=a&&a.closest(".spr");
    if(!spr){var x=document.querySelector('.spr');spr=x}
    if(spr){var sm=spr.querySelector(".sx>small");
      if(ch.ver&&sm){var v=String(ch.ver.to||"").trim(),p=sm.textContent.split(" · ").filter(function(s){return !/^wersja /.test(s)});if(v&&v!=="—")p.push("wersja "+v);sm.textContent=p.join(" · ");ok.ver=1}
      if(ch.link&&a&&url(ch.link.to)&&url(ch.link.to)!==a.getAttribute("href")){var nl=url(ch.link.to),cdn=/^https:\/\/cdn\.grypopolsku\.pl\//.test(nl),ext=(nl.split(/[?#]/)[0].match(/\.([a-z0-9]{2,5})$/i)||[])[1];
        a.setAttribute("href",nl);if(cdn){a.removeAttribute("target");a.setAttribute("download","")}else{a.removeAttribute("download");a.setAttribute("target","_blank");a.setAttribute("rel","noopener")}   // jak dlBtn w scripts/gry.mjs
        var sp=a.querySelector("span");if(sp)sp.textContent=cdn?"⬇ Pobierz":"Pobierz ↗";var hs=a.querySelector("small");if(!hs){hs=document.createElement("small");a.appendChild(hs)}hs.textContent=cdn?(ext?"plik "+ext.toUpperCase():"plik"):host(nl);ok.link=1;
        var tz=spr.querySelector("button.tz"),tc=spr.querySelector(".tzc");if(tz){tz.style.display="none";if(tc)tc.style.display="none";tz.insertAdjacentHTML("afterend",'<small class="gpzn">🛡️ Nowy plik – sprawdzimy go antywirusami wkrótce.</small>')}}
      var zt=ch.zmiany?String(ch.zmiany.to||"").trim():null,zv=String((ch.zmianyV&&ch.zmianyV.to)||(ch.ver&&ch.ver.to)||"").trim();
      if(zt){var dz=spr.querySelector("details.spzm"),h='<summary>Co nowego'+(zv?' w wersji '+esc(zv):'')+'</summary><p>'+esc(zt).replace(/\n/g,"<br>")+'</p>';
        if(dz)dz.innerHTML=h;else{var ref=spr.querySelector(".tzc")||spr.querySelector("button.tz")||sm;if(ref)ref.insertAdjacentHTML("afterend",'<details class="spzm">'+h+'</details>')}ok.zmiany=ok.zmianyV=1}
      else if(ch.ver&&!(ch.zmianyV&&String(ch.zmianyV.to||"").trim()===String(ch.ver.to||"").trim())){var st=spr.querySelector("details.spzm");if(st)st.remove()}}   // nowa wersja bez opisu = stare „Co nowego” znika (jak w gry.mjs: tylko gdy zmianyV === ver)
    // (15.12, zgłoszenie właściciela: zmiana opisu) opis gry („O grze”, akapity jak w gry.mjs: podział na pustej linii) i pola w tabelce obok okładki
    if(ch.opis){var op=String(ch.opis.to||"").trim(),ps=op?op.split(/\n\s*\n/).map(function(x){return '<p>'+esc(x.trim())+'</p>'}).join(""):"",sek=null;
      [].forEach.call(document.querySelectorAll(".panel.opis"),function(d){var h2=d.querySelector("h2");if(!sek&&h2&&h2.textContent.trim()==="O grze")sek=d});
      if(sek){[].forEach.call(sek.querySelectorAll(":scope>p"),function(x){x.remove()});sek.querySelector("h2").insertAdjacentHTML("afterend",ps);ok.opis=1}
      else if(op){var pn=document.querySelector(".panel");if(pn){pn.insertAdjacentHTML("afterend",'<div class="panel opis"><h2 class="ch">O grze</h2>'+ps+'</div>');ok.opis=1}}}
    var DT={ver:"Wersja",genre:"Gatunek",author:"Autor",status:"Status"};
    Object.keys(DT).forEach(function(k){if(!ch[k])return;var v=String(ch[k].to==null?"":ch[k].to).trim();if(!v)return;[].forEach.call(document.querySelectorAll("dl.gl dt"),function(dt){if(dt.textContent.trim()===DT[k]&&dt.nextElementSibling){dt.nextElementSibling.textContent=v;ok[k]=1}})});
    var wsz=Object.keys(ch).every(function(k){return ok[k]}),co=Object.keys(ch).map(function(k){return NAZWY[k]===undefined?k:NAZWY[k]}).filter(function(s,i,w){return s&&w.indexOf(s)===i});
    var cel=document.querySelector(".bcr")||document.querySelector("main h1");if(!cel)return;styl();
    cel.insertAdjacentHTML("afterend",'<div class="gpzm" role="status"><span class="spn" aria-hidden="true"></span>Ten wpis zmienił się przed chwilą'+(co.length?' ('+esc(co.join(", "))+')':'')+'. '+
      (wsz?'<b>Zmiany widać już na tej stronie.</b><span class="gpzn">Pełna strona gry odświeży się sama za kilka minut.</span>':'<b>Pełna strona z tymi zmianami pojawi się sama za kilka minut.</b>'+(Object.keys(ok).length?'<span class="gpzn">Część zmian widać już teraz.</span>':''))+'</div>');
    czekaj(t0,false)}

  // ---------- 404: nowa gra, strona jeszcze się buduje ----------
  function karta(z){var d=z.nw;if(!d)return;var ch=z.ch;Object.keys(ch).forEach(function(k){if(k!=="spolszczenia")d[k]=ch[k].to});
    var img=String(d.img||"");if(img&&!/^https?:/i.test(img))img="/"+img.replace(/^\/+/,"");var ln=url(d.link),of=d.pl==="of",
      info=[d.platform||"PC",d.type||"Napisy",of?"oficjalnie po polsku":d.status||"Gotowe",d.ver&&d.ver!=="—"?"wersja "+d.ver:""].filter(Boolean).join(" · ");
    document.title=d.game+" – spolszczenie | GryPoPolsku.pl";styl();
    var m=document.querySelector("main");if(!m)return;
    m.innerHTML='<style>.gpk{max-width:560px;text-align:left;background:#2a1d1a;border:1px solid #4a3530;border-radius:18px;padding:18px;display:grid;grid-template-columns:120px 1fr;gap:16px;align-items:start}'+
      '.gpk img,.gpk .ph{width:120px;aspect-ratio:2/3;object-fit:cover;border-radius:10px;background:#3a2a26;display:grid;place-items:center;font-size:40px;font-weight:800;color:#e8905f}.gpk h1{font-size:22px;margin:0 0 4px;line-height:1.2}.gpk p{margin:0 0 10px;color:#c8b3a4;font-size:14px}'+
      '.gpk .au{color:#f7ece0}.gpk .op{color:#d9c6b8;font-size:14px;margin:0 0 12px;max-height:7.5em;overflow:hidden}.gpk a.pb{margin:0}@media(max-width:480px){.gpk{grid-template-columns:90px 1fr}.gpk img,.gpk .ph{width:90px}}</style>'+
      '<div class="gpzm" style="max-width:560px;margin:0 auto 16px"><span class="spn" aria-hidden="true"></span><b>Ta gra właśnie trafiła do katalogu.</b> Pełna strona gry tworzy się w tle i pojawi się tu sama za kilka minut.</div>'+
      '<div class="gpk">'+(img?'<img src="'+esc(img)+'" alt="">':'<span class="ph" aria-hidden="true">'+esc(String(d.game||"?").charAt(0).toUpperCase())+'</span>')+
      '<div><h1>'+esc(d.game)+'</h1><p>'+esc(info)+'</p>'+(d.author&&d.author!=="—"?'<p>Autor: <span class="au">'+esc(d.author)+'</span></p>':'')+(d.opis?'<p class="op">'+esc(String(d.opis).slice(0,400))+'</p>':'')+
      (ln?(/^https:\/\/cdn\.grypopolsku\.pl\//.test(ln)?'<a class="pb" href="'+esc(ln)+'" download>⬇ Pobierz</a>':'<a class="pb" href="'+esc(ln)+'" target="_blank" rel="noopener">Pobierz ↗ <small style="font-weight:500;opacity:.8">'+esc(host(ln))+'</small></a>'):'')+'<a class="s" href="/#katalog">Katalog gier</a></div></div>';
    czekaj("",true)}

  function pokaz(){document.documentElement.classList.remove("gpcz")}
  kt().then(function(t){if(!t&&!m404)return;   // bez czasu katalogu nie wiemy, od kiedy szukać – strona zostaje jak jest
    return zmiany(t||new Date(Date.now()-864e5).toISOString()).then(function(z){if(m404){karta(z);pokaz()}else naStronie(z,t)})}).catch(pokaz);
})();
