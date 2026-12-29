// (29.12.2026) Gatunek gry po polsku (nazwy jak w katalogu) z danych IGDB – wspólne dla premiery.mjs (kalendarz) i zwiastuny.mjs.
// Pierwszy pasujący gatunek albo motyw wygrywa; brak = pusty tekst (nie zgadujemy).
const GAT=[["Role-playing (RPG)","RPG"],["Horror","Horror"],["Shooter","Strzelanka"],["Fighting","Bijatyka"],["Racing","Wyścigi"],["Sport","Sportowa"],["Real Time Strategy (RTS)","Strategia"],["Turn-based strategy (TBS)","Strategia"],["Tactical","Strategia"],["MOBA","Strategia"],
  ["Platform","Platformówka"],["Simulator","Symulacja"],["Strategy","Strategia"],["Visual Novel","Visual novel"],["Card & Board Game","Karciana / planszowa"],["Music","Muzyczna"],["Puzzle","Logiczna"],["Hack and slash/Beat 'em up","Akcja"],["Point-and-click","Przygodowa"],["Action","Akcja"],["Adventure","Przygodowa"],["Arcade","Zręcznościowa"]];
const GAT_R={"Metro 2039":"Strzelanka"}; // wszystkie części Metro są w katalogu jako strzelanki
export const gatunek=g=>{if(GAT_R[g.name])return GAT_R[g.name];const m=new Set([...(g.genres||[]),...(g.themes||[])].map(x=>x&&x.name));const w=GAT.find(x=>m.has(x[0]));return w?w[1]:""};
const norm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"");
// Gra o DOKŁADNIE tej nazwie wśród wyników szukania → {gat, h: ile osób czeka w IGDB}. Kilka gier o tej samej nazwie: bierzemy nową
// (wychodzi, niedawno wyszła albo bez daty); gdy dalej jest ich kilka i różnią się gatunkiem – gatunek pusty
export function poNazwie(nazwa,wyniki,teraz=Date.now()){
  let l=(wyniki||[]).filter(g=>g&&norm(g.name)===norm(nazwa)&&norm(nazwa));
  const nowe=l.filter(g=>!g.first_release_date||g.first_release_date*1000>teraz-400*864e5);if(l.length>1&&nowe.length)l=nowe;
  const w=[...new Set(l.map(gatunek).filter(Boolean))];return {gat:w.length===1?w[0]:"",h:Math.max(0,...nowe.map(g=>g.hypes||0))}}
// Uzupełnia pola gat i h (ile osób czeka; tylko gdy > 0) w liście zwiastunów (tylko tam, gdzie gat jeszcze nie ma; najwyżej „ile” na przebieg). Błąd IGDB = próba w następnym przebiegu
export async function uzupelnijGatunki(lista,ile=60){
  const ID=process.env.IGDB_CLIENT_ID,SEC=process.env.IGDB_CLIENT_SECRET,bez=lista.filter(z=>z.gat===undefined);
  if(!bez.length||!ID||!SEC)return 0;
  const pam=new Map(lista.filter(z=>z.gat!==undefined&&!z.film).map(z=>[norm(z.g),{gat:z.gat,h:z.h||0}]));let n=0;
  try{
    const tr=await fetch("https://id.twitch.tv/oauth2/token?client_id="+encodeURIComponent(ID)+"&client_secret="+encodeURIComponent(SEC)+"&grant_type=client_credentials",{method:"POST",signal:AbortSignal.timeout(20000)});
    if(!tr.ok)throw new Error("Twitch token "+tr.status);
    const tok=(await tr.json()).access_token;
    for(const z of bez){const k=norm(z.g);
      if(!pam.has(k)){if(n>=ile)break;n++;
        const r=await fetch("https://api.igdb.com/v4/games",{method:"POST",signal:AbortSignal.timeout(20000),headers:{"Client-ID":ID,Authorization:"Bearer "+tok,Accept:"application/json"},
          body:'search "'+String(z.g).replace(/["\\;]/g," ")+'"; fields name,first_release_date,hypes,genres.name,themes.name; limit 20;'});
        if(!r.ok)throw new Error("IGDB "+r.status);
        pam.set(k,poNazwie(z.g,await r.json()));await new Promise(r=>setTimeout(r,270))}   // limit IGDB: 4 zapytania na sekundę
      const w=pam.get(k);z.gat=w.gat;if(w.h)z.h=w.h}
  }catch(e){console.log("⚠ Gatunki zwiastunów:",e.message)}
  const m=lista.filter(z=>z.gat).length;console.log("Gatunki zwiastunów: sprawdzone teraz",n+", z gatunkiem",m,"z",lista.length);return n}
