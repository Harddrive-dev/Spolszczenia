// (29.12.2026) Szerokie obrazki do kalendarza premier – pomocnicze funkcje dla scripts/premiery.mjs
import zlib from "node:zlib";
// wybór szerokiego obrazka: najpierw „key art” bez logo, potem zwykła grafika, grafika z logo, szkic, na końcu zrzut ekranu
// zwraca listę kandydatów od najlepszego (premiery.mjs bierze pierwszy, który nie jest pusty – np. State of Decay 3 miał w IGDB samą czerń)
export function szerokie(g){const oc=t=>{t=String(t||"").toLowerCase();return /without logo/.test(t)?5:/logo|infographic|historical/.test(t)&&!/with logo/.test(t)?-1:/with logo/.test(t)?2:/concept/.test(t)?1:/key art/.test(t)?5:3};
  const dobry=a=>a&&a.image_id&&!a.alpha_channel&&!a.animated&&a.width>=1200&&a.width/a.height>=1.5&&a.width/a.height<=3.6;
  const A=(g.artworks||[]).filter(dobry).map((a,i)=>{const r=(a.image_type||a.artwork_type||{}).name||"";return {id:a.image_id,r:r||"grafika",o:oc(r)-i/100}}).filter(a=>a.o>0).sort((a,b)=>b.o-a.o);
  return A.slice(0,4).concat((g.screenshots||[]).filter(dobry).slice(0,2).map(s=>({id:s.image_id,r:"zrzut"})))}
// obrazek bez treści: prawie wszystkie punkty tej samej jasności (cały czarny / biały / sam napis na pustym tle)
export function pusty(P){const J=P.map(([r,g,b])=>Math.round((r*3+g*6+b)/10)).sort((a,b)=>a-b);return !J.length||J[Math.floor(J.length*.95)]-J[Math.floor(J.length*.05)]<10}
// główny (najbardziej nasycony z częstych) kolor obrazka – z miniatury PNG 90×90, bez dodatkowych bibliotek
export function pngPiksele(b){let p=8,w=0,h=0,bd=0,ct=0,pal=null;const id=[];
  while(p<b.length){const n=b.readUInt32BE(p),t=b.toString("latin1",p+4,p+8),d=b.subarray(p+8,p+8+n);if(t==="IHDR"){w=d.readUInt32BE(0);h=d.readUInt32BE(4);bd=d[8];ct=d[9];if(d[12])throw new Error("PNG z przeplotem")}else if(t==="PLTE")pal=d;else if(t==="IDAT")id.push(d);else if(t==="IEND")break;p+=12+n}
  const kan={0:1,2:3,3:1,4:2,6:4}[ct];if(!kan||bd>8)throw new Error("nieznany PNG "+ct+"/"+bd);
  const r=zlib.inflateSync(Buffer.concat(id)),bp=Math.max(1,kan*bd>>3),ln=Math.ceil(w*kan*bd/8),o=[];let pr=Buffer.alloc(ln);
  for(let y=0;y<h;y++){const f=r[y*(ln+1)],c=Buffer.from(r.subarray(y*(ln+1)+1,(y+1)*(ln+1)));
    for(let i=0;i<ln;i++){const a=i>=bp?c[i-bp]:0,u=pr[i],ul=i>=bp?pr[i-bp]:0;let v=0;if(f===1)v=a;else if(f===2)v=u;else if(f===3)v=a+u>>1;else if(f===4){const q=a+u-ul,pa=Math.abs(q-a),pb=Math.abs(q-u),pc=Math.abs(q-ul);v=pa<=pb&&pa<=pc?a:pb<=pc?u:ul}c[i]=c[i]+v&255}
    pr=c;for(let x=0;x<w;x++){if(ct===3||bd<8){const v=c[x*bd>>3]>>8-bd-(x*bd&7)&(1<<bd)-1;if(ct===3)o.push([pal[v*3],pal[v*3+1],pal[v*3+2]]);else{const s=v*255/((1<<bd)-1);o.push([s,s,s])}}else if(kan<3)o.push([c[x*kan],c[x*kan],c[x*kan]]);else o.push([c[x*kan],c[x*kan+1],c[x*kan+2]])}}
  return o}
export function glownyKolor(P){const K=new Map();for(const [r,g,b] of P){const mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx<28)continue;const s=mx?(mx-mn)/mx:0,k=(r>>5)+","+(g>>5)+","+(b>>5),x=K.get(k)||[0,0,0,0,0];x[0]+=r;x[1]+=g;x[2]+=b;x[3]++;x[4]+=.02+s*s*Math.min(1,mx/140);K.set(k,x)}
  const m=[...K.values()].sort((a,b)=>b[4]-a[4])[0];return m?"#"+[0,1,2].map(i=>Math.round(m[i]/m[3]).toString(16).padStart(2,"0")).join(""):"#3a312a"}
// null = obrazek pusty, "" = nie udało się sprawdzić
export async function kolor(id){try{const r=await fetch("https://images.igdb.com/igdb/image/upload/t_thumb/"+id+".png");if(!r.ok)return "";const P=pngPiksele(Buffer.from(await r.arrayBuffer()));return pusty(P)?null:glownyKolor(P)}catch(e){return ""}}
