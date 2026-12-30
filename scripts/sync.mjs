// Pobiera zatwierdzone zgłoszenia z Supabase i dopisuje je do spolszczenia.json
import fs from "node:fs";
import {pobierzStrony,wczytajTworcow} from "./tworcy.mjs";
const URL_="https://qbozpokxgtspwdxvbevv.supabase.co", KEY="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
const slug=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const keyOf=g=>g.id||slug(g.game||"");
// Okładki przeniesione na R2 (cdn.grypopolsku.pl): stare adresy z zatwierdzonych zmian zamieniamy na nowe,
// inaczej każde uruchomienie przywracałoby starą okładkę ze SteamGridDB (mapa: scripts/okladki-r2-mapa.json).
const R2MAP=fs.existsSync("scripts/okladki-r2-mapa.json")?JSON.parse(fs.readFileSync("scripts/okladki-r2-mapa.json","utf8")):{};
// (28.12) mapa bywa piętrowa: stary adres → stara okładka na R2 → nowa okładka (wymiana okładek z ramkami Steam/GOG/VHS na oryginalne) – idziemy do końca
// (30.12) okładka = zrzut usunięty z galerii (okladki-r2.py wpisał adres na listę niedziałających) → pusto, czyli gra bez okładki
const R2ZLE=fs.existsSync("scripts/okladki-r2-bledy.json")?JSON.parse(fs.readFileSync("scripts/okladki-r2-bledy.json","utf8")):{};
const r2img=v=>{for(let i=0;i<6&&R2MAP[v]&&R2MAP[v]!==v;i++)v=R2MAP[v];return String(v).includes("/zrzuty/")&&R2ZLE[v]?"":v};
// (29.12) Supabase oddaje najwyżej 1000 wierszy na jedno zapytanie. Gdy zatwierdzonych zmian zrobiło się 1005, pięć NAJNOWSZYCH przepadało
// (Queen's Domain: „nowa aktualizacja” na liście, a na stronie gry stara data) – dlatego czytamy partiami, aż mamy tyle, ile podaje baza (content-range).
const zBazy=new Map();
for(let ile=1,od=0;od<ile;){
  const res=await fetch(URL_+"/rest/v1/rpc/approved_changes?order=created_at.asc,id.asc&limit=1000&offset="+od,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json",Prefer:"count=exact"},body:"{}"});
  if(!res.ok){console.error("Błąd Supabase",res.status,await res.text());process.exit(1)}
  const cz=await res.json();ile=Number(String(res.headers.get("content-range")||"").split("/")[1]);
  if(!Number.isFinite(ile)){console.error("Błąd Supabase: brak liczby zmian w odpowiedzi");process.exit(1)}
  if(!cz.length)break;
  for(const r of cz)zBazy.set(r.id,r);
  od+=cz.length;
}
console.log("Zatwierdzone zmiany z bazy:",zBazy.size);
if(zBazy.size>=3000){console.error("Funkcja approved_changes ma w środku „limit 3000” – najnowsze zmiany by przepadły. Trzeba podnieść limit w bazie.");process.exit(1)}
// (19.12) pliki spolszczeń są teraz na pliki.grypopolsku.pl – stare adresy cdn w zmianach z bazy zamieniamy od razu (inaczej ta sama paczka liczyła się jako drugie spolszczenie, np. Carmageddon II)
const rows=JSON.parse(JSON.stringify([...zBazy.values()]).split("https://cdn.grypopolsku.pl/spolszczenia/").join("https://pliki.grypopolsku.pl/spolszczenia/"));
const CZAS=new Date().toISOString(); // do tej chwili zmiany z bazy są przerobione – strona (index.html) pokazuje od razu tylko nowsze zmiany okładek
// opis gry: najwyżej 1500 znaków; dłuższy kończymy na ostatnim pełnym zdaniu (wcześniej ucinało w pół słowa na 500 znakach)
// + stare opisy ucięte na dokładnie ~500 znakach (w pół słowa, także te nanoszone co przebieg ze starych edycji) kończymy na ostatnim pełnym zdaniu
const opisCut=t=>{t=String(t||"").trim();const zd=c=>{const m=[...c.matchAll(/[.!?…](?=\s|$)/g)].pop();return m&&m.index>100?c.slice(0,m.index+1).trim():null};
  if(t.length>1500)return zd(t.slice(0,1500))||t.slice(0,1500).replace(/\s+\S*$/,"")+"…";
  if(t.length>=480&&t.length<=500&&!/[.!?…)”"»]$/.test(t))return zd(t)||t;return t};
const list=JSON.parse(fs.readFileSync("spolszczenia.json","utf8")),before=JSON.stringify(list,null,2);
for(const g of list)if(g.status==="W toku")g.status="Beta";
// (1.12) Bez duplikatów: ta sama gra na tę samą platformę tylko raz (zostaje pierwszy wpis). Duplikaty powstawały, gdy dwa przebiegi automatu
// dodały tę samą grę, a git połączył obie zmiany. Klucz jak przy sprawdzaniu liczby gier: id || nazwa + platforma.
{const wid=new Set();for(let i=0;i<list.length;i++){const k=keyOf(list[i])+"|"+(list[i].platform||"");if(wid.has(k)){console.log("Usunięto duplikat:",list[i].game,"(",list[i].platform,")");list.splice(i--,1)}else wid.add(k)}}
const STATUSY_SP=["Gotowe","W trakcie","Korekta","Beta","Testy","Premiera","Zapowiedź"],TYPES=["Napisy","Dubbing + napisy","Dubbing"],DUBST=["Gotowe","Beta","Testy"],EDIT=["status","ver","author","genre","link","prog"];
const YT=u=>/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#\/]|$)/.test(String(u||"").trim());
const find=k=>list.find(g=>keyOf(g)===k);
// Opiekun sekcji (rola „opiekun”, np. tylko PSP): przy jego poprawkach baza wpisuje data.zakres = lista platform.
// Poprawkę przyjmujemy tylko w grze, której platforma zawiera jedną z nich (np. „PSP” → „Sony PSP”).
// (19.12) DEV, który jest też opiekunem platformy (kokos324: DEV + opiekun PSP) – baza wpisuje oba: wystarczy jedno (platforma ALBO grupa)
const wSekcjiOp=(g,d)=>Array.isArray(d.zakres)&&d.zakres.some(p=>p&&String(g.platform||"").toLowerCase().includes(String(p).toLowerCase()));
const wGrupieDev=(g,d)=>Array.isArray(d.grupy)&&d.grupy.some(x=>x&&[String(g.author||"")].concat(g.tworcy||[]).join(" | ").toLowerCase().includes(String(x).toLowerCase()));
const wZakresie=(g,d)=>{const z=Array.isArray(d.zakres),gr=Array.isArray(d.grupy);if(!z&&!gr)return true;if(z&&gr)return wSekcjiOp(g,d)||wGrupieDev(g,d);return z?wSekcjiOp(g,d):wGrupieDev(g,d)};
// (17.12, prośba właściciela) DEV może zmienić SWOJE dodatkowe spolszczenie w grze, w której głównym autorem jest ktoś inny
// („⬆ Nowe wydanie” w Panelu twórcy, np. Na100procent przy System Shock 2): poprawka z samym polem „spolszczenia”;
// automat bierze z niej tylko wpisy grupy DEV-a (plik, wersja i „Co nowego” tego pliku) – reszty listy nie rusza.
// (30.12, prośba właściciela) DEV sam zmienia nazwę gry SWOJEJ grupy (baza przepuszcza pole „game”, tu sprawdzamy grupę i czy nazwa jest wolna).
// Zajęta = inna gra ma już taki adres strony albo ta sama nazwa na tej samej platformie (tak samo nazwaZajeta w index.html).
const zAdr=x=>x.osobna&&x.id?x.id:slug(x.game||"");
const nazwaZajeta=(g,n)=>{const s=slug(n);return list.some(x=>x!==g&&((!g.osobna&&zAdr(x)===s)||(slug(x.game||"")===s&&String(x.platform||"")===String(g.platform||""))))};
const nazwaOk=(g,d,n)=>!Array.isArray(d.grupy)&&!Array.isArray(d.zakres)||!!g&&wGrupieDev(g,d)&&!!slug(n)&&n.length<=150&&(slug(n)===slug(g.game||"")||!nazwaZajeta(g,n));
const grupaW=(t,d)=>Array.isArray(d.grupy)&&d.grupy.some(x=>x&&String(t||"").toLowerCase().includes(String(x).toLowerCase()));
const devSwojeSp=(g,d)=>Array.isArray(d.grupy)&&!wZakresie(g,d)&&(d.changes||[]).length>0&&(d.changes||[]).every(c=>c.field==="spolszczenia");
// Numer gry na Steamie: sam numer, link do sklepu albo kilka po przecinku. Zwraca listę numerów albo null, gdy coś jest nie tak.
const steamParse=v=>{v=String(Array.isArray(v)?v.join(","):v??"").trim();if(!v)return[];const out=[];for(const x of v.split(/[\s,;]+/)){if(!x)continue;const m=/^(\d{1,8})$/.exec(x)||/steam(?:powered|community)\.com\/(?:app|agecheck\/app)\/(\d{1,8})/i.exec(x);if(!m)return null;if(!out.includes(+m[1]))out.push(+m[1])}return out};
const steamSet=(g,ids)=>{if(ids&&ids.length)g.steam=ids.length===1?ids[0]:ids;else delete g.steam};
// Kilka spolszczeń jednej gry: pierwsze zostaje w polach wpisu, kolejne trafiają do listy „spolszczenia”. Każde ma stałe id (przyda się do ocen).
// (20.12) „Link zapasowy” (link2) – drugi adres tego samego pliku (np. OneDrive obok Megawrzuty); pusty albo taki sam jak główny = brak
const L2=(u,l)=>{u=String(u||"").trim().slice(0,500);return /^https?:\/\/\S+$/i.test(u)&&u!==String(l||"").trim()?u:""};
// (29.12) twLista = lista nicków (tablica albo tekst po przecinku); „tworcy” przy dodatkowym spolszczeniu = osoby, które je zrobiły, gdy Autor to grupa (np. Bazarowe Spolszczenia)
const twLista=v=>[...new Set((Array.isArray(v)?v:String(v||"").split(",")).map(x=>String(x||"").trim().slice(0,40)).filter(Boolean))].slice(0,30);
const spNorm=a=>{const seen=new Set();return (Array.isArray(a)?a:[]).map(s=>({id:String(s.id||""),author:String(s.author||"—").slice(0,100),link:String(s.link||"").trim(),type:TYPES.includes(s.type)?s.type:"Napisy",status:["Gotowe","W trakcie","Korekta","Beta","Testy","Premiera","Zapowiedź"].includes(s.status)?s.status:"Gotowe",prog:Math.max(0,Math.min(100,+s.prog||0)),ver:String(s.ver||"—").slice(0,40),upd:String(s.upd||"").slice(0,10),dodano:String(s.dodano||"").slice(0,10),...(s.zmiany?{zmiany:String(s.zmiany).slice(0,800),zmianyV:String(s.zmianyV||"").slice(0,30)}:{}),...(String(s.instr||"").trim()?{instr:String(s.instr).replace(/\r/g,"").trim().slice(0,3000)}:{}),...(s.paczka?{paczka:true}:{}),...(s.lnd&&String(s.lnd)===String(s.link||"").trim()?{lnd:String(s.lnd)}:{}),...(L2(s.link2,s.link)?{link2:L2(s.link2,s.link)}:{}),...(twLista(s.tworcy).length?{tworcy:twLista(s.tworcy)}:{})})).filter(s=>{if(!/^https?:\/\//i.test(s.link)||seen.has(s.link))return false;seen.add(s.link);return true})}; // (17.12) zmiany / zmianyV = „Co nowego” tego pliku (Nowe wydanie w Panelu twórcy)
// Aktualizacja = nowy numer wersji albo przejście na „Gotowe”. Uzupełnienie brakującego numeru (—) się nie liczy.
const spUpd=(o,n)=>!!(o&&n&&((o.ver&&o.ver!=="—"&&n.ver&&n.ver!=="—"&&o.ver!==n.ver)||(["W trakcie","Korekta","Beta","Testy","Zapowiedź"].includes(o.status)&&n.status==="Gotowe")));
// (28.12) Klucz linku: ta sama strona spolszczenia pod innym adresem = to samo spolszczenie (Captain Tsubasa: Rise of New Champions stało podwójnie, bo Vet ma dwa adresy projektu:
// projekt.html?id=<id> i /gra/<id>). Różnice http/https, www i ukośnik na końcu też się nie liczą. Tak samo w index.html (lnKl).
const lnKl=u=>{const v=String(u||"").trim().replace(/^https?:\/\/(www\.)?/i,"").replace(/\/+$/,""),m=/^vetspolszczenia\.pl\/(?:projekt(?:\.html)?\?id=|gra\/)([^&#?\/\s]+)/i.exec(v);return m?"vet:"+m[1].toLowerCase():v};
const spAdd=(g,d,link,day,fid)=>{const a=Array.isArray(g.spolszczenia)?g.spolszczenia:[];if(lnKl(g.link)===lnKl(link)||a.some(s=>lnKl(s.link)===lnKl(link)))return;const base=keyOf(g)+"--"+(slug(d.author||"")||"autor");let id=base,n=2;if(fid&&!a.some(s=>s.id===fid))id=fid;else while(a.some(s=>s.id===id))id=base+"-"+(n++);a.push(spNorm([{id,author:d.author,link,type:d.type,status:d.status==="W toku"?"Beta":d.status,prog:d.prog,ver:d.ver,upd:d.upd&&d.upd>day?d.upd:day,dodano:day,tworcy:d.tworcy}])[0]);g.spolszczenia=a};
// Linki, które moderator celowo zastąpił (zmiana „link”) albo usunął z listy dodatkowych spolszczeń. Stare zgłoszenie „new” tej gry
// nie dodaje ich z powrotem jako dodatkowego spolszczenia (np. Life is Strange Remastered 15.11: link .niux zamieniony na plik z R2).
// (21.12) Dodatkowe spolszczenie, które dalej jest na liście (to samo id), a tylko dostało nowy link („Nowe wydanie” DEV-a), NIE jest „zastąpione”:
// zgłoszenie „new” dodaje je pod TYM SAMYM id (potem zmiana nanosi nowy link), a gdy wpis z tym id już jest – nic nie dodaje (bez dubla starej wersji).
// Wcześniej stary link blokował zgłoszenie „new” i gdy lista była czyszczona przez starszą zmianę admina, wszystkie 3 spolszczenia System Shock 2 znikły.
const ZASTAPIONE=new Set(),ZMIENIONE=new Map();   // ZMIENIONE: stary link → id spolszczenia, które zostało na liście z nowym linkiem
for(const r of rows){if(r.kind!=="modedit")continue;const d=r.data||{};for(const c of d.changes||[]){
 if(c.field==="link"&&c.from&&String(c.to||"").trim()!==String(c.from).trim())ZASTAPIONE.add(String(c.from).trim());
 if(c.field==="spolszczenia"){let a=[],b=[];try{a=JSON.parse(c.from||"[]");b=JSON.parse(c.to||"[]")}catch{}const nowe=new Set((b||[]).map(s=>String(s.link||"").trim())),ids=new Set((b||[]).map(s=>String(s.id||"")));const gg=Array.isArray(d.grupy)?find(d.key):null,obca=gg&&!wZakresie(gg,d);for(const s of a||[]){const l=String(s.link||"").trim();if(obca&&!grupaW(s.author,d))continue;if(l&&!nowe.has(l)){if(s.id&&ids.has(String(s.id)))ZMIENIONE.set(l,String(s.id));else ZASTAPIONE.add(l)}}}}}
// (29.12) osoby przy dodatkowych spolszczeniach grup z ostatniego katalogu – zapis „Edytuj wpis” zrobiony starszą wersją strony nie ma pola „tworcy”
const SPTW=new Map();for(const g of list)for(const s of Array.isArray(g.spolszczenia)?g.spolszczenia:[])if(s&&s.link&&twLista(s.tworcy).length)SPTW.set(lnKl(s.link)+"|"+s.author,twLista(s.tworcy));
const renames=[];// [stary adres, nowy adres] z każdej zmiany nazwy gry – do przekierowań starych adresów stron gier
// (28.12) dzień zgłoszenia wg czasu polskiego: baza trzyma czas UTC, więc gra wysłana między 0:00 a 1:00 (latem 2:00) miała „dodano” z poprzedniego dnia, a „upd” z dzisiejszego = plakietka „Aktualizacja” przy nowej grze (Duke Nukem 3D)
const PLD=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw"}),dzienPL=t=>{const x=new Date(t||"");return isNaN(x)?"":PLD.format(x)};
for(const r of rows){const d=r.data||{},day=dzienPL(r.created_at);
 if(r.kind==="modedit")for(const c of d.changes||[])if(c.field==="game"&&c.from&&c.to&&nazwaOk(find(d.key),d,String(c.to).trim())){const a=slug(c.from),b=slug(String(c.to).trim());if(a&&b&&a!==b)renames.push([a,b])}
 if(r.kind==="new"){const name=String(d.game||r.game||"").trim(),link=String(d.link||"");
  const URLOK=u=>/^https?:\/\//i.test(u||""),gOf=d.pl==="of";
  const zd=/^\d{4}-\d{2}-\d{2}$/.test(String(d.zdata||""))&&String(d.zdata)<=day?String(d.zdata):"";/* (3.12) data ze źródła (np. ostatnia aktualizacja na Nexusie) – bez zalewania „Nowości” dzisiejszą datą */
  const dz=/^\d{4}-\d{2}-\d{2}$/.test(String(d.zatw||""))&&d.zatw>day?d.zatw:day;/* (28.12, właściciel: „zmień datę”) dzień ZATWIERDZENIA (dopisuje go approved_changes) – gra zatwierdzona kilka dni po zgłoszeniu jest na górze „Nowości” i ogłaszana na Discordzie */
  const nid=/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(d.id||""))?String(d.id):"";const exG=name&&find(nid||slug(name));/* nid = osobna karta tej samej gry na inną platformę (np. manhunt-2-psp) */if(exG){
   if(exG.link===link&&exG.ver===(d.ver||"—")&&exG.upd===day&&exG.dodano<day&&exG.dodano===String(r.created_at||"").slice(0,10))exG.dodano=day;/* (28.12) naprawa wpisów dodanych jeszcze z dniem UTC */
   if(URLOK(link)&&!ZASTAPIONE.has(link.trim())){const zid=ZMIENIONE.get(link.trim());if(!(zid&&(exG.spolszczenia||[]).some(s=>s.id===zid)))spAdd(exG,d,link,zd||dz,zid)}if(Array.isArray(exG.spolszczenia)&&ZASTAPIONE.has(link.trim())){exG.spolszczenia=exG.spolszczenia.filter(s=>s.link!==link.trim()||s.id!==keyOf(exG)+"--"+(slug(d.author||"")||"autor"));if(!exG.spolszczenia.length)delete exG.spolszczenia}continue}
  if(!name||(!URLOK(link)&&!gOf&&!URLOK(d.lore)&&!URLOK(d.gamereader)&&!URLOK(d.dub)))continue;
  const e={game:name,platform:d.platform||"PC",type:TYPES.includes(d.type)?d.type:"Napisy",status:(d.status==="W toku"?"Beta":d.status)||"Gotowe",prog:Math.max(0,Math.min(100,+d.prog||0)),ver:d.ver||"—",author:d.author||"—"};
  if(URLOK(link))e.link=link;if(e.link&&L2(d.link2,e.link))e.link2=L2(d.link2,e.link);if(gOf){e.pl="of";delete e.status}if(URLOK(d.lore))e.lore=d.lore;if(URLOK(d.gamereader))e.gamereader=d.gamereader;if(URLOK(d.dub)){e.dub=d.dub;if(d.dubAuthor)e.dubAuthor=String(d.dubAuthor).slice(0,100);if(DUBST.includes(d.dubStatus))e.dubStatus=d.dubStatus}if(YT(d.yt))e.yt=d.yt;if(d.ytt)e.ytt=String(d.ytt).slice(0,80);
  if(d.genre)e.genre=d.genre;if(d.premiera&&/^\d{4}-\d{2}-\d{2}$/.test(d.premiera))e.premiera=d.premiera;e.dodano=dz;if(d.img&&/^(https?:\/\/|img\/)/i.test(d.img)){const oi=r2img(String(d.img));if(oi)e.img=oi}if(d.opis)e.opis=opisCut(d.opis);{const st=steamParse(d.steam);if(st&&st.length)steamSet(e,st)}if(d.instr)e.instr=String(d.instr).trim().slice(0,3000);if(/vetspolszczenia/i.test(e.author))e.instrPaczka=1;/* 27.11: VetSpolszczenia zawsze ma instrukcję w paczce – nowe gry tej grupy dostają ptaszek same (potem można go odznaczyć) */e.upd=d.upd||day;if(zd){e.dodano=zd;e.upd=zd}
  {const tw=[];for(let x of (Array.isArray(d.tworcy)?d.tworcy:String(d.tworcy||"").split(","))){x=String(x).trim().slice(0,40);if(x&&!tw.includes(x)&&tw.length<30)tw.push(x)}if(tw.length)e.tworcy=tw}/* (3.12) twórcy i linki ze zgłoszenia (np. z Nexusa) */
  {let a=[];try{a=Array.isArray(d.linki)?d.linki:JSON.parse(d.linki||"[]")}catch{a=[]}const lk=[];for(const x of Array.isArray(a)?a:[]){const t=String(x&&x.t||"").trim().slice(0,60),u=String(x&&x.u||"").trim().slice(0,500);if(t&&/^https:\/\/\S+$/i.test(u)&&lk.length<10)lk.push({t,u})}if(lk.length)e.linki=lk}
  if(nid&&nid!==slug(name)){e.id=nid;e.osobna=true}list.push(e)}
 else if(r.kind==="edit"){const g=find(d.key);if(!g)continue;
  // (3.12) zmiana dodatkowego spolszczenia (pole „sp” = jego link): wersja / data / status / postęp / autor tylko tego wpisu, nie gry
  if(d.sp){const sp=(g.spolszczenia||[]).find(x=>x.link===d.sp);if(!sp){console.log("Zmiana dodatkowego spolszczenia pominięta (nie ma już takiego linku):",r.game);continue}
   for(const c of d.changes||[]){const v=String(c.to==null?"":c.to).trim();
    if(c.field==="ver"&&v&&v.length<=30)sp.ver=v;else if(c.field==="status"&&STATUSY_SP.includes(v))sp.status=v;else if(c.field==="author"&&v)sp.author=v.slice(0,100);
    else if(c.field==="prog"&&/^\d{1,3}$/.test(v))sp.prog=Math.min(100,+v);else if(c.field==="upd"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&v<=day)sp.upd=v}
   continue}
  const przed={ver:g.ver,status:g.status};let updR="";
  for(const c of d.changes||[]){if(c.field==="upd"){const v=String(c.to||"").trim();if(/^\d{4}-\d{2}-\d{2}$/.test(v)&&v<=day)updR=v;continue}const v=String(c.to==null?"":c.to).trim();if(c.field==="lore"||c.field==="gamereader"){if(/^https:\/\//i.test(v))g[c.field]=v;continue}/* (10.12) lektor od bota */if(!EDIT.includes(c.field))continue;
   if(c.field==="link"&&!/^https?:\/\//i.test(v))continue;if(c.field==="prog"){if(/^\d{1,3}$/.test(v))g.prog=Math.min(100,+v);continue}/* postęp jako liczba (zmiany od bota, 26.11) */if(c.field==="genre"||v)g[c.field]=v;if(c.field==="genre"&&!v)delete g.genre}
  if(day&&spUpd(przed,g))g.upd=day;if(updR)g.upd=updR}
 else if(r.kind==="modedit"){const g=find(d.key);if(!g)continue;if(Array.isArray(d.zakres)&&Array.isArray(d.grupy)&&!wSekcjiOp(g,d)&&Array.isArray(d.changes))d.changes=d.changes.filter(c=>c.field!=="author");/* (19.12) DEV+opiekun: autora zmienia tylko w grach swojej platformy */const swoje=devSwojeSp(g,d);if(!wZakresie(g,d)&&!swoje){console.log("Pominięto poprawkę spoza sekcji opiekuna:",r.game,"(",(d.zakres||[]).join(", "),")");continue}const przed={ver:g.ver,status:g.status};
  for(const c of d.changes||[]){const f=c.field,v=String(c.to==null?"":c.to).trim();
   if(f==="usun"){if(v==="1")g._usun=1;continue}
   if(f==="steam"){const st=steamParse(v);if(st)steamSet(g,st);continue}
   if(f==="instr"){if(v)g.instr=v.slice(0,3000);else delete g.instr;continue}
   if(f==="tworcy"){const tw=[];for(let x of v.split(",")){x=x.trim().slice(0,40);if(x&&!tw.includes(x)&&tw.length<30)tw.push(x)}if(tw.length)g.tworcy=tw;else delete g.tworcy;continue} // „Twórcy spolszczenia” (koniec sekcji „O grze”)
   if(f==="instrPaczka"){if(v==="1")g.instrPaczka=1;else delete g.instrPaczka;continue}
   if(f==="lnd"){if(/^https?:\/\//i.test(v))g.lnd=v;else delete g.lnd;continue} // (17.12) „Link do pobrania nie działa” = zapamiętany link; po zmianie linku znak znika (sprzątanie niżej)
   if(f==="wazne"){if(v==="1")g.wazne=1;else delete g.wazne;continue} // (1.12) „Informacje o spolszczeniu” jako ważne ostrzeżenie: czerwona ramka + pasek nad „Dostępne spolszczenia” + ⚠️ w katalogu // „Instrukcja instalacji jest w paczce ze spolszczeniem”
   if(f==="linki"){let a=[];try{a=JSON.parse(v||"[]")}catch{a=[]}const lk=[];for(const x of Array.isArray(a)?a:[]){const t=String(x&&x.t||"").trim().slice(0,60),u=String(x&&x.u||"").trim().slice(0,500);if(t&&/^https:\/\/\S+$/i.test(u)&&lk.length<10)lk.push({t,u})}if(lk.length)g.linki=lk;else delete g.linki;continue} // linki do autorów / forów
   if(f==="link2"){const u=L2(v,g.link);if(u)g.link2=u;else delete g.link2;continue} // (20.12) „Link zapasowy” głównego spolszczenia
   if(f==="okladkaPasek"){if(v==="1")g.okladkaPasek=1;else delete g.okladkaPasek;continue} // okładka ma już pasek platformy – strona nie dokłada drugiego
   if(f==="spolszczenia"&&swoje){let a=null;try{a=spNorm(JSON.parse(v||"[]"))}catch{continue}for(const o of g.spolszczenia||[]){if(!grupaW(o.author,d))continue;const s=a.find(x=>x.id===o.id&&grupaW(x.author,d));if(!s||!/^https?:\/\//i.test(s.link))continue;if(spUpd(o,s))o.upd=day;for(const k of ["link","ver"])o[k]=s[k];if(s.zmiany){o.zmiany=s.zmiany;o.zmianyV=s.zmianyV}else{delete o.zmiany;delete o.zmianyV}for(const k of ["instr","paczka","lnd","link2"]){if(s[k])o[k]=s[k];else delete o[k]}}continue}
   if(f==="spolszczenia"){let a=null;try{a=spNorm(JSON.parse(v||"[]"))}catch{continue}for(const s of a){const o=(g.spolszczenia||[]).find(x=>x.id===s.id);if(o&&spUpd(o,s))s.upd=day}if(a.length)g.spolszczenia=a;else delete g.spolszczenia;continue}
   if(f==="zmiany"){if(v)g.zmiany=v.slice(0,800);else delete g.zmiany;continue} // (15.12) „Co nowego” z „Nowego wydania” (Panel twórcy) – strona gry pokazuje przy wersji zmianyV
   if(f==="zmianyV"){if(v)g.zmianyV=v.slice(0,30);else delete g.zmianyV;continue}
   if(!["game","platform","genre","type","status","prog","ver","author","link","img","opis","upd","premiera","pl","lore","gamereader","gamereader2","gamereader2a","yt","ytt","dub","dubAuthor","dubStatus"].includes(f))continue;
   if(f==="status"){if(v){const nowy=v==="W toku"?"Beta":v;const byl=String(c.from||"").trim()||g.status||"";if(nowy==="Gotowe"&&byl&&byl!=="Gotowe")g.ukonczono=day;else if(nowy!=="Gotowe")delete g.ukonczono;g.status=nowy}continue} // ukonczono = dzień przejścia na „Gotowe” (plakietka „Ukończone” w Nowościach)
   if(f==="yt"){if(YT(v))g.yt=v;else if(!v)delete g.yt;continue}
   if(f==="ytt"){if(v)g.ytt=v.slice(0,80);else delete g.ytt;continue}
   if(f==="pl"){if(v==="of")g.pl="of";else delete g.pl;continue}
   if(f==="lore"||f==="gamereader"||f==="gamereader2"||f==="dub"){if(/^https?:\/\//i.test(v))g[f]=v;else if(!v)delete g[f];continue}
   if(f==="gamereader2a"){if(v)g.gamereader2a=v.slice(0,60);else delete g.gamereader2a;continue}   // (28.12) druga paczka GameReader + od kogo
   if(f==="dubAuthor"){if(v)g.dubAuthor=v.slice(0,100);else delete g.dubAuthor;continue}
   if(f==="dubStatus"){if(DUBST.includes(v))g.dubStatus=v;else if(!v)delete g.dubStatus;continue}
   if(f==="game"){if(!v)continue;if(!nazwaOk(g,d,v)){console.log("Pominięto zmianę nazwy od DEV-a:",g.game,"→",v);continue}if(!g.id)g.id=keyOf(g);g.game=v;continue}
   if(f==="link"){if(/^https?:\/\//i.test(v))g.link=v;else if(!v&&((d.changes||[]).some(x=>x.field==="pl"&&x.to==="of")||g.pl==="of"))delete g.link;continue}
   if(f==="img"){if(!v)delete g.img;else if(/^(https?:\/\/|img\/)/i.test(v)){const oi=r2img(v);if(oi)g.img=oi;else delete g.img}continue}
   if(f==="premiera"){if(/^\d{4}-\d{2}-\d{2}$/.test(v))g.premiera=v;else if(!v)delete g.premiera;continue}
   if(f==="genre"||f==="opis"){if(v)g[f]=f==="opis"?opisCut(v):v;else delete g[f];continue}
   if(f==="type"){if(TYPES.includes(v))g.type=v;continue}
   if(f==="prog"){g.prog=Math.max(0,Math.min(100,+v||0));continue}
   if(f==="author"||f==="ver"){g[f]=v||"—";continue} // puste pole = brak autora / wersji
   if(v)g[f]=v}
  if(day&&!(d.changes||[]).some(c=>c.field==="upd")&&spUpd(przed,g))g.upd=day;
  if(g._usun)list.splice(list.indexOf(g),1)}
 else if(r.kind==="link"){const g=find(d.key),nl=String(d.newLink||"");if(!g||!/^https?:\/\//i.test(nl))continue;if(d.sp&&d.sp!=="main"){const x=(g.spolszczenia||[]).find(o=>o.id===d.sp);if(x)x.link=nl}else g.link=nl}}
// (21.12) Dubel starej wersji: wpis z linkiem, który ZMIENIONE przypisuje innemu id obecnemu na liście – usuwamy (to ta sama paczka przed „Nowym wydaniem”).
for(const g of list){if(!Array.isArray(g.spolszczenia))continue;const ile=g.spolszczenia.length;g.spolszczenia=g.spolszczenia.filter(s=>{const zid=ZMIENIONE.get(String(s.link||"").trim());return !(zid&&zid!==s.id&&g.spolszczenia.some(x=>x.id===zid))});if(g.spolszczenia.length!==ile)console.log("Usunięto dubel starej wersji spolszczenia:",g.game);if(!g.spolszczenia.length)delete g.spolszczenia}
// (28.12) Dubel tego samego spolszczenia pod innym adresem (lnKl): zostaje główne albo pierwsze z listy.
for(const g of list){if(!Array.isArray(g.spolszczenia))continue;const ile=g.spolszczenia.length,byly=new Set(g.link?[lnKl(g.link)]:[]);g.spolszczenia=g.spolszczenia.filter(s=>{const k=lnKl(s.link);if(byly.has(k))return false;byly.add(k);return true});if(g.spolszczenia.length!==ile)console.log("Usunięto to samo spolszczenie pod drugim adresem:",g.game);if(!g.spolszczenia.length)delete g.spolszczenia}
// Podpis na stronie gry: „Ostatnia zmiana wpisu: nick · data” – ostatnia zmiana zrobiona przez człowieka
// (zgłoszenie poprawki, „Edytuj wpis”), nie przez import ani bota. Nick: user_name zgłoszenia.
// (16.11: podpisy „Autor opisu” i „Autor instrukcji” usunięte na prośbę właściciela.)
// (13.12, prośba właściciela) Bot nigdy nie jest pokazywany jako autor zmiany: zgłoszenia z data.bot albo podpisem „🤖 Bot” pomijamy,
// a stary podpis bota w pliku kasujemy (zostaje brak linijki, dopóki zmiany nie zrobi człowiek).
const jestBot=(d,nick)=>!!(d&&d.bot)||/^🤖|^bot$/i.test(String(nick||"").trim());
{const ZM=new Map();
 for(const r of rows){const d=r.data||{},nick=String(r.user_name||"").trim().slice(0,30),dzien=String(r.created_at||"").slice(0,10);
  if(!d.key||!nick)continue;
  if(jestBot(d,nick))continue; // (13.12, właściciel) zmian zrobionych przez bota nie podpisujemy na stronie
  if(r.kind==="modedit"){const g=find(d.key);if(g&&!wZakresie(g,d)&&!devSwojeSp(g,d))continue;if((d.changes||[]).some(c=>c.field!=="usun"))ZM.set(d.key,{kto:nick,dzien})}
  else if(r.kind==="edit"||r.kind==="link")ZM.set(d.key,{kto:nick,dzien})}
 // (12.12) Stare zgłoszenia są kasowane po 30 dniach (zegar zgloszenia-sprzatanie) – podpis zostaje w pliku, zmienia go tylko nowsza zmiana.
 for(const g of list){delete g.opisOd;delete g.instrOd;if(g.zmiana&&jestBot(null,g.zmiana.kto))delete g.zmiana;const z=ZM.get(keyOf(g));if(z&&!(g.zmiana&&String(g.zmiana.dzien||"")>z.dzien))g.zmiana=z}}
// Dawne adresy stron gier (po zmianie nazwy): pole „aliasy”, z którego gry.mjs robi przekierowania na obecną stronę.
{const cur=new Map(list.filter(g=>!g.osobna).map(g=>[slug(g.game||""),g])),nxt=new Map(renames);
 for(const [a,b] of renames){let t=b,n=0;while(!cur.has(t)&&nxt.has(t)&&n++<10)t=nxt.get(t);const g=cur.get(t);if(!g||cur.has(a))continue;
  const al=new Set(g.aliasy||[]);al.add(a);g.aliasy=[...al].sort()}
 for(const g of list)if(g.aliasy){const me=slug(g.game||"");g.aliasy=g.aliasy.filter(a=>a&&a!==me&&!cur.has(a));if(!g.aliasy.length)delete g.aliasy}}
for(const g of list)if(g.opis)g.opis=opisCut(g.opis);
for(const g of list){if(g.lnd&&g.lnd!==g.link)delete g.lnd;for(const x of Array.isArray(g.spolszczenia)?g.spolszczenia:[])if(x&&x.lnd&&x.lnd!==x.link)delete x.lnd} // (17.12) „Link nie działa” dotyczył starego linku – nowy link = znak znika
// dawne nazwy gatunków (np. z wcześniejszych edycji w panelu, które automat nanosi przy każdym przebiegu) -> obecne
const GENRE_ALIAS={"Survival Horror":"Horror","FPS":"Strzelanka","MMORPG":"RPG","Survival":"Akcja"};
for(const g of list)if(GENRE_ALIAS[g.genre])g.genre=GENRE_ALIAS[g.genre];
// (13.12, prośba właściciela) Twórcy gier VetSpolszczenia z ich publicznego API (/api/projects – pola „przygotowal” i „pomagali”).
// Pobieramy najwyżej co 12 h (kopia: vet-tworcy.json), dopisujemy osoby do „Twórców” gry z linkiem do ich projektu (projekt.html?id=…).
// Tylko DOPISUJEMY (nikogo nie usuwamy); nick bez emoji na końcu („Rogal 🥐” → „Rogal”). Błąd sieci = zostaje stara kopia.
{const PLIK="dane/vet-tworcy.json";let VT={t:0,p:{}};try{VT=JSON.parse(fs.readFileSync(PLIK,"utf8"))}catch(e){}
 const vetId=g=>{const m=String(g.link||"").match(/vetspolszczenia\.pl\/projekt\.html\?id=([^&#\s]+)/i);if(!m)return"";let id=m[1];try{id=decodeURIComponent(id)}catch(e){}return id.toLowerCase()};
 const nieW=new Set(VT.b||[]),brak=list.some(g=>{const id=vetId(g);return id&&!VT.p[id]&&!nieW.has(id)}),wiek=Date.now()-(VT.t||0); // nowa gra Vet spoza kopii = pobierz od razu (najwyżej co godzinę)
 if(wiek>12*3600e3||(brak&&wiek>3600e3)){try{const r=await fetch("https://vetspolszczenia.pl/api/projects",{headers:{"user-agent":"GryPoPolsku.pl-katalog/1.0 (+https://grypopolsku.pl)"},signal:AbortSignal.timeout(20000)});
   if(r.ok){const d=await r.json(),l=Array.isArray(d)?d:(d&&d.projects)||[],nick=x=>String(x&&typeof x==="object"?x.nick||"":x||"").replace(/[^\p{L}\p{N}._\-\s]+/gu,"").trim().slice(0,40),pr={};
    const lista=v=>{if(Array.isArray(v))return v;if(typeof v==="string"&&v.trim()){try{const x=JSON.parse(v);return Array.isArray(x)?x:[]}catch(e){}}return[]};
    for(const v of l){if(!v||!v.id)continue;const n=[nick(v.przygotowal),...lista(v.pomagali).map(nick)].filter(Boolean);pr[String(v.id).toLowerCase()]=[...new Set(n)]}
    if(Object.values(pr).filter(x=>x.length).length>=l.length/3){VT={t:Date.now(),p:pr,b:[...new Set(list.map(vetId).filter(id=>id&&!pr[id]))]}; // b = gry z naszego katalogu, których projektu nie ma w API (bez ponownego pytania co godzinę)
    fs.writeFileSync(PLIK,JSON.stringify(VT,null,1)+"\n");console.log("Vet – twórcy z API:",Object.keys(pr).length,"projektów")}}
   else console.log("Vet – API HTTP",r.status,"(zostaje stara kopia)")}catch(e){console.log("Vet – API niedostępne:",String(e.message||e).slice(0,80))}}
 let dop=0;for(const g of list){const id=vetId(g);if(!id)continue;
  const n=VT.p[id];if(!n||!n.length)continue;const tw=Array.isArray(g.tworcy)?g.tworcy.slice():[];const low=new Set(tw.map(x=>String(x).toLowerCase()));
  for(const x of n)if(!low.has(x.toLowerCase())&&tw.length<30){tw.push(x);low.add(x.toLowerCase());dop++}if(tw.length)g.tworcy=tw}
 if(dop)console.log("Vet – dopisani twórcy:",dop)}
// (13.12, prośba właściciela) Jedna pisownia nicku twórcy w całym katalogu (Autor, Twórcy, dodatkowe spolszczenia) – strony /tworca/ i podpisy się zgadzają.
// Tylko pewne przypadki (ta sama nazwa inną wielkością liter / spacją albo prawdziwe imię z nickiem w nawiasie). Pozostałe pary – tylko po potwierdzeniu właściciela.
const AUTOR_ALIAS={"Cuba":"Cuba z RetroFajne",/* (13.12) Dino Crisis: Autor „Cuba z RetroFajne” + Twórcy „Cuba” = ta sama osoba */"promptowy":"Promptowy","Winegar":"WinegaR","VHS":"vhs","Bartłomiej Duda (Ikskoks)":"ikskoks","ikskoks (GNU FreeDink)":"ikskoks","Twig":"twig",
 "hydefromt70s":"HydeFromT70s","aRPi":"aRPI","geras":"Geras","Cin25":"cin25","Mateu990":"mateu990","Tirey93":"tirey93","dizzy9":"Dizzy9","IronSquad":"Iron Squad",
 "kasica":"Kasica","Mapet":"mapet","StroyDecroix":"Stroy Decroix","barytas":"Barytas","MasaGratoR":"Masagrator","Mr.Blue":"Mr. Blue",
 // (13.12) pary potwierdzone przez właściciela („resztę połącz”); pisownia = ta, która jest częściej w katalogu
 "Annica":"Annica88","Piopal":"Piopal1","Pawcio":"Pawcio5021","ValthemarPL":"Valthemar","Hiko":"Hikooo","Vantoro Polish Localization":"Vantoro Polish Localizations",
 "Kuziem^'s":"Kuziem^","Raf99":"raf001","raf93278":"raf001","Robinson":"Robin","ozon":"ozonek"};
{const al=x=>{const s=String(x||""),m=s.match(/^(.*?)(\s+i inni)$/);const b=m?m[1]:s;return (AUTOR_ALIAS[b.trim()]||b)+(m?m[2]:"")};
 const alL=s=>String(s).split(/(\s*,\s*)/).map((p,i)=>i%2?p:al(p)).join("");
 for(const g of list){if(g.author)g.author=alL(g.author);if(Array.isArray(g.tworcy))g.tworcy=[...new Set(g.tworcy.map(x=>typeof x==="string"?al(x.trim()):x))];
  for(const sp of (Array.isArray(g.spolszczenia)?g.spolszczenia:[]))if(sp){if(sp.author)sp.author=alL(sp.author);if(Array.isArray(sp.tworcy))sp.tworcy=[...new Set(sp.tworcy.map(x=>al(String(x).trim())))]}}}
// (29.12, prośba właściciela) Grupa z polami „nazwa” i „domena” w dane/tworcy.json (Bazarowe Spolszczenia): spolszczenie z linkiem do strony grupy ma w „Autor” nazwę grupy
// (jak VetSpolszczenia), a osoba, która je zrobiła, przechodzi do „Twórców” (na stronie gry: „Twórca spolszczenia” na dole „Informacji o spolszczeniu”).
// Dotyczy głównych i dodatkowych spolszczeń, też nowych. Adresy (id) dodatkowych spolszczeń zostają – oceny są po id. To samo w przeglądarce: grAut w index.html.
{let TWL={};try{TWL=JSON.parse(fs.readFileSync("dane/tworcy.json","utf8"))}catch(e){}
 const GR=Object.values(TWL).filter(v=>v&&v.nazwa&&v.domena),host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return""}};let ile=0;
 const grAut=x=>{const h=host(x.link),gr=h&&GR.find(v=>v.domena===h);if(!gr)return;const au=String(x.author||"").trim(),n=gr.nazwa.toLowerCase();
  if(au!==gr.nazwa){const os=twLista(au.replace(/\s+i (inni|in\.)$/i,"")).filter(y=>y!=="—"&&y.toLowerCase()!==n),tw=twLista(os.concat(twLista(x.tworcy)));x.author=gr.nazwa;if(tw.length)x.tworcy=tw;ile++}};
 for(const g of list){grAut(g);for(const s of Array.isArray(g.spolszczenia)?g.spolszczenia:[]){if(!s)continue;grAut(s);const t=!twLista(s.tworcy).length&&SPTW.get(lnKl(s.link)+"|"+s.author);if(t)s.tworcy=t}}
 if(ile)console.log("Spolszczenia grup podpisane nazwą grupy:",ile)}
// Autor / Twórcy (zasada właściciela, 20.11): jeden twórca -> pole Autor (gdy Autor pusty lub „—”); sekcja „Twórca spolszczenia” tylko gdy wpisany ręcznie (⋯ → Informacje);
// kilku twórców -> wszyscy w Twórcach, a pusty Autor = „pierwsza osoba i inni”;
// (21.11) gdy Autor to jedna osoba (nie grupa, bez przecinka) -> „Osoba i inni”; nazwy grup zostają bez zmian.
const GRUPA_RE=/grupa|zesp[oó]ł|studio|team|squad|group|spolszczenia$|^gamesub$|^nimbostratus$|^plprojekt$|po polsku|^scummpl$|^mindstorm$|gtapolska|dykugierkuje/i;
for(const g of list){const tw=Array.isArray(g.tworcy)?g.tworcy:[];if(!tw.length)continue;const au=String(g.author||"").trim(),pusty=!au||au==="—";
 if(tw.length===1){if(pusty)g.author=tw[0]} // (22.11) jedna osoba wpisana ręcznie zostaje i pokazuje się jako „Twórca spolszczenia”
 else if(pusty)g.author=tw[0]+" i inni";
 else if(!/ i (inni|in\.)$/.test(au)&&!au.includes(",")&&!GRUPA_RE.test(au))g.author=au+" i inni"}
// (1.12) Linki autorów w „Informacje o spolszczeniu” przy wszystkich ich grach (także przyszłych) – prośba właściciela.
// Klucz = nick autora małymi literami (szukany w polu Autor i w Twórcach). Link dokładamy tylko, gdy go jeszcze nie ma.
// (13.12) Linki twórców są w tworcy.json (klucz = adres strony twórcy /tworca/<klucz>/, np. "ogrod-balamb"). Do „Informacji o spolszczeniu”
// trafiają TYLKO, gdy twórca jest jedynym autorem głównego spolszczenia gry (prośba właściciela); przy wspólnych pracach są zdejmowane.
{let TWL={};try{TWL=JSON.parse(fs.readFileSync("dane/tworcy.json","utf8"))}catch(e){}
 await pobierzStrony(URL_,KEY);   // (30.12) strony zapisane przez twórców w Panelu → dane/tworcy-strony.json (robi je potem gry.mjs)
 TWL={...Object.fromEntries(Object.entries(TWL).map(([k,v])=>["stare "+k,v])),...wczytajTworcow()};   // linki dawne i obecne
 const sl=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 const nu=u=>String(u||"").toLowerCase().replace(/#.*$/,"").replace(/^https?:\/\/(www\.)?/,"").replace(/\/+$/,"");   // (14.12) ten sam adres mimo #start, www, ukośnika na końcu
 const wszystkie=new Set();for(const v of Object.values(TWL))for(const x of (v&&v.linki)||[])if(x&&x.u)wszystkie.add(nu(x.u));
 for(const g of list){const au=String(g.author||"").trim(),tw=Array.isArray(g.tworcy)?g.tworcy.map(x=>String(x).trim()).filter(Boolean):[];
  const kto=tw.length?tw:(au&&au!=="—"?au.split(/\s*,\s*/):[]),solo=kto.length===1&&!/\s+i (inni|in\.)$/i.test(au)?sl(kto[0]):"";
  const moje=[];   // (13.12) linki twórców są teraz w karcie spolszczenia na stronie gry (gry.mjs twLinki) – tu tylko zdejmujemy stare z „Informacji”
  let L=Array.isArray(g.linki)?g.linki.filter(y=>!(y&&wszystkie.has(nu(y.u))&&!moje.some(x=>x.u===y.u))):[];
  for(const x of moje)if(!L.some(y=>y&&y.u===x.u)&&L.length<10)L.push({t:x.t,u:x.u});
  if(L.length)g.linki=L;else delete g.linki}}
// (10.12, prośba właściciela) NES i Famicom to jedna konsola → jedna platforma „NES / Famicom” (stare nazwy: „Nintendo NES”, „NES”, „Famicom”, „NES/Famicom”).
// Ten sam spis jest w index.html (PLAT_ALIAS). Osobna karta tej samej gry na „drugą” z tych platform (np. …-famicom) po połączeniu byłaby dublem –
// usuwamy ją, brakujące pola (film, wersja) przechodzą do głównego wpisu, a stary adres strony gry przekierowuje na główny (aliasy).
const PLAT_ALIAS={"nintendones":"NES / Famicom","nes":"NES / Famicom","famicom":"NES / Famicom","nintendofamicom":"NES / Famicom","nes/famicom":"NES / Famicom","nintendones/famicom":"NES / Famicom"};
const platJedna=v=>[...new Set(String(v||"").split(",").map(x=>x.trim()).filter(Boolean).map(x=>PLAT_ALIAS[x.toLowerCase().replace(/\s+/g,"").replace(/famicon/g,"famicom")]||x))].join(", ");
for(const g of list)if(g.platform)g.platform=platJedna(g.platform);
for(let i=0;i<list.length;i++){const g=list[i];if(!g.osobna||!g.id)continue;
 const m=list.find(x=>x!==g&&!x.osobna&&slug(x.game||"")===slug(g.game||"")&&x.platform===g.platform);if(!m)continue;
 for(const f of ["yt","ytt","lore","gamereader","opis","instr","steam","premiera"])if(g[f]!=null&&m[f]==null)m[f]=g[f];
 if((!m.ver||m.ver==="—")&&g.ver&&g.ver!=="—")m.ver=g.ver;
 const al=new Set(m.aliasy||[]);al.add(g.id);m.aliasy=[...al].sort();
 console.log("Połączono osobną kartę:",g.game,"(",g.id,"→",keyOf(m),")");list.splice(i--,1)}
// (19.12) dodatkowe spolszczenie z TYM SAMYM plikiem i autorem co główne albo co wcześniejsze dodatkowe = dubel (po przeniesieniu plików na pliki.*) – zostaje pierwsze (stare id: oceny, informacje)
for(const g of list){if(!Array.isArray(g.spolszczenia))continue;const byl=new Set(g.link?[g.link+"|"+String(g.author||"").toLowerCase()]:[]);const n=g.spolszczenia.filter(s=>{if(!s||!s.link)return true;const k=s.link+"|"+String(s.author||"").toLowerCase();if(byl.has(k))return false;byl.add(k);return true});if(n.length!==g.spolszczenia.length){console.log("Usunięto dubel spolszczenia:",g.game);if(n.length)g.spolszczenia=n;else delete g.spolszczenia}}
// (19.12) pliki spolszczeń przeniesione z cdn.grypopolsku.pl do osobnego bucketu pliki.grypopolsku.pl (Norton zablokował cdn = okładki też nie działały);
// stare adresy z bazy (zatwierdzone zmiany) zamieniamy przy każdym przebiegu – ścieżka w buckecie ta sama
const after=JSON.stringify(list,null,2).split("https://cdn.grypopolsku.pl/spolszczenia/").join("https://pliki.grypopolsku.pl/spolszczenia/");
if(after===before){console.log("Brak zmian");process.exit(0)}
fs.writeFileSync("spolszczenia.json",after+"\n");fs.writeFileSync("katalog-czas.json",JSON.stringify({t:CZAS})+"\n");console.log("Zaktualizowano spolszczenia.json, wpisów:",list.length);
