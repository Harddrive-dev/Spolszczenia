// Rządek „Spolszczenia na: PC · NES · …” do stopki (strona główna, Aktualności, Tawerna) – 3.12.2026.
// Te same zasady co strony platform w gry.mjs: strona powstaje dla platformy z co najmniej 5 grami, „PC Steam” liczy się jako PC.
import fs from "node:fs";
const slug=t=>String(t).toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const krotka=p=>({"Nintendo Switch":"Switch","Game Boy Advance":"GBA","Game Boy / GBC":"GBC","Nintendo NDS":"NDS","Nintendo 3DS":"3DS","Nintendo 64":"N64","NES / Famicom":"NES","PC Steam":"PC","VR PC":"VR","Meta Quest":"Quest","Java (telefony)":"Java"})[p]||p.replace(/^(Sony|Nintendo|Sega)\s+/,"");
export function stopkaPlatform(plik="spolszczenia.json"){
  try{const d=JSON.parse(fs.readFileSync(plik,"utf8")),all=Array.isArray(d)?d:(d.items||[]),m=new Map(),bylo=new Set();
    for(const g of all){if(!g||!g.game)continue;const s=g.osobna&&g.id?g.id:slug(g.game);if(!s)continue;
      for(let p of String(g.platform||"PC").split(/\s*,\s*/)){p=p.trim();if(p==="PC Steam")p="PC";if(!p||bylo.has(p+"|"+s))continue;bylo.add(p+"|"+s);m.set(p,(m.get(p)||0)+1)}}
    const l=[...m.entries()].filter(e=>e[1]>=5&&slug(krotka(e[0]))).sort((a,b)=>b[1]-a[1]).slice(0,12);
    return l.length?'<nav class="fpl" aria-label="Spolszczenia według platformy">Spolszczenia na: '+l.map(e=>'<a href="/platforma/'+slug(krotka(e[0]))+'/">'+esc(krotka(e[0]))+'</a>').join(" · ")+'</nav>':""}
  catch(e){return ""}}
