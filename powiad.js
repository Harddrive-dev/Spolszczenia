/* GryPoPolsku.pl – (3.12.2026) 🔔 Powiadomienia i ✉️ Wiadomości w pasku u góry: klik rozwija mały podgląd (jak na X / Facebooku).
   Wspólny plik dla strony głównej (index.html) i stron z news.js (Aktualności, Tawerna, strony gier).
   Przyciski rysuje sama strona (funkcja pdIk – ta sama w index.html i news.js), ten plik dokłada tylko rozwijane okienka.
   Bez tego pliku przyciski i tak działają jak zwykłe linki (Tawerna → Powiadomienia / czat).
   Dane: moje_powiadomienia (odpowiedzi), tawerna_moje_serca (❤️ z nickiem), tawerna_moje_wzmianki (@), punkty (▲ podbicia i awanse), moje_rozmowy (wiadomości).
   Otwarcie dzwonka = przeczytane (powiad_przeczytane + tawerna_przeczytane), nowe zostają podświetlone, dopóki okienko jest otwarte.
   Pamięć przeglądarki: „pd.p” i „pd.m” (prywatne – kasowane po wylogowaniu, jak „hdr.h”). */
(function(){
  if(window.GPPD)return;
  var CSS=".hdd{position:absolute;width:380px;max-height:min(560px,calc(100vh - 80px));display:flex;flex-direction:column;background:var(--surface,#1e1b17);color:var(--text,#eee);border:1px solid var(--line,#333);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.45);z-index:60;text-align:left;font-size:13.5px;line-height:1.35;overflow:hidden}"+
    ".hdd h4{margin:0;padding:14px 16px 10px;font-size:16px;display:flex;align-items:center;justify-content:space-between;gap:10px}"+
    ".hdd h4 a{font-weight:600;font-size:12px;color:var(--accent,#f08a24);text-decoration:none}.hdd h4 a:hover{text-decoration:underline}"+
    ".hdl{overflow:auto;overscroll-behavior:contain}"+
    ".hdi{display:flex;gap:10px;padding:10px 16px;align-items:flex-start;color:inherit;text-decoration:none;border-top:1px solid var(--line,#333);transition:background .12s;width:100%;box-sizing:border-box}"+
    ".hdi:hover,.hdi:focus-visible{background:color-mix(in srgb,var(--accent,#f08a24) 9%,transparent);outline:0}"+
    ".hdi.nw{background:color-mix(in srgb,var(--accent,#f08a24) 12%,transparent)}.hdi.nw .hdt::after{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent,#f08a24);margin-left:6px;vertical-align:middle}"+
    ".hda{flex:0 0 36px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:700;font-size:14px;overflow:hidden;background:#7a4a2a}.hda img{width:100%;height:100%;object-fit:cover}"+
    ".hdx{flex:1;min-width:0}.hdq{display:block;opacity:.75;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"+
    ".hdt{display:block;font-size:12px;opacity:.65;margin-top:3px}.hdi.msg.nw .hdq{opacity:1;font-weight:600}"+
    ".hdf{display:block;padding:12px;text-align:center;font-weight:700;color:var(--accent,#f08a24);border-top:1px solid var(--line,#333);text-decoration:none}.hdf:hover{background:color-mix(in srgb,var(--accent,#f08a24) 9%,transparent)}"+
    ".hde{padding:18px 16px;opacity:.75;border-top:1px solid var(--line,#333)}.hdsk{height:52px;margin:8px 16px;border-radius:10px;background:rgba(127,127,127,.12)}"+
    ".hic.on{border-color:var(--accent,#f08a24);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent,#f08a24) 22%,transparent)}"+
    ".hdd{animation:hddin .22s ease-out;transform-origin:top right}@keyframes hddin{from{transform:translateY(-14px);opacity:0}}"+
    "@media (prefers-reduced-motion:reduce){.hdd{animation:none}}"+
    "@media(max-width:600px){.hdd{width:auto;max-height:72vh}}";
  var st=document.createElement("style");st.textContent=CSS;document.head.appendChild(st);

  var OPEN=null,TOK=0;
  // strona główna: globalne me()/sb; Aktualności, Tawerna, strony gier: window.__gp z news.js
  function uid(){try{var G=window.__gp,u=G&&G.me?G.me():(typeof window.me==="function"?window.me():null);return u&&u.id||null}catch(e){return null}}
  function db(){var G=window.__gp;return G&&G.sb||window.sb||null}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function cut(s,n){s=String(s||"").replace(/\s+/g," ").trim();return s.length>n?s.slice(0,n).trim()+"…":s}
  function ile(t){var s=(Date.now()-new Date(t).getTime())/1000;if(s<60)return "teraz";if(s<3600)return Math.floor(s/60)+" min temu";if(s<86400)return Math.floor(s/3600)+" godz. temu";
    if(s<172800)return "wczoraj";if(s<7*86400)return Math.floor(s/86400)+" dni temu";return new Date(t).toLocaleDateString("pl-PL",{day:"numeric",month:"short"})}
  function av(url,nm,txt,bg){var l=txt||String(nm||"?").trim().charAt(0).toUpperCase()||"?";
    return '<span class="hda"'+(bg?' style="background:'+bg+'"':'')+'>'+(url&&/^https:\/\//.test(url)?'<img alt="" referrerpolicy="no-referrer" src="'+esc(url)+'" onerror="this.remove()">':'')+(url?'':esc(l))+'</span>'}
  function pam(k,v){var u=uid();if(!u)return null;try{if(v===undefined){var o=JSON.parse(localStorage.getItem(k)||"null");return o&&o.u===u?o:null}localStorage.setItem(k,JSON.stringify({u:u,h:v}))}catch(e){}return null}
  function lv(p){p=+p||0;var b=[0,30,80,150,250],l=1;while(l<5&&p>=b[l])l++;if(l<5)return l;var od=250,gap=150,x=5;while(p>=od+gap){od+=gap;gap+=50;x++}return x}

  function zamknij(){var p=document.getElementById("hdd");if(p)p.remove();var bb=document.querySelectorAll('.hic.on');for(var i=0;i<bb.length;i++)bb[i].classList.remove("on");OPEN=null}
  // (4.12) pasek u góry bywa rysowany od nowa (np. po otwarciu dzwonka znika licznik) – nowa ikonka nie miała podświetlenia, choć okienko było otwarte
  function zaznacz(){if(!OPEN||!document.getElementById("hdd"))return;var b=document.querySelector('.hic[data-pd="'+OPEN+'"]');if(b&&!b.classList.contains("on"))b.classList.add("on")}
  // (23.12) pasek z pamięci przeglądarki bywał zapisany przy otwartym okienku – ikonka świeciła się cały czas po odświeżeniu; na starcie nic nie jest otwarte
  zamknij();
  try{new MutationObserver(zaznacz).observe(document.documentElement,{subtree:true,childList:true})}catch(e){}
  // (19.12) powrót przyciskiem Wstecz (strona z pamięci przeglądarki): dzwonek / koperta zostawały podświetlone – zamykamy przy wyjściu i przy powrocie
  // To samo dla innych rozwijanych rzeczy na wszystkich stronach: menu konta, Moderacja, motywy, podpowiedzi wyszukiwarki, „Więcej” w Aktualnościach, emoji i podpowiedzi gier w Tawernie
  function zamknijWszystko(){zamknij();try{kmZamknij()}catch(e){}
    try{var q=function(s){return document.querySelectorAll(s)},i,x;
      x=q("#umenu.open,#umgrp.open,#umodt.open,.hbar .themes.open,#akpop.open");for(i=0;i<x.length;i++)x[i].classList.remove("open");
      x=q(":popover-open");for(i=0;i<x.length;i++)try{x[i].hidePopover()}catch(e){}
      x=q(".akmore.otw,[popovertarget].otw");for(i=0;i<x.length;i++){x[i].classList.remove("otw");x[i].setAttribute("aria-expanded","false")}
      var hl=document.getElementById("hql");if(hl&&hl.style.display!=="none"){hl.style.display="none";hl.innerHTML="";var hq=document.getElementById("hq");if(hq)hq.setAttribute("aria-expanded","false")}
      x=q(".twemop");for(i=0;i<x.length;i++)x[i].remove();x=q(".twemo.on");for(i=0;i<x.length;i++){x[i].classList.remove("on");x[i].setAttribute("aria-expanded","false")}
      ["twgl","twogl"].forEach(function(id){var l=document.getElementById(id);if(l)l.hidden=true})}catch(e){}}
  window.addEventListener("pagehide",zamknijWszystko);
  window.addEventListener("pageshow",function(e){if(e.persisted)zamknijWszystko()});
  // okienko wisi w <body> (pasek u góry bywa rysowany od nowa – wtedy okienko zostaje), ustawione pod przyciskami
  function poloz(){var p=document.getElementById("hdd");if(!p)return;var ik=document.querySelectorAll(".hic[data-pd]"),b=ik[ik.length-1];if(!b){zamknij();return}
    var r=b.getBoundingClientRect(),fx=!!document.querySelector("html.wyg2")&&getComputedStyle(b.closest("header")||b).position==="sticky",top=r.bottom+(fx?0:window.scrollY)+8;p.style.position=fx?"fixed":"";p.style.top=top+"px";   // (24.12) nowy wygląd: pasek jest przyklejony, więc okienko też
    // (4.12) szerokość i miejsce liczone z tego, co naprawdę widać – na telefonie okienko wystawało poza lewą krawędź
    var vw=document.documentElement.clientWidth||window.innerWidth;if(window.visualViewport&&window.visualViewport.width)vw=Math.min(vw,Math.round(window.visualViewport.width));
    var w=Math.min(380,vw-16),l=vw<=600?8:Math.max(8,Math.min(r.right-w,vw-w-8));
    p.style.right="auto";p.style.width=w+"px";p.style.left=(l+(fx?0:window.scrollX))+"px"}
  window.addEventListener("resize",poloz);
  function panel(btn,kind,h){var p=document.getElementById("hdd");if(!p){p=document.createElement("div");p.id="hdd";p.className="hdd";p.setAttribute("role","dialog");document.body.appendChild(p)}
    p.setAttribute("aria-label",kind==="pow"?"Powiadomienia":"Wiadomości");p.innerHTML=h;poloz();return p}
  function szkielet(n){var s="";for(var i=0;i<n;i++)s+='<div class="hdsk"></div>';return s}

  // ---------- 🔔 powiadomienia ----------
  function powHtml(items,seen){return '<h4>Powiadomienia</h4><div class="hdl">'+(items===null?szkielet(4):items.length?items.slice(0,8).map(function(o){return o.h.replace('class="hdi','class="hdi'+(seen&&o.t>seen?' nw':''))}).join(""):'<div class="hde">Na razie cisza. Tu zobaczysz odpowiedzi, 👍 i @wzmianki.</div>')+'</div><a class="hdf" href="/tawerna/?widok=powiadomienia">Zobacz wszystkie w Tawernie →</a>'}
  function wpisUrl(w,o){return "/tawerna/"+(+w||0)+"/"+(o?"#odp-"+(+o):"")}
  function zbierz(a){var items=[],odp={};
    // odpowiedzi na moje wpisy i odpowiedzi
    (a.pw||[]).forEach(function(x){if(x.typ!=="odp")return;var m=/^o(\d+)-(\d+)$/.exec(String(x.kom_id||""));if(!m)return;odp[m[1]]=1;var t=new Date(x.created_at).getTime();
      items.push({t:t,h:'<a class="hdi" href="'+wpisUrl(m[2],m[1])+'">'+av(x.avatar||null,x.kto)+'<span class="hdx"><b>'+esc(x.kto||"Gracz")+'</b> odpowiada na „'+esc(cut(x.moj,60))+'”<span class="hdq">„'+esc(cut(x.tresc,120))+'”</span><span class="hdt">💬 Tawerna · '+ile(x.created_at)+'</span></span></a>'})});
    // (5.12) zaproszenia do znajomych i przyjęte zaproszenia
    (a.pw||[]).forEach(function(x){if(x.typ!=="zapr"&&x.typ!=="znaj")return;var t=new Date(x.created_at).getTime(),kid=String(x.kom_id||"").slice(1);
      items.push({t:t,h:'<a class="hdi" href="'+(x.typ==="zapr"?"/#/profil//znajomi":"/#/profil/"+encodeURIComponent(kid))+'">'+av(x.avatar||null,x.kto)+'<span class="hdx"><b>'+esc(x.kto||"Gracz")+'</b> '+(x.typ==="zapr"?"zaprasza Cię do znajomych":"przyjmuje Twoje zaproszenie do znajomych")+'<span class="hdt">👥 Znajomi · '+ile(x.created_at)+'</span></span></a>'})});
    // (6.12) ulubione: „Dziś premiera”, „Mamy spolszczenie”, nowa wersja ulubionej gry (powiad_sys; kom_id = link, moj = gra, avatar = okładka)
    (a.pw||[]).forEach(function(x){if(x.typ!=="premiera"&&x.typ!=="mamy"&&x.typ!=="wersja")return;var t=new Date(x.created_at).getTime(),l=String(x.kom_id||"/");if(!/^\/[^\/]/.test(l)&&l!=="/")l="/";
      var tyt=x.typ==="premiera"?'📅 Dziś premiera: <b>'+esc(x.moj)+'</b>':x.typ==="mamy"?'🎉 <b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"mamy spolszczenie")+'!':'<b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"nowa wersja spolszczenia");
      items.push({t:t,h:'<a class="hdi" href="'+esc(l)+'">'+av(x.avatar||null,x.moj)+'<span class="hdx">'+tyt+(x.typ==="premiera"&&x.tresc?'<span class="hdq">'+esc(x.tresc)+'</span>':'')+'<span class="hdt">'+(/na któr[eą] czekasz/.test(x.tresc||"")?"🙏 Prośby":"♥ Ulubione")+' · '+ile(x.created_at)+'</span></span></a>'})});
    // (11.12) przyjęte zgłoszenie (+10 pkt; powiad_sys typ „zgl”, kom_id = link do gry, moj = gra, avatar = okładka)
    // (14.12) gra z ulubionych w promocji (Super okazje; kom_id = /tawerna/d/okazje/?ok=<id>, moj = gra, tresc = „−90% · 12,99 zł w GOG”, avatar = obrazek)
    (a.pw||[]).forEach(function(x){if(x.typ!=="okazja")return;var t=new Date(x.created_at).getTime(),l=String(x.kom_id||"/");if(!/^\/[^\/]/.test(l)&&l!=="/")l="/";
      items.push({t:t,h:'<a class="hdi" href="'+esc(l)+'">'+av(x.avatar||null,x.moj)+'<span class="hdx">🏷️ <b>'+esc(x.moj)+'</b> jest w promocji: '+esc(x.tresc||"")+'<span class="hdt">♥ Ulubione · '+ile(x.created_at)+'</span></span></a>'})});
    // (30.12) kary: upomnienie, strike, koniec kary, odpowiedź na odwołanie (powiad_sys typ „kara”) – prowadzi do „Stan konta”
    (a.pw||[]).forEach(function(x){if(x.typ!=="kara")return;var t=new Date(x.created_at).getTime();
      items.push({t:t,h:'<a class="hdi" href="/#/stan-konta">'+av(null,"","!","#8f2330")+'<span class="hdx"><b>'+esc(x.moj)+'</b>'+(x.tresc?'<span class="hdq">'+esc(cut(x.tresc,220))+'</span>':'')+'<span class="hdt">Stan konta · '+ile(x.created_at)+'</span></span></a>'})});
    // (15.12) DEV: plik jego grupy dostał czerwony wynik – pobieranie wstrzymane (powiad_sys typ „skan”, kom_id = /#/panel)
    (a.pw||[]).forEach(function(x){if(x.typ!=="skan")return;var t=new Date(x.created_at).getTime(),l=String(x.kom_id||"/");if(!/^\/[^\/]/.test(l)&&l!=="/")l="/";
      items.push({t:t,h:'<a class="hdi" href="'+esc(l)+'">'+av(x.avatar||null,x.moj)+'<span class="hdx">⛔ <b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"pobieranie wstrzymane")+'<span class="hdt">🛡️ Panel twórcy · '+ile(x.created_at)+'</span></span></a>'})});
    (a.pw||[]).forEach(function(x){if(x.typ!=="zgl")return;var t=new Date(x.created_at).getTime(),l=String(x.kom_id||"/");if(!/^\/[^\/]/.test(l)&&l!=="/")l="/";
      items.push({t:t,h:'<a class="hdi" href="'+esc(l)+'">'+av(x.avatar||null,x.moj)+'<span class="hdx">✅ <b>'+esc(x.moj)+'</b> – '+esc(x.tresc||"zgłoszenie przyjęte")+'<span class="hdt">📮 Zgłoszenia · '+ile(x.created_at)+'</span></span></a>'})});
    // ❤️ – kilka serduszek pod tym samym wpisem = jedno powiadomienie
    var g={};(a.serca||[]).forEach(function(x){var k=x.obiekt+x.obiekt_id,t=new Date(x.created_at).getTime(),o=g[k];if(o){o.n++;if(t>o.t){o.t=t;o.x=x}return}g[k]={t:t,n:1,x:x}});
    Object.keys(g).forEach(function(k){var o=g[k],x=o.x,ile2=o.n-1,inni=ile2===1?"inna osoba":(ile2%10>=2&&ile2%10<=4&&(ile2%100<10||ile2%100>=20)?"inne osoby":"innych osób");
      items.push({t:o.t,h:'<a class="hdi" href="'+wpisUrl(x.wpis_id,x.obiekt==="o"?x.obiekt_id:0)+'">'+av(x.avatar_url,x.author)+'<span class="hdx"><b>'+esc(x.author||"Gracz")+'</b>'+(ile2?' i <b>'+ile2+' '+inni+'</b> dają':' daje')+' 👍 '+(x.obiekt==="o"?"Twojej odpowiedzi w":"Twojemu wpisowi")+' <b>„'+esc(cut(x.tytul||"wpis",60))+'”</b><span class="hdt">👍 Tawerna · '+ile(new Date(o.t).toISOString())+'</span></span></a>'})});
    // @wzmianki (bez tych, które są już odpowiedzią do mnie)
    (a.wzm||[]).forEach(function(x){if(x.odp_id&&odp[x.odp_id])return;var t=new Date(x.created_at).getTime();
      items.push({t:t,h:'<a class="hdi" href="'+wpisUrl(x.wpis_id,x.odp_id)+'">'+av(x.avatar_url,x.author)+'<span class="hdx"><b>'+esc(x.author||"Gracz")+'</b> wspomina o Tobie '+(x.odp_id?"w odpowiedzi we wpisie":"we wpisie")+' <b>„'+esc(cut(x.tytul||"wpis",60))+'”</b>'+(x.tresc?'<span class="hdq">„'+esc(cut(x.tresc,120))+'”</span>':'')+'<span class="hdt">@ Tawerna · '+ile(x.created_at)+'</span></span></a>'})});
    // ▲ podbicia i awanse (tabela „punkty”)
    var sum=0,pg={};(a.pkt||[]).forEach(function(x){var przed=lv(sum);sum+=+x.pkt||0;var t=new Date(x.created_at).getTime();
      if(x.typ==="podbicie"){var m=/^podbicie:(w|o):(\d+):/.exec(x.ref||""),k=m?m[1]+m[2]:"x"+t,o=pg[k];if(o){o.n++;o.p+=+x.pkt||0;if(t>o.t){o.t=t;o.x=x}}else pg[k]={t:t,n:1,p:+x.pkt||0,x:x,ob:m?m[1]:"w",id:m?+m[2]:0}}
      var po=lv(sum);if(po>przed)items.push({t:t+1,h:'<a class="hdi" href="/#/profil">'+av(null,"","Lv","#c9a000")+'<span class="hdx"><b>Awans na '+po+' poziom!</b><span class="hdt">'+ile(x.created_at)+'</span></span></a>'})});
    // (19.12) ▲ podbicia: jedno powiadomienie na wpis/odpowiedź, z tytułem i linkiem prosto do niego (kto podbił – nie pokazujemy)
    var inf=a.inf||{};Object.keys(pg).forEach(function(k){var o=pg[k],i=o.id?inf[o.ob+o.id]:null,w=i?i.w:0,tt=i&&i.t?' <b>„'+esc(cut(i.t,60))+'”</b>':'',kto=o.n>1?'<b>'+o.n+' '+(o.n%10>=2&&o.n%10<=4&&(o.n%100<10||o.n%100>=20)?"osoby":"osób")+'</b> podbiły':"Ktoś podbił";
      if(o.n>1&&kto.indexOf("osób")>0)kto=kto.replace("podbiły","podbiło");
      items.push({t:o.t,h:'<a class="hdi" href="'+(w?wpisUrl(w,o.ob==="o"?o.id:0):"/tawerna/?widok=moje")+'">'+av(null,"",'+'+o.p,"#3a8a3a")+'<span class="hdx">▲ '+kto+' '+(o.ob==="o"?(tt?"Twoją odpowiedź we wpisie":"Twoją odpowiedź"):"Twój wpis")+tt+'<span class="hdt">▲ Tawerna · '+ile(new Date(o.t).toISOString())+'</span></span></a>'})});
    items.sort(function(a,b){return b.t-a.t});return items.slice(0,8)}
  // tytuły wpisów do podbić (ostatnie 40 obiektów) – 1–2 małe zapytania
  function podbInfo(c,pkt){var w={},o={};(pkt||[]).slice(-200).forEach(function(x){var m=x.typ==="podbicie"&&/^podbicie:(w|o):(\d+):/.exec(x.ref||"");if(m)(m[1]==="w"?w:o)[m[2]]=1});
    var wi=Object.keys(w).slice(-40).map(Number),oi=Object.keys(o).slice(-40).map(Number),inf={};
    var po=oi.length?c.from("tawerna_odp").select("id,wpis_id").in("id",oi).then(function(r){var m={};(r.data||[]).forEach(function(x){m[x.id]=x.wpis_id});return m},function(){return {}}):Promise.resolve({});
    return po.then(function(om){var ids=wi.slice();Object.keys(om).forEach(function(k){if(ids.indexOf(om[k])<0)ids.push(om[k])});
      return (ids.length?c.from("tawerna_wpisy").select("id,tytul").in("id",ids).then(function(r){return r.data||[]},function(){return []}):Promise.resolve([])).then(function(rows){var t={};rows.forEach(function(x){t[x.id]=x.tytul});
        wi.forEach(function(id){if(t[id]!==undefined)inf["w"+id]={w:id,t:t[id]}});Object.keys(om).forEach(function(k){inf["o"+k]={w:om[k],t:t[om[k]]||""}});return inf})})}
  function otworzPow(btn){var u=uid(),c=db();if(!u||!c)return;var tok=++TOK,mem=pam("pd.p");
    var p=panel(btn,"pow",powHtml(mem?mem.h.items:null,mem?mem.h.seen:0));
    var q=function(pr){return pr.then(function(r){return r.error?[]:(r.data||[])},function(){return []})};
    Promise.all([c.rpc("powiad_przeczytane").then(function(r){return r.error?null:r.data},function(){return null}),
      q(c.rpc("moje_powiadomienia",{p_ile:30})),q(c.rpc("tawerna_moje_serca",{p_ile:30})),q(c.rpc("tawerna_moje_wzmianki",{p_ile:15})),
      q(c.from("punkty").select("pkt,typ,ref,created_at").order("created_at",{ascending:true}).limit(3000))]).then(function(a){return podbInfo(c,a[4]).then(function(inf){a[5]=inf;return a})}).then(function(a){
      if(tok!==TOK||OPEN!=="pow"||uid()!==u)return;
      var seen=a[0]?new Date(a[0]).getTime():0,items=zbierz({pw:a[1],serca:a[2],wzm:a[3],pkt:a[4],inf:a[5]});
      pam("pd.p",{items:items,seen:seen});p.innerHTML=powHtml(items,seen);
      c.rpc("tawerna_przeczytane").then(function(){},function(){});try{localStorage.setItem("tw.pw."+u,String(Date.now()))}catch(e){}
      if(window.GPPD.przeczytane)window.GPPD.przeczytane("pow");
      if(typeof window.__twPrzeczytane==="function")window.__twPrzeczytane();})}

  // ---------- ✉️ wiadomości ----------
  // na stronie Tawerny czat otwiera się od razu w okienku (tawerna.js: window.__twCzat), gdzie indziej – link /tawerna/?czat=…
  function czat(z,nowa){if(typeof window.__twCzat!=="function")return false;zamknij();window.__twCzat(z||null,!!nowa);return true}
  // (6.12) poza Tawerną rozmowa otwiera się w panelu konta (Profil → Wiadomości, od razu wybrana rozmowa); w Tawernie – czat jak dotąd
  function wTaw(){return typeof window.__twCzat==="function"}
  function mUrl(z){var u=uid();return !wTaw()&&u?"/#/profil/"+encodeURIComponent(u)+"/wiadomosci"+(z?"/"+encodeURIComponent(z):""):"/tawerna/?czat="+(z||1)}
  function msgHtml(L){return '<h4>Wiadomości <a href="'+(wTaw()?"/tawerna/?czat=nowa":mUrl(""))+'" data-pdc="nowa">Nowa wiadomość</a></h4><div class="hdl">'+(L===null?szkielet(3):L.length?L.slice(0,5).map(function(r){
      return '<a class="hdi msg'+(r.nowe?' nw':'')+'" href="'+esc(mUrl(r.z_kim))+'" data-pdc="'+esc(r.z_kim)+'">'+av(r.avatar,r.nick)+'<span class="hdx"><b>'+esc(r.nick||"Gracz")+'</b>'+(r.nowe>1?' <small style="opacity:.7">('+r.nowe+' nowe)</small>':'')+'<span class="hdq">'+(r.ostatnia_ode_mnie?"Ty: ":"")+esc(cut(r.ostatnia,90))+'</span><span class="hdt">'+ile(r.kiedy)+'</span></span></a>'}).join(""):'<div class="hde">Nie masz jeszcze rozmów. Napisz do kogoś z Tawerny!</div>')+'</div><a class="hdf" href="'+esc(mUrl(""))+'" data-pdc="1">'+(wTaw()?"Otwórz czat →":"Wszystkie wiadomości →")+'</a>'}
  function otworzMsg(btn){var u=uid(),c=db();if(!u||!c)return;var tok=++TOK,mem=pam("pd.m");
    var p=panel(btn,"msg",msgHtml(mem?mem.h:null));
    c.rpc("moje_rozmowy").then(function(r){if(tok!==TOK||OPEN!=="msg"||uid()!==u||r.error)return;
      var L=(r.data||[]).filter(function(x){return !x.zablokowany}).slice(0,5);pam("pd.m",L);p.innerHTML=msgHtml(L)},function(){})}

  // ---------- kliknięcia ----------
  document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;
    var b=t.closest(".hic[data-pd]");
    if(b){if(!uid()||!db())return;   // strona jeszcze bez bazy – zwykły link
      e.preventDefault();e.stopPropagation();var k=b.getAttribute("data-pd");if(OPEN===k){zamknij();return}zamknij();OPEN=k;b.classList.add("on");
      var m=document.getElementById("umenu");if(m)m.classList.remove("open");
      if(k==="pow")otworzPow(b);else otworzMsg(b);return}
    var c=t.closest("[data-pdc]");
    if(c&&t.closest("#hdd")){var v=c.getAttribute("data-pdc");if(czat(v==="1"||v==="nowa"?null:v,v==="nowa")){e.preventDefault();return}zamknij();return}
    if(OPEN&&!t.closest("#hdd"))zamknij();
    else if(OPEN&&t.closest("#hdd a"))setTimeout(zamknij,0)},true);
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&OPEN){zamknij();var b=document.querySelector('.hic[data-pd]');if(b)b.focus()}});

  // ---------- (5.12) telefon: klik w swój awatar rozwija od góry menu konta ----------
  // Te same pozycje co panel konta na profilu (index.html: sideList() na żywo; na innych stronach – z pamięci „side.h”, bez liczników).
  // Na komputerze klik w awatar dalej prowadzi prosto do profilu.
  var KMQ=window.matchMedia?window.matchMedia("(max-width: 760px)"):{matches:false};
  (function(){var st=document.createElement("style");st.textContent=
    "#kmenu{position:fixed;left:10px;right:10px;z-index:70;background:var(--surface,#1e1b17);color:var(--text,#eee);border:1px solid var(--line,#333);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.5);padding:8px;display:flex;flex-direction:column;gap:2px;transform-origin:top center;animation:kmin .18s ease-out}"+
    "@keyframes kmin{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}"+
    "#kmenu a,#kmenu button{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:12px 14px;border:0;border-radius:10px;background:none;color:inherit;font:inherit;font-size:15px;text-align:left;text-decoration:none;cursor:pointer;position:relative}"+
    "#kmenu a:hover,#kmenu a:focus-visible,#kmenu button:hover,#kmenu button:focus-visible,#kmenu a:active{background:color-mix(in srgb,var(--accent,#f08a24) 12%,transparent);outline:none}"+
    "#kmenu .on{color:var(--accent,#f08a24);font-weight:700}#kmenu .bd{margin-left:auto}#kmenu .ndot{position:static;display:inline-block;width:8px;height:8px;border-radius:50%;background:#ff3b30;margin-left:auto;box-shadow:none}"+
    "#kmenu hr{border:0;border-top:1px solid var(--line,#333);margin:4px 6px}";document.head.appendChild(st)})();
  function kmZamknij(){var m=document.getElementById("kmenu");if(m)m.remove();var b=document.getElementById("ubtn");if(b)b.setAttribute("aria-expanded","false")}
  function kmLista(){var L=[];try{if(typeof window.sideList==="function")L=window.sideList()}catch(e){}
    if(!L||!L.length){try{var c=JSON.parse(localStorage.getItem("side.h")||"null");if(c&&c.l)L=c.l.map(function(x){return [x[0],String(x[1]).replace(/<span class="bd"([^>]*)>[^<]*<\/span>/g,function(_,a){var k=a.match(/data-licz="[^"]*"(?: data-lf="[^"]*")?/);return k?'<span class="bd" '+k[0]+' style="display:none"></span>':""}),x[2]]})}catch(e){}}
    if(!L||!L.length)L=[["uprof","Mój profil","#/profil"],["ufav","♥ Moje ulubione","#/ulubione"],["usteam","Gry ze Steam","#/steam"],["ukonto","Ustawienia konta","#/konto"],["ulogout","Wyloguj się",""]];
    return L}
  function kmOtworz(b){kmZamknij();zamknij();var dom=!!window.sideList,h=(window.gpH?gpH():location.hash)||"";
    var m=document.createElement("nav");m.id="kmenu";m.setAttribute("aria-label","Menu konta");
    m.innerHTML=kmLista().map(function(x){var on=dom&&x[2]&&(h===x[2]||(x[0]==="uprof"&&/^#\/profil\/?$/.test(h)))?" on":"";
      if(x[0]==="ulogout")return '<hr><button type="button" data-km="ulogout">'+x[1]+'</button>';
      return '<a class="'+on.trim()+'" href="'+(dom?window.gpU?gpU(x[2]):x[2]:"/"+x[2])+'" data-km="'+x[0]+'">'+x[1]+'</a>'}).join("");
    document.body.appendChild(m);try{if(window.liczRysuj)window.liczRysuj()}catch(e){} // (6.12) liczby w menu od razu aktualne (wspólne liczby strony, data-licz)
    var r=b.getBoundingClientRect();m.style.top=Math.round(Math.max(8,r.bottom+8))+"px";b.setAttribute("aria-expanded","true")}
  document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;
    var b=t.closest("#ubtn");
    if(b&&KMQ.matches){e.preventDefault();e.stopPropagation();if(document.getElementById("kmenu"))kmZamknij();else kmOtworz(b);return}
    var m=document.getElementById("kmenu");if(!m)return;
    var a=t.closest("#kmenu [data-km]");
    if(a){var id=a.getAttribute("data-km");
      if(id==="ulogout"){e.preventDefault();kmZamknij();var hb=document.getElementById("ulogout");if(hb&&window.sideList)hb.click();else{try{db().auth.signOut({scope:"local"}).then(function(){location.reload()},function(){location.reload()})}catch(x){}}return}
      if(window.sideList){var hb2=document.getElementById(id);if(hb2&&!(e.ctrlKey||e.metaKey||e.shiftKey)){e.preventDefault();kmZamknij();hb2.click();window.scrollTo(0,0);return}}
      setTimeout(kmZamknij,0);return}
    if(!t.closest("#kmenu"))kmZamknij()},true);
  document.addEventListener("keydown",function(e){if(e.key==="Escape")kmZamknij()});
  window.addEventListener("hashchange",kmZamknij);window.addEventListener("resize",function(){if(!KMQ.matches)kmZamknij()});

  // ---------- (30.12) stan konta: wyciszenie i blokada (kary z zakładki Moderacja) ----------
  // Karę pilnuje baza; tu tylko mówimy o niej graczowi. Pamięć „kar.c” {u,t,s} (kasowana po wylogowaniu): ukarany widzi pasek / ekran od razu po odświeżeniu.
  // Bazę pytamy rzadko: bez kary raz na 15 min, z karą raz na 2 min, a od razu – gdy baza odrzuci zapis z powodu kary albo na widoku #/stan-konta.
  var SKV="1",KTR=0,KOST=0;
  function karC(){try{var c=JSON.parse(localStorage.getItem("kar.c")||"null"),u=uid();if(!u){var j=JSON.parse(localStorage.getItem("ja.c")||"null");u=j&&j.id;if(u&&!Object.keys(localStorage).some(function(k){return /^sb-.*-auth-token$/.test(k)}))u=null}return c&&u&&c.u===u?c:null}catch(e){return null}}
  function karTrwa(s){return !!(s&&s.skutek&&(s.stale||new Date(s["do"])>Date.now()))}
  function karRys(){var c=karC(),s=c&&c.s,sk=!!window.onSk,el=sk?document.getElementById("skview"):null;
    if(!window.GPSK){if(!sk&&!karTrwa(s))return;if(!document.getElementById("skjs")){var j=document.createElement("script");j.id="skjs";j.src="/stan-konta.js?v="+SKV;j.onload=karRys;document.head.appendChild(j)}return}
    GPSK.rys(s,el,uid()||c?(c?true:null):(window.authWait&&window.authWait()?null:false))}
  function karSpr(od){var u=uid(),b=db();if(!u||!b||KTR)return;var c=karC();if(!od&&c&&Date.now()-c.t<(karTrwa(c.s)?12e4:9e5))return;KTR=1;
    b.rpc("moj_stan").then(function(r){KTR=0;if(r.error||uid()!==u)return;try{localStorage.setItem("kar.c",JSON.stringify({u:u,t:Date.now(),s:r.data||null}))}catch(e){}karRys()},function(){KTR=0})}
  // komunikat z bazy „Nie możesz teraz pisać…” / „Twoje konto jest zablokowane…” → od razu sprawdź stan (najwyżej raz na 5 s)
  function karBlad(m){if(!/Nie możesz teraz pisać|konto jest zablokowane/i.test(String(m||"")))return false;if(Date.now()-KOST>5000){KOST=Date.now();setTimeout(function(){karSpr(1)},0)}return true}
  window.GPSTAN={blad:karBlad,spr:karSpr,db:db,ekran:function(){karRys();karSpr(1)}};
  if(window.onSk||karC())karRys();
  [1500,5000,15000].forEach(function(t){setTimeout(karSpr,t)});setInterval(function(){if(!document.hidden)karSpr()},6e4);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)karSpr()});
  window.addEventListener("hashchange",function(){setTimeout(karRys,0)});

  // ---------- (1.01.2027) NA ŻYWO: nowe wiadomości i powiadomienia od razu, przez nasz serwer VPS (repo bota: vps/na-zywo) ----------
  // Otwarta, widoczna strona zalogowanej osoby trzyma jedno połączenie. Przychodzi sam sygnał („msg” = wiadomości i reakcje, „pow” = powiadomienia, „kom” = przeczytane komentarze, wizyta w Tawernie i nowy wpis w niej, „cza” = czat Okazji),
  // a strona pobiera dane z bazy tymi samymi funkcjami co zwykle (zdarzenie „gp-nazywo”: index.html, news.js, tawerna.js, licznik.js).
  // Gdy serwer nie odpowiada, nic się nie psuje: GPNZ.pomin() oddaje false i strony pytają bazę co 30 s jak dawniej. Z połączeniem pytają dla pewności co 5 min.
  var NZA=window.__nzAdres||"https://statystyki.grypopolsku.pl/na-zywo",NZ={c:null,u:null,ok:false,b:0,od:Date.now()+2000,zle:0,ile:0,hid:0,k:{},t:{}};
  function nzDaj(k){if(NZ.t[k])return;NZ.t[k]=setTimeout(function(){NZ.t[k]=0;if(uid()&&!document.hidden)try{document.dispatchEvent(new CustomEvent("gp-nazywo",{detail:{k:k}}))}catch(e){}},150)}
  // ponownie: po zwykłym końcu za chwilę, po błędach coraz rzadziej (5 s, 15 s, 45 s… najwyżej 5 min); losowo, żeby po restarcie serwera nie wszyscy naraz
  function nzStop(c,blad){if(NZ.c!==c)return;NZ.c=null;NZ.ok=false;try{c.abort()}catch(e){}NZ.zle=blad?NZ.zle+1:0;NZ.od=Date.now()+(blad?Math.min(3e5,5000*Math.pow(3,NZ.zle-1)):1000)*(1+Math.random()*.5)}
  async function nzStart(){var c=NZ.c=new AbortController(),zyl=false;NZ.u=uid();NZ.b=Date.now();
    try{var s=await db().auth.getSession();s=s&&s.data&&s.data.session;if(!s||!s.access_token)throw 0;if(NZ.c!==c)return;
      var r=await fetch(NZA,{headers:{Authorization:"Bearer "+s.access_token},signal:c.signal,cache:"no-store",credentials:"omit"});if(!r.ok||!r.body)throw 0;
      var rd=r.body.getReader(),dc=new TextDecoder(),buf="",x,i,m;
      while(NZ.c===c&&!(x=await rd.read()).done){NZ.b=Date.now();buf+=dc.decode(x.value,{stream:true});
        while((i=buf.indexOf("\n\n"))>=0){m=/^data: (.*)$/m.exec(buf.slice(0,i));buf=buf.slice(i+2);if(!m)continue;m=JSON.parse(m[1]).k;
          if(m!=="start")nzDaj(m);else{zyl=NZ.ok=true;NZ.zle=0;if(NZ.ile++)nzDaj("start")}}}   // po przerwie w połączeniu sprawdź wszystko raz
      nzStop(c,!zyl)}catch(e){nzStop(c,!zyl)}}
  function nzPilnuj(){var t=Date.now(),u=uid();NZ.hid=document.hidden?NZ.hid||t:0;
    if(NZ.c){if(NZ.u!==u||NZ.hid&&t-NZ.hid>6e4)nzStop(NZ.c,false);else if(t-NZ.b>(NZ.ok?7e4:2e4))nzStop(NZ.c,!NZ.ok)}   // inne konto / karta w tle od minuty / cisza
    else if(u&&!document.hidden&&t>NZ.od&&db()&&db().auth&&window.AbortController&&window.TextDecoder&&navigator.onLine!==false)nzStart()}
  setInterval(nzPilnuj,2000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden){if(!NZ.zle)NZ.od=0;nzPilnuj()}});
  window.addEventListener("online",function(){NZ.od=0;NZ.zle=0});
  window.addEventListener("pagehide",function(){if(NZ.c)nzStop(NZ.c,false)});   // otwarte połączenie nie pozwalałoby wrócić „Wstecz” bez ładowania
  // pomin("nazwa",ms): true = połączenie działa, a o „nazwę” pytaliśmy bazę mniej niż ms temu, więc tym razem nie trzeba
  window.GPNZ={ok:function(){return NZ.ok},pomin:function(n,ms){var t=Date.now();if(NZ.ok&&NZ.k[n]&&t-NZ.k[n]<ms)return true;NZ.k[n]=t;return false}};

  window.GPPD={zamknij:zamknij,przeczytane:null};
  try{document.dispatchEvent(new Event("gppd"))}catch(e){}
  // strona gry: klik w 🔔 / ✉️ był, zanim ten plik się wczytał
  if(window.__gpWantPd){var w=window.__gpWantPd;window.__gpWantPd=0;setTimeout(function(){var b=document.querySelector('.hic[data-pd="'+w+'"]');if(b)b.click()},50)}
})();
