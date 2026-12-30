// (29.12.2026) Kalendarz premier (/aktualnosci/#premiery): wspólne kawałki HTML – używa ich automat (scripts/premiery-widok.mjs)
// i ta sama funkcja wklejona do strony (START), żeby okienko dnia i filtry rysowały się dokładnie tak samo. Bez zapytań do bazy.
// Gra: {id,n,d:"RRRR-MM-DD",p,gat (gatunek, może być pusty),y (zwiastun na YouTube albo ""),pl:"dub|nap|brak|?",img,h (ile osób czeka w IGDB),a (adres strony gry albo ""),t (plakietki „Mamy…”),w ({u,m,p} – szeroki obrazek)}.
export function WZ(){
  var MD="stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia".split(" "),MS="sty lut mar kwi maj cze lip sie wrz paź lis gru".split(" ");
  var MN="Styczeń Luty Marzec Kwiecień Maj Czerwiec Lipiec Sierpień Wrzesień Październik Listopad Grudzień".split(" "),DT="niedziela poniedziałek wtorek środa czwartek piątek sobota".split(" "),DK="ndz pon wt śr czw pt sob".split(" ");
  function e(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function dt(d){var p=String(d).split("-");return new Date(Date.UTC(+p[0],p[1]-1,+p[2]))}
  function za(d,dzis){return Math.round((dt(d)-dt(dzis))/864e5)}
  function lm(n,a,b,c){return n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c}
  function kr(d){var x=dt(d);return x.getUTCDate()+" "+MD[x.getUTCMonth()]}
  function sk(d){var x=dt(d);return x.getUTCDate()+" "+MS[x.getUTCMonth()]}
  function dl(d){return DT[dt(d).getUTCDay()]+", "+kr(d)}
  function dk(d){return DK[dt(d).getUTCDay()]}
  function mc(m){var p=m.split("-");return MN[p[1]-1]+" "+p[0]}
  function zaT(n){return n<=0?"dzisiaj":n===1?"jutro":"za "+n+" "+lm(n,"dzień","dni","dni")}
  // f: "h" = duża ramka (liczba), "o" = napis obok niej, "k" = kafelek, "t" = zwykły tekst
  function zaH(n,f){if(f==="t")return zaT(n);var s=n<=0?"Dziś":n===1?"Jutro":"";
    if(f==="h")return s?'<b class="sl">'+s+'</b>':'<b>'+n+'</b>';
    if(f==="o")return s?"premiera gry":lm(n,"dzień","dni","dni")+" do premiery";
    return s?'<b>'+s+'</b>':'<b>'+n+'</b> '+lm(n,"dzień","dni","dni")}
  function jez(pl){var t={dub:"Dubbing PL",nap:"Napisy PL",brak:"Bez polskiego"}[pl];return t&&pl!=="brak"?'<span class="pxj ma"><i class="pxf"></i>'+t+'</span>':'<span class="pxj">'+(t||"Język nieznany")+'</span>'}
  function gt(g){return g.gat?'<span class="pxgt">'+e(g.gat)+'</span>':""}
  function pt(p){return e(String(p||"").split(" · ").join(", "))}
  function img(u,x){return String(u||"").replace("/t_cover_small/","/t_cover_big"+(x||"")+"/").replace(/\.jpg$/,".webp")}
  function okl(g){return g.img?'<img src="'+e(img(g.img))+'" srcset="'+e(img(g.img))+' 1x, '+e(img(g.img,"_2x"))+' 2x" alt="" loading="lazy" decoding="async">'
    :'<svg class="pxb" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="7" width="19" height="10.5" rx="5.2"/><path d="M8 10.2v4M6 12.2h4M15.5 11h.1M17.8 13.5h.1"/></svg>'}
  // ♡ – zapis w Ulubionych → „Czekam na premierę” (ulub.js)
  function serce(g,kl,tx){return '<span class="ulh '+(kl||"")+'" role="button" tabindex="0" aria-pressed="false" aria-label="Dodaj do ulubionych" title="Dodaj do Ulubionych" data-ul="p" data-j="'+e(JSON.stringify({igdb:g.id,n:g.n,d:g.d,p:g.p||"",pl:g.pl||"?",img:g.img||""}))+'">'+
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>'+(tx||"")+'</span>'}
  function link(g,inner,cls){return g.a?'<a class="'+cls+'" href="/gra/'+e(g.a)+'/">'+inner+'</a>':'<span class="'+cls+'">'+inner+'</span>'}
  function po(g){return g.pl==="dub"||g.pl==="nap"}
  // g.w = szeroki obrazek „adres|kadr” – w kratce na komputerze zamiast okładki (na telefonie kratka jest wąska, tam okładka)
  function obr(g){if(!g.w)return okl(g);var w=String(g.w).split("|");return '<picture'+(w[1]?' style="--p:'+e(w[1])+'"':'')+'><source media="(min-width:900px)" srcset="'+e(w[0])+'">'+okl(g).replace(/ srcset="[^"]*"/,"")+'</picture>'}
  // kratka w kalendarzu: L = gry tego dnia od najbardziej wyczekiwanej; inny = dzień z sąsiedniego miesiąca
  function kratka(d,L,on,inny){var nr=dt(d).getUTCDate()+(inny?"<span> "+MS[dt(d).getUTCMonth()]+"</span>":""),k=inny?" in":"";
    if(!L.length)return '<div class="pxd ps'+k+'" data-k="'+d+'"'+(inny?' data-in="1"':'')+'><b class="nr">'+nr+'</b></div>';
    var g=L[0];return '<button type="button" class="pxd'+k+(on?" on":"")+'" data-k="'+d+'"'+(inny?' data-in="1"':'')+' aria-pressed="'+!!on+'" aria-label="'+e(kr(d)+": "+L.length+" "+lm(L.length,"premiera","premiery","premier")+", "+g.n)+'"><span class="ob">'+obr(g)+'<b class="nr">'+nr+'</b>'+(L.length>1?'<i class="wi">+'+(L.length-1)+'</i>':'')+'</span><span class="nz">'+e(g.n)+'</span><span class="pxdi">'+gt(g)+jez(g.pl)+'</span></button>'}
  // przycisk „Zwiastun” (film otwiera news.js); kl: "h" = w dużej ramce, "i" = samo kółko na okładce
  function yt(g,kl){return g.y?'<button type="button" class="pxyt'+(kl?" "+kl:"")+'"'+(kl==="i"?' title="Zwiastun"':"")+' data-yt="'+e(g.y)+'" aria-label="'+e("Zwiastun: "+g.n)+'"><svg width="11" height="12" viewBox="0 0 11 12" fill="currentColor" aria-hidden="true"><path d="M1 .8v10.4L10.4 6z"/></svg>'+(kl==="i"?"":"Zwiastun")+'</button>':""}
  // okładka pod kalendarzem (kolejne miesiące): klik = ten dzień w kalendarzu
  function mini(g){return '<button type="button" class="pxz" data-dz2="'+g.d+'"><span class="ob">'+okl(g)+'</span><span class="da">'+sk(g.d)+'</span><span class="nz">'+e(g.n)+'</span>'+gt(g)+jez(g.pl)+'</button>'}
  // 6 najbardziej wyczekiwanych gier miesiąca, od najbliższej
  function szesc(L){return L.filter(function(g){return g.img}).sort(function(a,b){return b.h-a.h}).slice(0,6).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:b.h-a.h})}
  function opM(L){return L.length+" "+lm(L.length,"premiera","premiery","premier")+", "+L.filter(po).length+" po polsku"}
  function dzien(d,L,dzis){var t=dl(d);return '<div class="pxg"><h3>'+t.charAt(0).toUpperCase()+t.slice(1)+'</h3><p><span data-za="'+d+'" data-zf="t">'+zaT(za(d,dzis))+'</span>, '+L.length+' '+lm(L.length,"premiera","premiery","premier")+'</p></div>'+
    L.map(function(g){return '<div class="pxr">'+link(g,'<span class="ob">'+okl(g)+'</span>',"okl")+'<div>'+link(g,e(g.n),"nz")+gt(g)+'<small>'+pt(g.p)+'</small>'+jez(g.pl)+(g.t||"")+yt(g)+'</div>'+serce(g)+'</div>'}).join("")}
  return {e:e,dt:dt,za:za,lm:lm,kr:kr,sk:sk,dl:dl,dk:dk,mc:mc,zaT:zaT,zaH:zaH,jez:jez,gt:gt,pt:pt,img:img,okl:okl,serce:serce,link:link,po:po,kratka:kratka,dzien:dzien,yt:yt,mini:mini,szesc:szesc,opM:opM}}

// ---- skrypt strony (wklejany za widokiem, działa przed pierwszym narysowaniem; news.js nie jest potrzebny) ----
export function START(W){
  var R=document.querySelector(".prx");if(!R)return;
  var H=document.documentElement,q=function(s,r){return [].slice.call((r||R).querySelectorAll(s))},c=function(s){return R.querySelector(s)};
  var dzis=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  function liczby(r){q("[data-za]",r).forEach(function(x){var h=W.zaH(W.za(x.getAttribute("data-za"),dzis),x.getAttribute("data-zf"));if(x.innerHTML!==h)x.innerHTML=h})}
  // strona mogła zostać zrobiona wczoraj: poprawiamy „za ile dni”, a wczorajsze premiery chowamy
  var stara=dzis!==R.getAttribute("data-dzis");
  if(stara){liczby();q("[data-dz]").forEach(function(x){if(x.getAttribute("data-dz")<dzis)x.hidden=true})}
  // --- Odliczanie / Kalendarz: wybór na <html data-prw>, pamiętany w tej przeglądarce ---
  function wpis(){var v=H.getAttribute("data-prw")==="k"?"k":"o";q("[data-pw]").forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-pw")===v)})}
  function widok(v,zapis){if(v==="k")H.setAttribute("data-prw","k");else H.removeAttribute("data-prw");wpis();
    if(zapis){try{localStorage.setItem("pr.w",v)}catch(e){}history.replaceState(null,"",location.pathname+location.search+(v==="k"?"#premiery-kalendarz":"#premiery"))}}
  window.__prw=widok;wpis();
  // --- Dzień po dniu ---
  var K=q(".pxc").map(function(x){var g=JSON.parse(x.querySelector("[data-ul]").getAttribute("data-j")),a=x.querySelector("a.nz"),t=x.querySelector(".pxt");
    return {el:x,id:g.igdb,n:g.n,d:g.d,p:g.p,pl:g.pl,img:g.img,gat:x.getAttribute("data-gt")||"",y:x.getAttribute("data-y")||"",h:+x.getAttribute("data-h"),w:x.getAttribute("data-w")||"",a:a?a.getAttribute("href").split("/")[2]:"",t:t?t.outerHTML:""}});
  var gk="";   // gatunek – jeden wybór dla „Dzień po dniu” i kalendarza
  function gatOk(g){return !gk||g.gat===gk}
  var jz="",gl=1,ile=24,wiecej=c(".pxw"),pusto=c(".pxn");
  function jezOk(g,j){return !j||(j==="pl"?W.po(g):g.pl==="brak")}
  function polka(){var n=0,pd="";K.forEach(function(g){var ok=g.d>=dzis&&gatOk(g)&&jezOk(g,jz)&&(!gl||g.h>=12);if(ok)n++;
      var w=ok&&n<=ile;if(g.el.hidden===w)g.el.hidden=!w;if(w){g.el.classList.toggle("n",g.d!==pd);pd=g.d}});
    wiecej.hidden=n<=ile;pusto.hidden=n>0;
    q("[data-pj]").forEach(function(b){var j=b.getAttribute("data-pj");b.setAttribute("aria-pressed",j===jz);b.querySelector("span").textContent=" "+K.filter(function(g){return g.d>=dzis&&gatOk(g)&&jezOk(g,j)&&(!gl||g.h>=12)}).length});
    q("[data-pg]").forEach(function(b){var v=+b.getAttribute("data-pg");b.setAttribute("aria-pressed",v===gl);b.querySelector("span").textContent=" "+K.filter(function(g){return g.d>=dzis&&gatOk(g)&&jezOk(g,jz)&&(!v||g.h>=12)}).length})}
  // --- Kalendarz ---
  var MI=q(".pxm"),mi=0,D=R.getAttribute("data-dzien"),kj="",P=c(".pxo");
  MI.forEach(function(m,i){if(!m.hidden)mi=i});
  function gry(d){return K.filter(function(g){return g.d===d&&d>=dzis&&gatOk(g)&&jezOk(g,kj)}).sort(function(a,b){return b.h-a.h})}
  function zazn(){q(".pxd[data-k]").forEach(function(b){var o=b.getAttribute("data-k")===D;if(b.tagName==="BUTTON"&&b.classList.contains("on")!==o){b.classList.toggle("on",o);b.setAttribute("aria-pressed",o)}})}
  function wybierz(d,przewin){D=d;zazn();P.innerHTML=W.dzien(d,gry(d),dzis);if(window.UL&&UL.maluj)UL.maluj();
    if(przewin&&matchMedia("(max-width:1100px)").matches){var y=P.getBoundingClientRect();if(y.top>innerHeight*.72)P.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}}
  function pierwszy(m){var L=K.filter(function(g){return g.d.slice(0,7)===m&&g.d>=dzis&&gatOk(g)&&jezOk(g,kj)});return (L.filter(function(g){return g.h>=12})[0]||L[0]||{}).d}
  function opis(){var m=MI[mi].getAttribute("data-m"),L=K.filter(function(g){return g.d.slice(0,7)===m&&g.d>=dzis&&gatOk(g)});
    c(".pxmn").textContent=W.mc(m);c(".pxml").textContent=W.opM(L);
    c('[data-pm="-1"]').disabled=mi===0;c('[data-pm="1"]').disabled=mi===MI.length-1;
    var n=0;q(".pxs").forEach(function(s){var o=s.getAttribute("data-m")>m&&n<2&&!s.hasAttribute("data-pu");if(o)n++;s.hidden=!o});c(".pxss").hidden=!n}
  function miesiac(i,d){if(i<0||i>=MI.length)return;mi=i;MI.forEach(function(m,j){m.hidden=j!==i});opis();d=d||pierwszy(MI[i].getAttribute("data-m"));if(d)wybierz(d);else pustyM()}
  // żadna gra w tym miesiącu nie pasuje do filtrów: mówimy to wprost i podpowiadamy najbliższy miesiąc, w którym jest
  function pustyM(){var m=MI[mi].getAttribute("data-m"),L=K.filter(function(g){return g.d>=dzis&&gatOk(g)&&jezOk(g,kj)}),n=L.filter(function(g){return g.d.slice(0,7)>m})[0]||L[L.length-1];
    D="";zazn();P.innerHTML='<div class="pxg"><h3>Brak takich premier</h3><p class="pxpu">'+W.mc(m)+": żadna gra nie pasuje do wybranych filtrów.</p></div>"+(n?'<button type="button" class="pxbt" data-dz2="'+n.d+'">Zobacz '+W.kr(n.d)+"</button>":"")}
  function paski(){q(".pxs").forEach(function(s){var m=s.getAttribute("data-m"),L=K.filter(function(g){return g.d.slice(0,7)===m&&g.d>=dzis&&gatOk(g)}),Z=W.szesc(L.filter(function(g){return jezOk(g,kj)}));
      if(Z.length)s.removeAttribute("data-pu");else s.setAttribute("data-pu","");s.querySelector("h3+span").textContent=W.opM(L);s.querySelector("div").innerHTML=Z.map(W.mini).join("")})}
  function filtruj(){kratki();paski();opis();if(!gry(D).length)D=pierwszy(MI[mi].getAttribute("data-m"))||"";if(D)wybierz(D);else pustyM()}
  R.addEventListener("change",function(ev){var s=ev.target;if(!s.hasAttribute("data-pgt"))return;gk=s.value;q("[data-pgt]").forEach(function(x){x.value=gk;x.classList.toggle("on",!!gk)});ile=24;polka();filtruj()});
  function kratki(){q(".pxd[data-k]").forEach(function(b){var d=b.getAttribute("data-k"),t=document.createElement("template");t.innerHTML=W.kratka(d,gry(d),d===D,b.hasAttribute("data-in"));b.replaceWith(t.content)})}
  if(stara){kratki();if(D<dzis){var d0=pierwszy(MI[mi].getAttribute("data-m"));if(d0)wybierz(d0)}opis();polka()}
  R.addEventListener("click",function(ev){var b=ev.target.closest("button,[data-dz2]");if(!b||!R.contains(b))return;var v;
    if(v=b.getAttribute("data-pw"))return widok(v,true);
    if(b.hasAttribute("data-pj")){jz=b.getAttribute("data-pj");ile=24;return polka()}
    if(b.hasAttribute("data-pg")){gl=+b.getAttribute("data-pg");ile=24;return polka()}
    if(b===wiecej||wiecej.contains(b)){ile+=48;return polka()}
    if(b.hasAttribute("data-pm"))return miesiac(mi+ +b.getAttribute("data-pm"));
    if(b.hasAttribute("data-pk")){kj=b.getAttribute("data-pk");q("[data-pk]").forEach(function(x){x.setAttribute("aria-pressed",x===b)});return filtruj()}
    if(v=b.getAttribute("data-dz2")){var j=-1;MI.forEach(function(m,k){if(m.getAttribute("data-m")===v.slice(0,7))j=k});if(j>=0){miesiac(j,v);c(".pxkh").scrollIntoView({block:"start"})}return}
    if(b.classList.contains("pxd"))wybierz(b.getAttribute("data-k"),true)})}
