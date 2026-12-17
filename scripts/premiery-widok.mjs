// (6.12.2026) Aktualności: „Premiery i zwiastuny” – HTML z plików aktualnosci/zwiastuny.json (scripts/zwiastuny.mjs)
// i aktualnosci/premiery.json (scripts/premiery.mjs, dane IGDB + języki ze Steama). Wszystko generowane statycznie
// (bez zapytań w przeglądarce = bez migania). Komputer: boczna kolumna; telefon: mała ramka pod filtrami;
// filtry „🎬 Zwiastuny” / „📅 Premiery” pokazują pełne widoki zamiast listy wpisów (news.js, data-v).
import fs from "node:fs";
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
  const dzis=wPL(new Date().toISOString()),dzisN=dzis.y*1e4+dzis.m*100+dzis.d;
  const dn=s=>{const p=String(s).split("-");return +p[0]*1e4+ +p[1]*100+ +p[2]};
  const przyszle=prem.filter(g=>g.d&&dn(g.d)>=dzisN).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  const tydz=przyszle.filter(g=>Date.parse(g.d)-Date.parse(dzis.y+"-"+String(dzis.m).padStart(2,"0")+"-"+String(dzis.d).padStart(2,"0"))<7*864e5);
  const najb=(tydz.length>=3?tydz:przyszle).slice(0,6),tyt=tydz.length>=3?"Premiery tego tygodnia":"Najbliższe premiery";
  const cov=g=>g.img?'<img class="prc" src="'+esc(g.img)+'" alt="" loading="lazy">':'<span class="prc prc0">'+esc(String(g.n).slice(0,1))+'</span>';
  const link=(g,inner,cls)=>{const k=nasza(g.n);return k?'<a class="'+cls+'" href="/gra/'+esc(k)+'/">'+inner+'</a>':'<div class="'+cls+'">'+inner+'</div>'};
  const naszaPl=g=>mamy(g.n);
  const dzien=g=>{const p=String(g.d).split("-");return '<span class="prd"><b>'+(+p[2])+'</b><span>'+MS[+p[1]-1]+'</span></span>'};
  const zwk=(z,cls)=>'<button type="button" class="'+cls+'" data-yt="'+esc(z.id)+'" aria-label="Odtwórz: '+esc(z.t)+'"><span class="zwth"><img src="https://i.ytimg.com/vi/'+esc(z.id)+'/mqdefault.jpg" alt="" loading="lazy"><i aria-hidden="true">▶</i>'+hz(z)+'</span><span class="zwtx"><b>'+esc(z.g)+'</b>'+esc(z.t.slice(z.g.length).replace(/^\s*[-–—|:]\s*/,"").split(/\s+[|–—-]\s+/)[0])+' <small>· '+esc(z.k)+', '+(()=>{const p=wPL(z.d);return p.d+" "+MS[p.m-1]})()+'</small></span></button>';
  // (6.12) ♡ – zapis w Ulubionych (ulub.js); dane w data-j, żeby zapisać bez dodatkowych zapytań
  const HS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';   // (6.12) to samo serduszko co w reszcie strony (kontur → wypełnione)
  const hp=g=>'<span class="ulh" role="button" tabindex="0" aria-pressed="false" aria-label="Dodaj do ulubionych" title="Dodaj do Ulubionych" data-ul="p" data-j="'+esc(JSON.stringify({igdb:g.id,n:g.n,d:g.d,p:g.p||"",pl:g.pl||"?",img:g.img||""}))+'">'+HS+'</span>';
  const hz=z=>'<span class="ulh" role="button" tabindex="0" aria-pressed="false" aria-label="Dodaj do ulubionych" title="Dodaj do Ulubionych" data-ul="z" data-j="'+esc(JSON.stringify({yt:z.id,t:z.t,g:z.g,k:z.k}))+'">'+HS+'</span>';
  const IGDB='';   // (16.12, właściciel) bez napisu „Daty premier: IGDB.com” (panel boczny i kalendarz)
  const NW='';   // (17.12, właściciel) bez pulsującego „NOWE” przy nagłówkach – było: <span class="aknew">NOWE</span>   // (6.12) pulsujące „NOWE” przy nagłówkach w bocznej ramce
  const P=najb.length?'<h2><span><i class=ik-cal></i> '+tyt+'</span>'+NW+'</h2>'+najb.map(g=>link(g,cov(g)+'<span class="prt"><b>'+esc(g.n)+'</b><small>'+esc(g.p||"")+'</small>'+plb(g.pl)+'</span>'+dzien(g)+hp(g),"prr")).join("")+'<a class="prm-more" href="#premiery">Pełny kalendarz premier →</a>':'';
  const Z=zw.length?'<h2><span><i class=ik-film></i> Nowe zwiastuny</span>'+NW+'</h2>'+zw.slice(0,5).map((z,i)=>zwk(z,"zwk zwm"+(i>2?" zwx5":""))).join("")+'<a class="prm-more" href="#zwiastuny">Wszystkie zwiastuny ('+zw.length+') →</a>':'';
  const aside='<aside class="akside" aria-label="Premiery i zwiastuny">'+P+Z+(P?IGDB:'')+'</aside>';
  // telefon: 3 najbliższe premiery albo (gdy jeszcze brak kalendarza) 3 zwiastuny
  const mini='<section class="akmini" aria-label="Premiery i zwiastuny">'+(najb.length?'<h2><i class=ik-cal></i> '+tyt+' <a href="#premiery">Kalendarz →</a></h2>'+najb.slice(0,3).map(g=>link(g,'<em>'+(+String(g.d).split("-")[2])+' '+MS[+String(g.d).split("-")[1]-1]+'</em><b>'+esc(g.n)+'</b>'+plb(g.pl),"mr")).join("")+(zw.length?'<a class="prm-more" href="#zwiastuny"><i class=ik-film></i> Nowe zwiastuny ('+zw.length+') →</a>':'')
    :'<h2><i class=ik-film></i> Nowe zwiastuny <a href="#zwiastuny">Wszystkie →</a></h2><div class="zwrow">'+zw.slice(0,6).map(z=>zwk(z,"zwk zwr")).join("")+'</div>')+'</section>';
  // pełne widoki (pokazywane filtrami)
  const zwAll=zw.length?'<div class="akv h" data-v="1" data-c="Zwiastuny" data-t=""><h2 class="akvt"><i class=ik-film></i> Zwiastuny gier <small>z ostatnich 30 dni</small></h2><div class="zwgrid">'+zw.map(z=>{const k=nasza(z.g);return '<div class="zwc">'+zwk(z,"zwk")+(k&&mamy(z.g)?'<a class="zwpl" href="/gra/'+esc(k)+'/">'+mamy(z.g)+'</a>':'')+'</div>'}).join("")+'</div></div>':'';
  let prAll='';
  if(przyszle.length){let m0="",d0="",h='';
    for(const g of przyszle.slice(0,200)){const p=String(g.d).split("-"),mk=p[0]+"-"+p[1];
      if(mk!==m0){h+='<h3 class="prmies">'+MN[+p[1]-1]+' '+p[0]+'</h3>';m0=mk;d0=""}
      if(g.d!==d0){const wd=TYG[new Date(Date.UTC(+p[0],+p[1]-1,+p[2])).getUTCDay()];h+='<div class="prdz">'+(+p[2])+' '+MD[+p[1]-1]+' <span>· '+wd+'</span></div>';d0=g.d}
      h+=link(g,cov(g)+'<span class="prt"><b>'+esc(g.n)+'</b><small>'+esc(g.p||"")+'</small></span><span class="prpl">'+plb(g.pl)+naszaPl(g)+'</span>'+hp(g),"prw p-"+(PLB[g.pl]?PLB[g.pl][0]:"nie"))}
    prAll='<div class="akv h" data-v="1" data-c="Premiery" data-t=""><h2 class="akvt"><i class=ik-cal></i> Kalendarz premier <small>z informacją, czy gra wyjdzie po polsku</small></h2><div class="prtabs" role="group" aria-label="Pokaż"><button type="button" class="chip on" data-pf="">Wszystkie</button><button type="button" class="chip" data-pf="pl">Po polsku</button><button type="button" class="chip" data-pf="brak">Bez polskiego</button></div>'+h+IGDB+'</div>'}
  const chips=(prem.length?'<button type="button" class="chip chv" data-c="Premiery"><i class=ik-cal></i> Premiery</button>':'')+(zw.length?'<button type="button" class="chip chv" data-c="Zwiastuny"><i class=ik-film></i> Zwiastuny</button>':'');
  return {aside,mini,widoki:prAll+zwAll,chips,jestPr:!!prAll,jestZw:!!zwAll};
}
