// Łączy wpisy z Aktualności z grami z katalogu: bierze gry, do których prowadzą linki w treści wpisu (gryWpisu),
// a gdy w treści nie ma żadnego linku do gry – szuka nazwy gry w tytule (gryWTytule).
// Używane przez news.mjs (ramka „Gra z tego wpisu”) i gry.mjs (sekcja „Wiadomości o tej grze”).
export const slug=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

// Adres strony gry (ten sam co w gry.mjs): dwie gry o tej samej nazwie na różnych platformach mają różne adresy (pole id).
export const pslug=g=>g&&g.osobna&&g.id?g.id:slug(g&&g.game||"");

// Liczby rzymskie jako osobne słowa (II–XX) -> arabskie, np. „grand-theft-auto-vi” = „grand-theft-auto-6”.
const RZ={ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10,xi:11,xii:12,xiii:13,xiv:14,xv:15,xvi:16,xvii:17,xviii:18,xix:19,xx:20};
const arab=s=>s.split("-").map(w=>RZ[w]?String(RZ[w]):w).join("-");

// Nazwy, pod którymi gra może wystąpić w tytule: pełna nazwa (z liczbą arabską) oraz skrót
// z pierwszych liter + numer, gdy nazwa ma co najmniej 3 słowa i kończy się numerem
// (np. „Grand Theft Auto VI” -> „gta-6”, „Red Dead Redemption 2” -> „rdr-2”).
function nazwy(game){
  const s=arab(slug(game)),out=[s];
  // Wersja demo („Exodus - Demo”) łączy się też z newsami o samej grze („Exodus z darmowym demem…”).
  const bez=s.replace(/-(demo|prolog|prologue)$/,"");if(bez!==s&&bez)out.push(bez);
  let w=s.split("-");if(w[0]==="the"&&w.length>3)w=w.slice(1);
  const nr=w[w.length-1],slowa=w.slice(0,-1);
  if(/^\d+$/.test(nr)&&slowa.length>=3&&slowa.every(x=>/^[a-z]/.test(x)))out.push(slowa.map(x=>x[0]).join("")+"-"+nr);
  return out;
}

// Zwraca do 3 gier, których nazwa występuje w tytule (całymi słowami).
// Jednowyrazowe nazwy muszą mieć co najmniej 5 znaków, a krótsze dopasowania
// zawarte w dłuższym (np. „World of Warcraft” w „World of Warcraft: Forever”) są pomijane.
export function gryWTytule(title,list){
  const t="-"+arab(slug(title))+"-",found=[];
  for(const g of list){
    if(!g||!g.game)continue;const n=nazwy(g.game).filter(x=>x.includes("-")||x.length>=5),a=n[0];if(!a)continue;
    // s = adres strony gry (klucz w powiazania.json, tak jak szuka go gry.mjs), a = wersja z liczbą arabską do porównań
    if(n.some(x=>t.includes("-"+x+"-")))found.push({s:pslug(g),a,g});
  }
  // ta sama nazwa na kilku platformach = jedna gra: najpierw główny wpis (bez osobnego adresu)
  const uniq=[...new Map(found.sort((x,y)=>(x.g.osobna?0:1)-(y.g.osobna?0:1)).map(x=>[x.a,x])).values()];
  return uniq.filter(x=>!uniq.some(y=>y!==x&&y.a.length>x.a.length&&("-"+y.a+"-").includes("-"+x.a+"-"))).slice(0,3);
}

// (1.01.2027, zgłoszenie Na100procent) Gry, których dotyczy wpis – ramka „Gra z tego wpisu” i „Wiadomości o tej grze”.
// Dobieranie po samym tytule myliło wydania („Prince of Persia” z NES-a zamiast wersji z 1989 r., „Grand Theft Auto 2” zamiast GTA 2: DRE,
// „Unreal” przy „Unreal Engine 5”). Linki w treści wstawia autor wpisu, więc prowadzą do właściwego wydania. Liczą się:
//  1) gry z linków, o których mówi też tytuł (cała nazwa albo jej część, np. „GTA 2” z „GTA 2: Definitive Retro Edition”),
//  2) we wpisach o spolszczeniach także gry wypisane na liście – link na początku punktu („- [Revenant](…)”).
// Link wspomniany w zwykłym zdaniu („inne projekty autora…”) ramki nie robi.
const O_SPOLSZCZENIACH=new Set(["Nowe spolszczenie","Aktualizacja","Podsumowanie"]);
const O_NOWEJ_GRZE=new Set(["Zapowiedź","Plotka","Wydarzenie","Ogłoszenie"]);   // tu sama część nazwy („Batman: Arkham…”) to zwykle inna gra z tej samej serii
const OGOLNE=new Set(["remastered","remake","steam","switch","android","edition","deluxe","ultimate","complete","bundle","online","polish"]);
const MAX_GIER=8;
function czesci(game,wydania){
  let n=String(game).split(/\s*[:–—(),\/+]\s*|\s+-\s+/).map(x=>arab(slug(x)));
  if(wydania)n=n.concat(n.map(x=>x.replace(/-(remastered|remake|repop)(-collection)?$/,"")));   // „Lollipop Chainsaw RePOP” = „Lollipop Chainsaw”
  return n.filter(x=>!OGOLNE.has(x)&&(x.includes("-")||x.length>=5));
}
export function gryWpisu(r,list){
  const adr=new Map();
  for(const g of list)if(g&&g.game)for(const a of g.aliasy||[])adr.set(a,g);   // dawne adresy gier (po zmianie nazwy)
  for(const g of list)if(g&&g.game)adr.set(pslug(g),g);
  const gry=new Map(),spl=O_SPOLSZCZENIACH.has(r.category);
  for(const w of String(r.body||"").split("\n"))for(const m of w.matchAll(/\]\((?:https?:\/\/(?:www\.)?grypopolsku\.pl)?\/gra\/([a-z0-9-]+)\/?(?:[?#][^)\s]*)?\)/g)){
    const g=adr.get(m[1]);if(!g)continue;
    const s=pslug(g),punkt=spl&&/^\s*-\s+(?:\*\*)?\[[^\]]*$/.test(w.slice(0,m.index));
    const x=gry.get(s);if(x)x.punkt=x.punkt||punkt;else gry.set(s,{s,g,punkt});
  }
  if(!gry.size)return gryWTytule(r.title,list);
  const t="-"+arab(slug(r.title))+"-",wsz=[...gry.values()];
  for(const x of wsz){   // n = najdłuższa nazwa tej gry, która jest w tytule
    x.n=[...nazwy(x.g.game).filter(y=>y.length>=3),...(O_NOWEJ_GRZE.has(r.category)?[]:czesci(x.g.game,spl))].filter(y=>t.includes("-"+y+"-")).sort((a,b)=>b.length-a.length)[0]||"";
  }
  // „Yakuza” z „Yakuza: Like a Dragon” nie liczy się, gdy tytuł mówi o „Yakuza 6” (jak w gryWTytule)
  const wTyt=wsz.filter(x=>x.n&&!wsz.some(y=>y.n.length>x.n.length&&("-"+y.n+"-").includes("-"+x.n+"-"))).sort((a,b)=>t.indexOf("-"+a.n+"-")-t.indexOf("-"+b.n+"-"));
  const pkt=wsz.filter(x=>x.punkt&&!wTyt.includes(x));
  // długie podsumowania (kilkadziesiąt gier na liście) – tylko gry z tytułu
  return (wTyt.length+pkt.length>MAX_GIER?wTyt:wTyt.concat(pkt)).slice(0,MAX_GIER).map(({s,g})=>({s,g}));
}
