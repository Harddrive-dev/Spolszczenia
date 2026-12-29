// (15.12) Tarcza „Bezpieczeństwo pliku” – wspólny kod dla scripts/gry.mjs (strony gier przy przebiegu automatu)
// i funkcji Supabase „tarcza” (wynik skanu na stronie gry od razu, bez czekania na automat). Zmiany robić TYLKO tutaj;
// po zmianie wdrożyć też funkcję (bot repo: pulpit/tarcza.ts + kopia tego pliku).
import crypto from "node:crypto";
export function tarczaZ({SKAN,SKANPC,RECZNIE,RECZ_SHA,esc,start}){
let tzN=start||0;
const shaZ=x=>x?[x.sha256].concat((x.pliki||[]).map(f=>f&&f.sha256)).filter(h=>/^[0-9a-f]{64}$/i.test(h||"")).map(h=>h.toLowerCase()):[];
function reczna(k){if(!k)return null;if(RECZNIE[k])return RECZNIE[k];
  const ost=[SKAN[k],SKANPC[k]].filter(x=>x&&shaZ(x).length).sort((a,b)=>String(b.sprawdzono||"").localeCompare(String(a.sprawdzono||"")))[0];
  const h=shaZ(ost).find(h=>RECZ_SHA[h]);return h?{...RECZ_SHA[h],sha256:h}:null}
// (19.12) pliki.grypopolsku.pl = ten sam plik co dawniej na cdn.grypopolsku.pl (osobny bucket) – klucz skanu się nie zmienia
const skanKlucz=u=>{const v=String(u||"").match(/vetspolszczenia\.(?:pl|pages\.dev)\/projekt\.html\?id=([^&#\s]+)/i);if(v){let id=v[1];try{id=decodeURIComponent(id)}catch(e){}return "vet:"+id}const b=String(u||"").match(/bazarowespolszczenia\.pl\/gra\/([^/?#\s]+)/i);if(b)return "bz:"+b[1].toLowerCase();return u?"u:"+crypto.createHash("sha1").update(String(u).trim().replace(/^https:\/\/pliki\.grypopolsku\.pl\//,"https://cdn.grypopolsku.pl/")).digest("hex").slice(0,12):""};
const verNorm=v=>String(v||"").replace(",",".").replace(/^v/i,"").trim();
// małe ikonki w okienku (zamiast emoji, które na Windows wyglądają inaczej niż reszta strony)
const TZL={ok:'<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="m7.8 12.3 2.7 2.7 5.6-5.8" fill="none" stroke="#1f1513" stroke-width="2.4"/>',
 info:'<circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v5.5M12 7.6h.01" fill="none" stroke="currentColor" stroke-width="2.4"/>',
 uw:'<path d="M12 2.8 1.8 20.5h20.4z" fill="currentColor" stroke="currentColor" stroke-width="1.5"/><path d="M12 9.3v5M12 17.4h.01" fill="none" stroke="#1f1513" stroke-width="2.4"/>',
 zl:'<circle cx="12" cy="12" r="9.5" fill="currentColor"/><path d="m8.6 8.6 6.8 6.8m0-6.8-6.8 6.8" fill="none" stroke="#1f1513" stroke-width="2.4"/>',
 lupa:'<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m15.5 15.5 5 5" fill="none" stroke="currentColor" stroke-width="2.6"/>'};
const tzL=k=>'<svg class="tzl '+k+'" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">'+TZL[k]+'</svg>';
const VT_PODP='<span class="tzv">'+tzL("lupa")+'<span><b>Sprawdź sam:</b> od razu po pobraniu (przed rozpakowaniem) wrzuć plik na <a href="https://www.virustotal.com" target="_blank" rel="noopener">virustotal.com</a> – ponad 60 antywirusów naraz, za darmo. 1–2 alarmy przy instalatorach spolszczeń to zwykle fałszywy alarm.</span></span>';
// ikonka tarczy (wersja „herbowa”, 29.11): rysowana, więc wygląda tak samo na Windows, telefonie i Macu; kolor = kolor plakietki
const TZZN={ok:"m8.6 12.2 2.4 2.4 4.5-4.8",uw:"M12 8v4.6M12 16h.01",zl:"m9.5 9.5 5 5m0-5-5 5",nn:"M10.2 9.6a2 2 0 1 1 2.6 1.9c-.5.2-.8.6-.8 1.1v.6M12 15.8h.01"};
const tzIk=k=>'<svg class="tzi" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1.5 3.5 4.8v6.4c0 5.2 3.6 9.6 8.5 11.3 4.9-1.7 8.5-6.1 8.5-11.3V4.8z" fill="currentColor"/><path d="M12 4 6 6.4v4.8c0 3.8 2.6 7 6 8.3" fill="#fff" fill-opacity=".22"/><path d="'+TZZN[k]+'" fill="none" stroke="#1f1513" stroke-width="2.6"/></svg>';
// plakietka 🛡️ przy spolszczeniu + ukryta treść okienka; zwraca też, czy wstrzymać przycisk „Pobierz” (🔴)
function tarcza(sp){
  const k=skanKlucz(sp.link);
  // (29.12) Bazarowe nie podają numeru wersji – w wyniku skanu jest data ich pliku („2026-12-29 16:50:14”). Gdy w katalogu jest numer (np. 1.0),
  // porównujemy daty: plik nie starszy niż „Ostatnia aktualizacja” w katalogu albo pobrany przez chmurę później niż ta data (Batman: The Enemy Within)
  const bzD=x=>/^bz:/.test(k)&&/^\d{4}-\d\d-\d\d/.test(x&&x.wersja||"");
  const dzien=t=>{const d=new Date(t);return isNaN(d)?"":d.toLocaleDateString("sv-SE",{timeZone:"Europe/Warsaw"})};
  // gra dodana i od tego czasu niezmieniana (data = dzień dodania, nie pliku): wystarczy ten sam numer w nazwie pliku, np. „…_1.1.1.zip” (Final Fantasy III 3D)
  const wNazwie=x=>{const v=verNorm(sp.ver);return /^\d+(\.\d+)+$/.test(v)&&new RegExp("(^|[^0-9.])"+v.replace(/\./g,"\\.")+"(?![0-9]|\\.[0-9])").test(x.plik||"")};
  const naCzas=(x,ch)=>/^\d{4}-\d\d-\d\d$/.test(sp.upd||"")&&(dzien(x.wersja.slice(0,19).replace(" ","T")+"Z")>=sp.upd||(ch&&dzien(x.sprawdzono||"")>sp.upd)||(sp.dodano===sp.upd&&wNazwie(x)));
  const akt=(x,ch)=>x&&!x.blad&&x.werdykt&&x.werdykt!=="✗"&&(!x.wersja||!sp.ver||sp.ver==="—"||verNorm(x.wersja)===verNorm(sp.ver)||(bzD(x)&&naCzas(x,ch)));
  // (2.12) chmura (ClamAV + czujnik) i komputer właściciela (ClamAV + Microsoft Defender + czujnik): gorszy wynik wygrywa
  let rc=akt(SKAN[k],true)?SKAN[k]:null,rp=akt(SKANPC[k])?SKANPC[k]:null;const ZLE={"🔴":3,"🟡":2,"🟢":1};
  if(rc&&rp&&bzD(rc)&&bzD(rp)&&rc.wersja!==rp.wersja){if(rc.wersja<rp.wersja)rc=null;else rp=null}   // (29.12) dwa różne pliki – liczy się nowszy
  let r=rc||rp?{...(rp||{}),...(rc||{}),werdykt:[rc&&rc.werdykt,rp&&rp.werdykt].filter(Boolean).sort((a,b)=>(ZLE[b]||0)-(ZLE[a]||0))[0],
    clam:(rc&&rc.clam)||(rp&&rp.clam),defender:rp&&rp.defender,czujnik:(rc&&rc.czujnik)||(rp&&rp.czujnik),
    sprawdzono:[rc&&rc.sprawdzono,rp&&rp.sprawdzono].filter(Boolean).sort().pop()}:null;
  const rr=reczna(k);   // (10.12) ręczna blokada – trzyma, dopóki ktoś nie usunie wpisu ze skan-recznie.json (link może podawać już nowszy plik niż wersja w katalogu)
  if(rr)r={...(r||{}),plik:rr.plik||(r&&r.plik),rozmiar:rr.rozmiar||(r&&r.rozmiar),werdykt:"🔴",reczne:rr,sprawdzono:rr.data||(r&&r.sprawdzono)};
  const aktualny=!!r;
  const id="tz"+(++tzN);
  if(!aktualny){
    return {html:'<button type="button" class="tz nn" aria-expanded="false" aria-controls="'+id+'">'+tzIk("nn")+'Nie sprawdzone automatycznie · jak sprawdzić? ›</button><div class="tzc" id="'+id+'"><h3><span class="tzh nn">'+tzIk("nn")+'</span>Bezpieczeństwo pliku</h3><p style="margin:0">Tego pliku nie sprawdzamy automatycznie (np. leży na stronie wymagającej logowania albo w folderze).</p>'+VT_PODP+'</div>',stop:false};
  }
  const st={"🟢":["ok","Plik czysty · zobacz szczegóły","czysto"],"🟡":["uw","Plik do sprawdzenia · zobacz szczegóły","do sprawdzenia"],"🔴":["zl","Wykryto zagrożenie · zobacz szczegóły","zagrożenie"]}[r.werdykt]||["nn","Bezpieczeństwo pliku · zobacz szczegóły","sprawdzone"];   // (2.12) wariant C – wynik + „zobacz szczegóły”
  const czy=r.czujnik||{},zn=czy.znalezione||[],red=zn.filter(z=>z.poziom==="red"),yel=zn.filter(z=>z.poziom!=="red");
  const li=[];
  const c=r.clam||{};
  li.push(c.wynik==="czysty"?tzL("ok")+"<span><b>Antywirus ClamAV</b> – brak zagrożeń</span>":c.wynik==="ZAGROŻENIE"?tzL("zl")+"<span><b>Antywirus ClamAV</b> – wykrył: "+esc(c.nazwa||"zagrożenie")+"</span>":tzL("info")+"<span><b>Antywirus ClamAV</b> – nie udało się sprawdzić</span>");
  const df=r.defender;
  if(df)li.push(df.wynik==="czysty"?tzL("ok")+"<span><b>Antywirus Microsoft Defender</b> – brak zagrożeń</span>":df.wynik==="ZAGROŻENIE"?(df.lagodne?tzL("uw")+"<span><b>Antywirus Microsoft Defender</b> – ostrzeżenie: "+esc(df.nazwa||"?")+" (przy łatkach gier to często fałszywy alarm)</span>":tzL("zl")+"<span><b>Antywirus Microsoft Defender</b> – wykrył: "+esc(df.nazwa||"zagrożenie")+"</span>"):tzL("info")+"<span><b>Antywirus Microsoft Defender</b> – nie udało się sprawdzić</span>");
  if(r.reczne)li.push(tzL("zl")+"<span><b>Sprawdzenie ręczne</b> – "+esc(r.reczne.powod||"plik wstrzymany do wyjaśnienia")+"</span>");
  if(r.mb&&r.mb.wynik==="ZNANY WIRUS")li.push(tzL("zl")+"<span><b>Baza złośliwych plików</b> – plik jest znany jako: "+esc(r.mb.nazwa||"wirus")+"</span>");
  li.push(red.length?tzL("zl")+"<span><b>Skrypty instalacyjne</b> – "+red.map(z=>esc(z.opis)).join("; ")+"</span>":yel.length?tzL("uw")+"<span><b>Skrypty instalacyjne</b> – "+yel.map(z=>esc(z.opis)).join("; ")+"</span>":tzL("ok")+"<span><b>Skrypty instalacyjne</b> – nic podejrzanego</span>");
  if((czy.opis||[]).length)li.push(tzL("info")+"<span><b>W paczce / co robi:</b> "+czy.opis.map(esc).join("; ")+"</span>");
  const mb=r.rozmiar>=1048576?(r.rozmiar/1048576).toFixed(1).replace(".",",")+" MB":Math.max(1,Math.round((r.rozmiar||0)/1024))+" KB";
  // (2.12) jedna data (nowsze z dwóch sprawdzeń: chmura / komputer), liczona po polsku – czas Warszawy
  const kiedy=/^\d{4}-\d\d-\d\d/.test(r.sprawdzono||"")?new Date(r.sprawdzono).toLocaleDateString("pl-PL",{timeZone:"Europe/Warsaw",day:"2-digit",month:"2-digit",year:"numeric"}):"";
  const tresc='<h3><span class="tzh '+st[0]+'">'+tzIk(st[0])+'</span>Bezpieczeństwo pliku</h3><ul>'+li.map(x=>"<li>"+x+"</li>").join("")+'</ul><small>Sprawdzono '+kiedy+' · '+esc(r.plik||"plik")+', '+mb+'</small>'+(r.werdykt==="🔴"?'<p style="margin:8px 0 0"><b>Pobieranie jest wstrzymane</b>, dopóki nie sprawdzimy tego ręcznie.</p>':'')+VT_PODP;
  return {html:'<button type="button" class="tz '+st[0]+'" aria-expanded="false" aria-controls="'+id+'">'+tzIk(st[0])+st[1]+' ›</button><div class="tzc" id="'+id+'">'+tresc+'</div>',stop:r.werdykt==="🔴"};
}
return {tarcza,reczna,skanKlucz,verNorm,shaZ};
}
