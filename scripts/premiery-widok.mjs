// (6.12.2026) Aktualności: „Premiery i zwiastuny” – HTML z plików aktualnosci/zwiastuny.json (scripts/zwiastuny.mjs)
// i aktualnosci/premiery.json (scripts/premiery.mjs, dane IGDB + języki ze Steama). Wszystko generowane statycznie
// (bez zapytań w przeglądarce = bez migania). Komputer: boczna kolumna; telefon: mała ramka pod filtrami;
// filtry „🎬 Zwiastuny” / „📅 Premiery” pokazują pełne widoki zamiast listy wpisów (news.js, data-v).
// (29.12) „Kalendarz premier” (#premiery): Odliczanie + Kalendarz miesięczny – wzory i skrypt w scripts/premiery-wzor.mjs, styl w scripts/premiery.css,
// ręcznie wybrane szerokie obrazki (cdn premiery/) w dane/premiery-tla.json, reszta sama z IGDB (pole „tlo” z scripts/premiery.mjs).
import fs from "node:fs";
import {WZ,START} from "./premiery-wzor.mjs";
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slug=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const norm=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"");
const MS=["sty","lut","mar","kwi","maj","cze","lip","sie","wrz","paź","lis","gru"],MD=["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"];
const MN=["Styczeń","Luty","Marzec","Kwiecień","Maj","Czerwiec","Lipiec","Sierpień","Wrzesień","Październik","Listopad","Grudzień"];
const TYG=["niedziela","poniedziałek","wtorek","środa","czwartek","piątek","sobota"];
const wPL=iso=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(iso)).split("-");return{y:+p[0],m:+p[1],d:+p[2]}};
const czytaj=f=>{try{return JSON.parse(fs.readFileSync(f,"utf8"))}catch(e){return null}};
const PLB={dub:["dub","🇵🇱 Dubbing PL"],nap:["nap","🇵🇱 Napisy PL"],brak:["brak","✕ Bez polskiego"],"?":["nie","Brak informacji"]};
const plb=k=>{const b=PLB[k]||PLB["?"];return '<span class="pl '+b[0]+'">'+b[1]+'</span>'};

export function premieryHtml(dir,katalogPlik){
  const zw=czytaj(dir+"/zwiastuny.json")||[],pr=czytaj(dir+"/premiery.json");
  const prem=pr&&Array.isArray(pr.gry)?pr.gry:[];
  // gry z katalogu – nazwa → adres strony gry (tylko pewne, dokładne dopasowanie nazwy)
  // (6.12) co u nas jest do tej gry – tak jak plakietki na „Wszystkie gry A–Z” (gry.mjs): spolszczenie / lektor (LoreSpeak, GameReader) / dubbing
  const MAMY=g=>{const t=[];if((g.link&&g.pl!=="of")||(g.spolszczenia||[]).some(x=>x&&x.link))t.push(["sp","Mamy spolszczenie"]);
    if(g.lore)t.push(["ls",'<img src="/img/lorespeak.png" alt="Lektor: LoreSpeak">']);if(g.gamereader)t.push(["gr",'<img src="/img/gamereader.png" alt="Lektor: GameReader 2.0">']);if(/^https?:\/\//i.test(g.dub||"")||/^Dubbing/.test(g.type||""))t.push(["du","🎙 Mamy dubbing"]);return t};
  const kat=new Map();for(const g of (czytaj(katalogPlik)||[])){if(!g||!g.game)continue;const k=norm(g.game),t=MAMY(g);if(!k)continue;const o=kat.get(k);
    if(!o)kat.set(k,{a:g.osobna&&g.id?g.id:slug(g.game),t});else for(const x of t)if(!o.t.some(y=>y[0]===x[0]))o.t.push(x)}
  const nasza=n=>{const o=kat.get(norm(n));return o?o.a:undefined};
  const mamy=(n,cls)=>{const o=kat.get(norm(n));return o?o.t.map(x=>'<span class="pl mamy m-'+x[0]+(cls?' '+cls:'')+'"'+(x[0]==="ls"?' title="Lektor: LoreSpeak"':x[0]==="gr"?' title="Lektor: GameReader 2.0"':'')+'>'+x[1]+'</span>').join(""):""};
  if(!zw.length&&!prem.length)return null;
  const ZW=new Map();for(const z of zw)if(!z.film&&!ZW.has(norm(z.g)))ZW.set(norm(z.g),z.id);   // (30.12) najnowszy zwiastun z naszej listy, potem ten z IGDB (pole y)
  const dzis=wPL(new Date().toISOString()),dzisN=dzis.y*1e4+dzis.m*100+dzis.d;
  const dn=s=>{const p=String(s).split("-");return +p[0]*1e4+ +p[1]*100+ +p[2]};
  const przyszle=prem.filter(g=>g.d&&dn(g.d)>=dzisN).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  const tydz=przyszle.filter(g=>Date.parse(g.d)-Date.parse(dzis.y+"-"+String(dzis.m).padStart(2,"0")+"-"+String(dzis.d).padStart(2,"0"))<7*864e5);
  const najb=(tydz.length>=3?tydz:przyszle).slice(0,6),tyt=tydz.length>=3?"Premiery tego tygodnia":"Najbliższe premiery";
  const cov=g=>g.img?'<img class="prc" src="'+esc(g.img)+'" alt="" loading="lazy">':'<span class="prc prc0">'+esc(String(g.n).slice(0,1))+'</span>';
  const link=(g,inner,cls)=>{const k=nasza(g.n);return k?'<a class="'+cls+'" href="/gra/'+esc(k)+'/">'+inner+'</a>':'<div class="'+cls+'">'+inner+'</div>'};
  const naszaPl=g=>mamy(g.n);
  const dzien=g=>{const p=String(g.d).split("-");return '<span class="prd"><b>'+(+p[2])+'</b><span>'+MS[+p[1]-1]+'</span></span>'};
  // (30.12) gatunek i polska wersja pod zwiastunem; „Bez polskiego” nie, gdy mamy spolszczenie; nieznane = nic nie piszemy
  const zwInfo=z=>{const J={dub:"Dubbing PL",nap:"Napisy PL",brak:"Bez polskiego"},o=z.film?null:kat.get(norm(z.g)),pl=z.pl==="brak"&&o&&o.t.some(x=>x[0]==="sp"||x[0]==="du")?"":z.film?"":z.pl;
    const w=(z.gat?'<span>'+esc(z.gat)+'</span>':'')+(J[pl]?'<span class="'+(pl==="brak"?'zwbr':'zwpo')+'">'+J[pl]+'</span>':'');return w?'<span class="zwdi">'+w+'</span>':''};
  const zwk=(z,cls)=>'<button type="button" class="'+cls+'" data-yt="'+esc(z.id)+'" aria-label="Odtwórz: '+esc(z.t)+'"><span class="zwth"><img src="https://i.ytimg.com/vi/'+esc(z.id)+'/mqdefault.jpg" alt="" loading="lazy"><i aria-hidden="true">▶</i>'+hz(z)+'</span><span class="zwtx"><b>'+esc(z.g)+'</b>'+esc(z.t.slice(z.g.length).replace(/^\s*[-–—|:]\s*/,"").split(/\s+[|–—-]\s+/)[0])+' <small>· '+esc(z.k)+', '+(()=>{const p=wPL(z.d);return p.d+" "+MS[p.m-1]})()+'</small>'+zwInfo(z)+'</span></button>';
  // (6.12) ♡ – zapis w Ulubionych (ulub.js); dane w data-j, żeby zapisać bez dodatkowych zapytań
  const HS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';   // (6.12) to samo serduszko co w reszcie strony (kontur → wypełnione)
  const hp=g=>'<span class="ulh" role="button" tabindex="0" aria-pressed="false" aria-label="Dodaj do ulubionych" title="Dodaj do Ulubionych" data-ul="p" data-j="'+esc(JSON.stringify({igdb:g.id,n:g.n,d:g.d,p:g.p||"",pl:g.pl||"?",img:g.img||""}))+'">'+HS+'</span>';
  const hz=z=>'<span class="ulh" role="button" tabindex="0" aria-pressed="false" aria-label="Dodaj do ulubionych" title="Dodaj do Ulubionych" data-ul="z" data-j="'+esc(JSON.stringify({yt:z.id,t:z.t,g:z.g,k:z.k}))+'">'+HS+'</span>';
  const IGDB='';   // (16.12, właściciel) bez napisu „Daty premier: IGDB.com” (panel boczny i kalendarz)
  const NW='';   // (17.12, właściciel) bez pulsującego „NOWE” przy nagłówkach – było: <span class="aknew">NOWE</span>   // (6.12) pulsujące „NOWE” przy nagłówkach w bocznej ramce
  const P=najb.length?'<h2><span><i class=ik-cal></i> '+tyt+'</span>'+NW+'</h2>'+najb.map(g=>link(g,cov(g)+'<span class="prt"><b>'+esc(g.n)+'</b>'+(g.gat?'<small class="prg">'+esc(g.gat)+'</small>':'')+'<small>'+esc(g.p||"")+'</small>'+plb(g.pl)+'</span>'+dzien(g)+hp(g),"prr")).join("")+'<a class="prm-more" href="#premiery">Pełny kalendarz premier →</a>':'';
  const Z=zw.length?'<h2><span><i class=ik-film></i> Nowe zwiastuny</span>'+NW+'</h2>'+zw.slice(0,5).map((z,i)=>zwk(z,"zwk zwm"+(i>2?" zwx5":""))).join("")+'<a class="prm-more" href="#zwiastuny">Wszystkie zwiastuny ('+zw.length+') →</a>':'';
  const aside='<aside class="akside" aria-label="Premiery i zwiastuny">'+P+Z+(P?IGDB:'')+'</aside>';
  // telefon: 3 najbliższe premiery albo (gdy jeszcze brak kalendarza) 3 zwiastuny
  const mini='<section class="akmini" aria-label="Premiery i zwiastuny">'+(najb.length?'<h2><i class=ik-cal></i> '+tyt+' <a href="#premiery">Kalendarz →</a></h2>'+najb.slice(0,3).map(g=>link(g,'<em>'+(+String(g.d).split("-")[2])+' '+MS[+String(g.d).split("-")[1]-1]+'</em><b>'+esc(g.n)+'</b>'+plb(g.pl),"mr")).join("")+(zw.length?'<a class="prm-more" href="#zwiastuny"><i class=ik-film></i> Nowe zwiastuny ('+zw.length+') →</a>':'')
    :'<h2><i class=ik-film></i> Nowe zwiastuny <a href="#zwiastuny">Wszystkie →</a></h2><div class="zwrow">'+zw.slice(0,6).map(z=>zwk(z,"zwk zwr")).join("")+'</div>')+'</section>';
  // pełne widoki (pokazywane filtrami)
  const zwAll=zw.length?'<div class="akv h" data-v="1" data-c="Zwiastuny" data-t=""><h2 class="akvt"><i class=ik-film></i> Zwiastuny gier <small>z ostatnich 30 dni</small></h2><div class="zwgrid">'+zw.map(z=>{const k=z.film?0:nasza(z.g);return '<div class="zwc">'+zwk(z,"zwk")+(k&&mamy(z.g)?'<a class="zwpl" href="/gra/'+esc(k)+'/">'+mamy(z.g)+'</a>':'')+'</div>'}).join("")+'</div></div>':'';
  const prAll=przyszle.length?kalendarz(przyszle,dzis,g=>nasza(g.n)||"",g=>mamy(g.n),g=>ZW.get(norm(g.n))||g.y):'';
  const chips=(prem.length?'<button type="button" class="chip chv" data-c="Premiery"><i class=ik-cal></i> Premiery</button>':'')+(zw.length?'<button type="button" class="chip chv" data-c="Zwiastuny"><i class=ik-film></i> Zwiastuny</button>':'');
  return {aside,mini,widoki:prAll+zwAll,chips,jestPr:!!prAll,jestZw:!!zwAll};
}

// ---- (29.12) Kalendarz premier: Odliczanie + Kalendarz miesięczny ----
const DISCORD="https://discord.gg/XUC3zP7C6Q",GLOSNA=12,NA_START=24;
const IK_DC='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 2.9l-.6 1.3a18.3 18.3 0 0 0-5.5 0l-.6-1.3a19.7 19.7 0 0 0-4.9 1.5C.7 9 -.1 13.6.3 18.1a19.9 19.9 0 0 0 6 3l1.3-2-1.9-.9.5-.4a14.2 14.2 0 0 0 12 0l.5.4-1.9.9 1.3 2a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.7-3.8-13.7zM8.1 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4zm7.8 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.2 1.1 2.1 2.4c0 1.3-.9 2.4-2.1 2.4z"/></svg>';
const strz=d=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
// kontrast liter w dużej ramce: jasne albo ciemne litery, a gdy kolor jest pośrodku – kolor przyciemniony
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const kontr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function kolory(k){if(!/^#[0-9a-f]{6}$/i.test(k||""))k="#3a312a";const ciem="#1a0800",jas="#ffffff";
  if(kontr(k,ciem)>=4.5&&kontr(k,ciem)>=kontr(k,jas)*.9)return [k,ciem];
  for(let i=0;i<20&&kontr(k,jas)<5;i++)k="#"+[1,3,5].map(j=>Math.round(parseInt(k.slice(j,j+2),16)*.93).toString(16).padStart(2,"0")).join("");return [k,jas]}

function kalendarz(L,dz,adres,plak,film){
  const W=WZ(),e=W.e,z2=n=>String(n).padStart(2,"0"),dzis=dz.y+"-"+z2(dz.m)+"-"+z2(dz.d),tla=czytaj("dane/premiery-tla.json")||{};
  const G=L.map(g=>{const r=tla[g.id],o={y:/^[\w-]{11}$/.test(film(g)||"")?film(g):"",id:g.id,n:g.n,d:g.d,p:g.p||"",gat:g.gat||"",pl:g.pl||"?",img:/^https:\/\/images\.igdb\.com\//.test(g.img||"")?g.img:"",h:+g.h||0,a:adres(g)||"",t:plak(g)||""};
    if(o.t)o.t='<span class="pxt">'+o.t+'</span>';
    const T="https://cdn.grypopolsku.pl/premiery/",I="https://images.igdb.com/igdb/image/upload/";
    if(r&&r.f)o.o={u:T+r.f+".webp",uw:1920,m:T+r.f+"-m.webp",mw:960,k:r.k,p:r.p,pm:r.pm};
    else if(/^[a-z0-9]+$/.test(g.tlo||""))o.o={u:I+"t_1080p/"+g.tlo+".webp",uw:1920,m:I+"t_screenshot_big/"+g.tlo+".webp",mw:889,k:g.kol};
    if(o.o)o.w=o.o.m+(o.o.p?"|"+o.o.p:"");
    return o});
  const pol=G.filter(W.po).length,kon=G[G.length-1].d;
  const seg=(op,l)=>'<div class="pxsg" role="group" aria-label="'+op+'">'+l.map(x=>'<button type="button" '+x[0]+' aria-pressed="'+!!x[2]+'">'+x[1]+'</button>').join("")+'</div>';
  const GT=[...new Set(G.map(g=>g.gat).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pl"));
  const wyb='<select class="pxgf" data-pgt aria-label="Gatunek" autocomplete="off"><option value="">Każdy gatunek</option>'+GT.map(x=>'<option value="'+e(x)+'">'+e(x)+'</option>').join("")+'</select>';
  const dc=k=>'<a class="pxbt" href="'+DISCORD+'" target="_blank" rel="noopener">'+IK_DC+'Premiery na Discordzie</a>';
  const DCTX='<div><strong>Nie chcesz zaglądać codziennie?</strong><br><span>W poniedziałek na Discordzie zobaczysz premiery całego tygodnia.</span></div>';
  const styl=(g,f)=>{const w=g.o||{},s=[];if(f){const c=kolory(w.k);s.push("--k:"+c[0],"--kt:"+c[1])}else if(w.k)s.push("--k:"+w.k);if(w.p)s.push("--p:"+w.p);if(w.pm)s.push("--pm:"+w.pm);return s.length?' style="'+e(s.join(";"))+'"':''};
  const tlo=(g,sizes,kl,lazy)=>g.o?'<img class="'+kl+'" src="'+e(g.o.u)+'" srcset="'+e(g.o.m)+' '+g.o.mw+'w, '+e(g.o.u)+' '+g.o.uw+'w" sizes="'+sizes+'" alt=""'+(lazy?' loading="lazy"':'')+' decoding="async">':g.img?'<img class="'+kl+'" src="'+e(W.img(g.img,"_2x"))+'" alt=""'+(lazy?' loading="lazy"':'')+' decoding="async">':'';
  // najgłośniejsze: 7 gier, na które czeka najwięcej osób (IGDB); najbliższa z nich = duża ramka
  const top=[...G].filter(g=>g.img||g.o).sort((a,b)=>b.h-a.h).slice(0,7).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:b.h-a.h),H=top[0],resz=top.slice(1);
  const duza=H?'<section class="pxh'+(H.o?'':' cv')+'" data-dz="'+H.d+'"'+styl(H,1)+'>'+tlo(H,"(max-width:760px) 100vw, 76vw","pxhi",1)+'<div class="pxht"><div><p>Najbliższa głośna premiera</p><h3'+(H.n.length>26?' class="dl"':'')+'>'+(H.a?'<a href="/gra/'+e(H.a)+'/">'+e(H.n)+'</a>':e(H.n))+'</h3></div>'+
    '<div class="pxhl"><span data-za="'+H.d+'" data-zf="h">'+W.zaH(W.za(H.d,dzis),"h")+'</span><p><span data-za="'+H.d+'" data-zf="o">'+W.zaH(W.za(H.d,dzis),"o")+'</span><br>'+W.dl(H.d)+'<br>'+(H.gat?W.gt(H)+'<br>':'')+W.pt(H.p)+'<br>'+W.jez(H.pl)+'</p></div>'+
    '<div class="pxhb">'+W.serce(H,"pxhs",'<span class="t0">Czekam na tę grę</span><span class="t1">Czekasz na tę grę</span>')+W.yt(H,"h")+'</div></div></section>':'';
  const kaf=(g,i)=>'<div class="pxka'+(g.o?'':' cv')+'" data-dz="'+g.d+'"'+styl(g)+'>'+W.link(g,'<span class="ob">'+(g.o?'':'<img class="tl" src="'+e(W.img(g.img))+'" alt="" loading="lazy">')+tlo(g,i===0||i===4?"(max-width:760px) 100vw, 50vw":"(max-width:760px) 50vw, 25vw","ok",1)+
    '<span class="zl" data-za="'+g.d+'" data-zf="k">'+W.zaH(W.za(g.d,dzis),"k")+'</span></span><span class="op"><strong>'+e(g.n)+'</strong>'+W.gt(g)+'<small>'+W.dl(g.d)+', '+W.pt(g.p)+'</small>'+W.jez(g.pl)+'</span>',"lk")+W.yt(g)+W.serce(g,"na")+'</div>';
  // dzień po dniu: wszystkie gry są w stronie, na start widać 24 głośniejsze (reszta: przyciski i filtry)
  const GL=G.filter(g=>g.h>=GLOSNA),il=j=>GL.filter(g=>j==="pl"?W.po(g):j==="brak"?g.pl==="brak":true).length;let n=0,pd="";
  const karty=G.map(g=>{const w=g.h>=GLOSNA&&++n<=NA_START,nd=w&&g.d!==pd;if(w)pd=g.d;
    return '<div class="pxc'+(nd?' n':'')+'" data-h="'+g.h+'"'+(g.gat?' data-gt="'+e(g.gat)+'"':'')+(g.y?' data-y="'+g.y+'"':'')+(g.w?' data-w="'+e(g.w)+'"':'')+(w?'':' hidden')+'><div class="da"><b>'+W.sk(g.d)+'</b> <span>'+W.dk(g.d)+'</span></div><div class="pxcv">'+W.link(g,'<span class="ob">'+W.okl(g)+'</span>',"okl")+W.yt(g,"i")+'</div>'+(g.a?'<a class="nz" href="/gra/'+e(g.a)+'/">'+e(g.n)+'</a>':'<span class="nz">'+e(g.n)+'</span>')+W.gt(g)+'<div class="pxjw">'+W.jez(g.pl)+W.serce(g)+'</div>'+g.t+'</div>'}).join("");
  const odl='<div class="pxo1">'+duza+(resz.length>2?'<h3 class="pxx pxxr">Potem czekamy na</h3><div class="pxks">'+resz.map(kaf).join("")+'</div>':'')+
    '<div class="pxxr"><h3 class="pxx">Dzień po dniu</h3><div class="pxfl">'+wyb+seg("Język",[['data-pj=""','Wszystkie<span> '+il("")+'</span>',1],['data-pj="pl"','Po polsku<span> '+il("pl")+'</span>'],['data-pj="brak"','Bez polskiego<span> '+il("brak")+'</span>']])+
    seg("Ile gier pokazać",[['data-pg="1"','Głośniejsze<span> '+GL.length+'</span>',1],['data-pg="0"','Każda gra<span> '+G.length+'</span>']])+'</div></div>'+
    '<div class="pxp">'+karty+'</div><p class="pxn" hidden>Brak takich premier w najbliższych miesiącach.</p><div class="pxwr"><button type="button" class="pxbt pxw"'+(GL.length>NA_START?'':' hidden')+'>'+strz("M5.5 9.5L12 16l6.5-6.5")+'Pokaż dalsze dni</button></div>'+
    '<div class="pxdc">'+DCTX+dc()+'</div></div>';
  // kalendarz: miesiące od bieżącego do ostatniego z premierą; gdy bieżący się kończy (mniej niż 7 dni), na start następny
  const M=[];for(let y=dz.y,m=dz.m;y+"-"+z2(m)<=kon.slice(0,7);m===12?(y++,m=1):m++)M.push(y+"-"+z2(m));
  const wDniu=new Map();G.forEach(g=>{const a=wDniu.get(g.d)||[];a.push(g);wDniu.set(g.d,a)});wDniu.forEach(a=>a.sort((x,y)=>y.h-x.h));
  const wM=m=>G.filter(g=>g.d.slice(0,7)===m),ost=new Date(Date.UTC(dz.y,dz.m,0)).getUTCDate();
  const mi=M.length>1&&ost-dz.d<7?1:0,m0=M[mi],L0=wM(m0),D0=((L0.find(g=>g.h>=GLOSNA)||L0[0]||G[0]).d);
  const iso=d=>d.toISOString().slice(0,10),siatka=m=>{const p=m.split("-"),pier=new Date(Date.UTC(+p[0],p[1]-1,1)),osta=new Date(Date.UTC(+p[0],+p[1],0));let d=new Date(pier);d.setUTCDate(1-(pier.getUTCDay()+6)%7);let h='';
    while(d<=osta){const kt=[];for(let i=0;i<7;i++){kt.push(iso(d));d.setUTCDate(d.getUTCDate()+1)}
      if(kt[6]<dzis)continue; // tygodnie, które już minęły, pomijamy
      h+=kt.map(k=>W.kratka(k,wDniu.get(k)||[],k===D0,k.slice(0,7)!==m)).join("")}
    return h};
  const opM=m=>W.opM(wM(m));
  let pask=0;const paski=M.map(m=>{const l=W.szesc(wM(m));if(!l.length)return"";const w=m>m0&&pask<2;if(w)pask++;
    return '<section class="pxs" data-m="'+m+'"'+(w?'':' hidden')+'><h3>'+W.mc(m).split(" ")[0]+'</h3><span>'+opM(m)+'</span><div>'+l.map(W.mini).join("")+'</div></section>'}).join("");
  const kal='<div class="pxk"><div class="pxk2"><div><div class="pxkh"><div><button type="button" class="pxbt pxik" data-pm="-1" aria-label="Poprzedni miesiąc"'+(mi?'':' disabled')+'>'+strz("M14.5 5.5L8 12l6.5 6.5")+'</button><h3 class="pxmn" aria-live="polite">'+W.mc(m0)+'</h3><button type="button" class="pxbt pxik" data-pm="1" aria-label="Następny miesiąc"'+(mi<M.length-1?'':' disabled')+'>'+strz("M9.5 5.5L16 12l-6.5 6.5")+'</button><span class="pxml">'+opM(m0)+'</span></div>'+
    '<div class="pxfl">'+wyb+seg("Język",[['data-pk=""','Wszystkie',1],['data-pk="pl"','Po polsku']])+'</div></div><div class="pxtg" aria-hidden="true">'+["pon","wt","śr","czw","pt","sob","ndz"].map(x=>'<span>'+x+'</span>').join("")+'</div>'+
    M.map((m,i)=>'<div class="pxm" data-m="'+m+'"'+(i===mi?'':' hidden')+'>'+siatka(m)+'</div>').join("")+'</div>'+
    '<aside class="pxkb" aria-label="Premiery wybranego dnia"><div class="pxo" aria-live="polite">'+W.dzien(D0,wDniu.get(D0)||[],dzis)+'</div><div class="pxkd">'+DCTX+dc()+'</div></aside></div>'+
    '<div class="pxss"'+(pask?'':' hidden')+'>'+paski+'</div></div>';
  const css=fs.readFileSync(new URL("./premiery.css",import.meta.url),"utf8").replace(/\/\*[^]*?\*\//g,"").replace(/\n\s*/g,"").trim();
  const js=x=>x.toString().replace(/^\s*\/\/.*$/gm,"").replace(/\n\s*/g,"\n");
  return '<div class="akv prx h" data-v="1" data-c="Premiery" data-t="" data-dzis="'+dzis+'" data-dzien="'+D0+'"><style>'+css+'</style>'+
    '<div class="pxhd"><div><h2>Kalendarz premier</h2><p>'+G.length+' '+W.lm(G.length,"gra","gry","gier")+' z dokładną datą, od '+W.kr(G[0].d)+' do '+W.kr(kon)+'. '+pol+' z nich po polsku.</p></div><div>'+
    seg("Widok",[['data-pw="o"','Odliczanie',1],['data-pw="k"','Kalendarz']])+dc()+'</div></div>'+odl+kal+
    '<script>('+js(START)+')(('+js(WZ)+')())</script></div>'}
