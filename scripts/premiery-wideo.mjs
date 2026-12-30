// (30.12.2026) Zwiastun gry do panelu dnia w kalendarzu premier: film z YouTube podany przy grze w IGDB (pole „y” w premiery.json).
// Bierzemy tylko zwiastuny (trailer / teaser / rozgrywka), od najnowszego; film usunięty albo z zakazem osadzania – próbujemy następny.
const PKT=[[/\b(release|launch)\b.*trailer/i,4],[/trailer/i,3],[/teaser|reveal|announce/i,2],[/gameplay/i,1]];
export const kandydaci=l=>(l||[]).filter(v=>v&&/^[A-Za-z0-9_-]{11}$/.test(v.video_id||"")).map(v=>({y:v.video_id,id:+v.id||0,p:(PKT.find(x=>x[0].test(v.name||""))||[0,0])[1]}))
  .filter(v=>v.p).sort((a,b)=>b.p-a.p||b.id-a.id).map(v=>v.y);
// Czy film da się odtworzyć na stronie: 400/401/403/404 = nie; inny kłopot (brak sieci, limit) = zakładamy, że tak
export async function dziala(y){try{const r=await fetch("https://www.youtube.com/oembed?format=json&url="+encodeURIComponent("https://www.youtube.com/watch?v="+y),{signal:AbortSignal.timeout(10000)});return ![400,401,403,404].includes(r.status)}catch(e){return true}}
// gry: [{id, videos}] → Map(id → film); po 8 naraz
export async function zwiastuny(gry,czy=dziala){const w=new Map(),kol=[...gry];
  await Promise.all(Array.from({length:8},async()=>{for(let g;g=kol.shift();)for(const y of kandydaci(g.videos).slice(0,4))if(await czy(y)){w.set(g.id,y);break}}));return w}
