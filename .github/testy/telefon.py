# (19.12) TEST TELEFONU – czy strony dobrze wyglądają na wąskim ekranie (prośba właściciela: „skrypt, co by sprawdzał, jak strona wygląda na telefonie”).
# Każda strona na telefonie (domyślnie 360 i 412 px, dotyk) z atrapą bazy (stub.js, bez prawdziwych danych; katalog = prawdziwy spolszczenia.json).
# Sprawdza:
#   1) STRONA SZERSZA NIŻ EKRAN – da się przewinąć w bok (scrollWidth > szerokość),
#   2) WYSTAJE – element wychodzi za prawą/lewą krawędź ekranu (i nie jest w przewijanym / przyciętym pojemniku),
#   3) WYLEWA SIĘ – tekst wychodzi poza swoją ramkę / kafelek (np. autor za krawędzią karty),
#   4) NACHODZI – dwa napisy leżą na sobie (np. „5/5” na nazwie autora).
# Przycięte napisy (…) i przewijane paski są w porządku – liczy się tylko to, co naprawdę widać.
# Użycie: python3 telefon.py [--port 8770] [--szer 360,412] [--zrzuty KATALOG] [adresy...]   Wynik: kod 1, gdy coś znalazł.
import asyncio, sys, json, os, time, re
from playwright.async_api import async_playwright
TU=os.path.dirname(os.path.abspath(__file__))
STUB=open(os.path.join(TU,"stub.js")).read()
arg=sys.argv[1:]
def opt(n,d):
  if n in arg:i=arg.index(n);v=arg[i+1];del arg[i:i+2];return v
  return d
NOWY=opt("--nowy","0")=="1"   # (24.12) --nowy 1 = ukryty podgląd nowego wyglądu (nowy.css)
PORT=int(opt("--port","8770")); SZER=[int(x) for x in opt("--szer","360,412").split(",")]; ZRZ=opt("--zrzuty","")
GTA="gta-1-definitive-retro-edition-gta-1-london-69-london-61"
PAGES=arg or ["/","/#/profil","/#/ulubione","/#/steam","/#/pulpit","/#/zgloszenia","/#/ranking","/#/glosowanie","/#/konto","/#/nowosci","/#/panel","/#/dodaj",
  "/#/oceny","/#/ostatnie-komentarze","/#/profil/harddrive","/#/profil/harddrive/komentarze","/#/profil/wiadomosci","/#/profil/powiadomienia","/#/moderatorzy","/#/linki","/#/statystyki",
  "/tawerna/","/tawerna/d/darmowe-gry/","/tawerna/?w=57","/tawerna/?widok=na-czasie","/tawerna/?projekty=w-trakcie","/tawerna/?projekty=ukonczone","/tawerna/?w=202","/aktualnosci/","/aktualnosci/#premiery","/aktualnosci/#premiery-kalendarz","/aktualnosci/back-4-blood-2-wycieklo-przez-steamdb-tuz-przed-the-game-awards/",
  "/gra/","/gra/grand-theft-auto1-definitive-retro-edition-gta-1-london-69-london-61/","/gra/007-first-light/","/platforma/psp/","/okazje/"]
# dane z atrapy: oceny i ranking z długimi nazwami gier i autorów (najgorszy przypadek na wąskim ekranie)
RPCD=("window.__RPCD={oceny_ostatnie:function(){try{var L=(typeof items!=='undefined'?items:[]).filter(function(g){return /Na100|VetSp/.test(g.author||'')}).slice(0,6);"
  "return L.map(function(g,i){return {gra:keyOf(g),sp:'main',ocena:5-(i%2),kiedy:new Date(Date.now()-(i+1)*3600e3*5).toISOString()}})}catch(e){return []}},"
  "ranking:[{miejsce:1,user_id:'u3',nick:'BardzoDlugiNickGracza123',punkty:12345,poziom:12},{miejsce:2,user_id:'u1',ja:true,nick:'Harddrive',punkty:108,poziom:3},{miejsce:10,user_id:'u4',nick:'kokos324',punkty:99,poziom:3}]};")
FROM={"tawerna_dzialy":[{"slug":"darmowe-gry","nazwa":"Darmowe gry","ikona":"🎁","kolejnosc":1},{"slug":"sprzet","nazwa":"Sprzęt i ustawienia","ikona":"🖥️","kolejnosc":2}]}
def wpis(i,**k):
  w={"id":i,"rodzaj":"pytanie","gra":"call-of-duty-3","tytul":"Wpis testowy %d z dość długim tytułem, żeby sprawdzić łamanie"%i,"tresc":"Treść wpisu testowego.\n\nDruga linijka z linkiem https://www.przyklad-bardzo-dlugi-adres.pl/sciezka/do/strony/ktora/sie/nie/miesci",
     "author":"Tester","user_id":"u2","rola":None,"created_at":"2026-12-16T17:00:00Z","ostatnia_akt":"2026-12-16T17:00:00Z","odpowiedzi":0,"glosy":1};w.update(k);return w
ONE={"/tawerna/?w=57":wpis(57,rodzaj="projekt",gra=GTA,author="Na100procent",rola="dev",przypiety=True,tytul="GTA 1 Definitive Retro Edition PL – instalacja")}
# (22.12) projekty twórców: lista (RPC tawerna_projekty) i karta projektu spoza katalogu
def pjw(i,n,a,**p):
  return {"id":i,"user_id":"u%d"%i,"author":a,"rola":None,"ranga":None,"gra":None,"tytul":n+" PL – projekt spolszczenia","odpowiedzi":12,"bledy":3,"created_at":"2026-12-10T10:00:00Z","kiedy":"2026-12-%02dT10:00:00Z"%(i%20+1),
    "pj":dict({"etap":"trakcie","proc":60,"wer":"","link":"","nazwa":n,"plat":"PC","co":["napisy","dubbing","grafiki"],"zm":"2026-12-10T10:00:00Z"},**p)}
PJL=[pjw(201,"Bardzo długa nazwa gry spoza katalogu: Definitive Edition Remastered","BardzoDlugiNickGracza123",plat="Game Boy Advance"),pjw(202,"Nocna Zmiana","PixelMaciek",etap="testy",wer="0.8.1 beta",link="https://mega.nz/a"),
  pjw(203,"Port Widmo","Zosia",etap="gotowe",proc=100,wer="1.1",link="https://drive.google.com/a")]+[pjw(210+i,"Projekt %d"%i,"Gracz%d"%i,proc=i*9) for i in range(8)]
ONE["/tawerna/?w=202"]=dict(PJL[1],rodzaj="projekt",tresc="Opis projektu testowego.",glosy=1,ostatnia_akt="2026-12-16T17:00:00Z")
POP=json.dumps({"t":int(time.time()*1000),"d1":[],"d7":[{"gra":"007-first-light","n":"Gra z bardzo długą nazwą numer %d"%i,"pob":10-i,"wej":5,"wynik":40-i,"img":"","pl":"PC"} for i in range(10)]})
def init(path):
  return (("localStorage.setItem('wyg2','1');" if NOWY else "")+"window.__OPOZ=0;localStorage.setItem('steam.tip','1');localStorage.setItem('sb-qbozpokxgtspwdxvbevv-auth-token','{}');"
    "if(!localStorage.getItem('ja.c'))localStorage.setItem('ja.c',JSON.stringify({id:'u1',r:'admin'}));"
    "window.__FROM="+json.dumps(FROM)+";window.__ONE="+json.dumps(dict({"profiles":{"nick":"Harddrive","nick_changed_at":None,"nick_prompted":True}},**({"tawerna_wpisy":ONE[path]} if path in ONE else {})))+";"+RPCD+"window.__RPCD.tawerna_projekty="+json.dumps(PJL)+";")
# sprawdzenie w przeglądarce
CHECK=r"""()=>{
const W=innerWidth,out={szer:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),W:W,wystaje:[],wylewa:[],nachodzi:[]};
const C=new Map(),cs=e=>{let c=C.get(e);if(!c){c=getComputedStyle(e);C.set(e,c)}return c};
const opis=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className=='string'&&e.className.trim()?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'');
const sc=e=>{let p=[],n=e;for(let i=0;n&&n!==document.body&&i<3;i++,n=n.parentElement)p.unshift(opis(n));return p.join(' > ')};
const tx=e=>(e.innerText||e.textContent||'').replace(/\s+/g,' ').trim().slice(0,45);
const POMIN='#twtk,.twtk,[aria-hidden="true"],.sr-only,.vh,template,script,style,noscript';
const OVL='[role="dialog"],.stip,.stipx';   // okienka nad treścią (np. „Nowość: Twoje gry ze Steam”) mogą zasłaniać napisy, ale nie mogą wystawać za ekran
const vis=e=>e.checkVisibility?e.checkVisibility({opacityProperty:true,visibilityProperty:true}):!!e.getClientRects().length;
function klip(e,wl){let r={l:-1e9,t:-1e9,r:1e9,b:1e9},fx=false;for(let n=wl?e:e.parentElement;n&&n!==document.documentElement;n=n.parentElement){const c=cs(n);
  if(c.position==='fixed'||c.position==='sticky')fx=true;
  const ox=c.overflowX!=='visible',oy=c.overflowY!=='visible';if(ox||oy){const q=n.getBoundingClientRect();if(ox){r.l=Math.max(r.l,q.left);r.r=Math.min(r.r,q.right)}if(oy){r.t=Math.max(r.t,q.top);r.b=Math.min(r.b,q.bottom)}}}return {r:r,fx:fx}}
const tnij=(a,k)=>({l:Math.max(a.left,k.l),t:Math.max(a.top,k.t),r:Math.min(a.right,k.r),b:Math.min(a.bottom,k.b)});
// 2) elementy za krawędzią ekranu (najbardziej zewnętrzne)
const zgl=new Set();let n=0;
for(const e of document.body.querySelectorAll('*')){if(++n>8000)break;if(e.closest(POMIN)||!vis(e))continue;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;
  const k=klip(e,false),v=tnij(r,k.r);if(v.r-v.l<1||v.b-v.t<1)continue;
  if(v.r>W+1||v.l<-1){let p=e.parentElement,juz=false;while(p){if(zgl.has(p)){juz=true;break}p=p.parentElement}zgl.add(e);if(!juz)out.wystaje.push({gdzie:sc(e),tekst:tx(e),o:Math.round(Math.max(v.r-W,-v.l))})}}
// 3) i 4) napisy
const T=[],wk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let t;
while((t=wk.nextNode())&&T.length<6000){if(!t.nodeValue.trim())continue;const p=t.parentElement;if(!p||p.closest(POMIN)||!vis(p))continue;
  const k=klip(p,true);if(k.fx)continue;const rg=document.createRange();rg.selectNodeContents(t);
  // ramka napisu = najbliższy element z obramowaniem albo tłem
  let box=null;for(let q=p;q&&q!==document.body;q=q.parentElement){const c=cs(q);if((parseFloat(c.borderRightWidth)>0&&c.borderRightStyle!=='none')||(c.backgroundColor&&!/rgba\(.*,\s*0\)$|transparent/.test(c.backgroundColor))||c.backgroundImage!=='none'){box=q;break}}
  for(const a of rg.getClientRects()){const v=tnij(a,k.r);if(v.r-v.l<2||v.b-v.t<2)continue;
    if(!p.closest(OVL))T.push({p:p,v:v,s:t.nodeValue.trim().slice(0,30)});
    if(box&&box!==p){const q=box.getBoundingClientRect();if(v.r>q.right+2||v.l<q.left-2){out.wylewa.push({gdzie:sc(p),tekst:t.nodeValue.trim().slice(0,40),ramka:opis(box),o:Math.round(Math.max(v.r-q.right,q.left-v.l))})}}}}
T.sort((a,b)=>a.v.t-b.v.t);
for(let i=0;i<T.length;i++){const a=T[i];for(let j=i+1;j<T.length;j++){const b=T[j];if(b.v.t>=a.v.b)break;if(a.p===b.p||a.p.contains(b.p)||b.p.contains(a.p))continue;
  const w=Math.min(a.v.r,b.v.r)-Math.max(a.v.l,b.v.l),h=Math.min(a.v.b,b.v.b)-Math.max(a.v.t,b.v.t);if(w<=2||h<=2)continue;
  const ma=Math.min((a.v.r-a.v.l)*(a.v.b-a.v.t),(b.v.r-b.v.l)*(b.v.b-b.v.t));if(w*h<Math.max(20,ma*0.2))continue;
  out.nachodzi.push({a:a.s,b:b.s,gdzie:sc(a.p)+'  ↔  '+sc(b.p)})}}
const uniq=(L,f)=>{const s=new Set();return L.filter(x=>{const k=f(x);if(s.has(k))return false;s.add(k);return true})};
out.wystaje=uniq(out.wystaje,x=>x.gdzie);out.wylewa=uniq(out.wylewa,x=>x.gdzie);out.nachodzi=uniq(out.nachodzi,x=>x.gdzie);return out}"""
async def main():
  zle=[];wyn=[]
  async with async_playwright() as p:
    ch=next((c for c in ["/usr/bin/google-chrome","/opt/pw-browsers/chromium"] if os.path.exists(c)),None)
    b=await (p.chromium.launch(executable_path=ch,args=["--no-sandbox"]) if ch else p.chromium.launch())
    for W in SZER:
      for path in PAGES:
        ctx=await b.new_context(viewport={"width":W,"height":800},is_mobile=True,has_touch=True,device_scale_factor=2 if ZRZ else 1)
        pg=await ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:150]))
        async def stub(r): await r.fulfill(body=STUB,content_type="application/javascript")
        await pg.route("**/supabase-js*/**",stub)
        for u in ["**/cdn.grypopolsku.pl/**","**/pliki.grypopolsku.pl/**","**/gc.zgo.at/**","**/*.goatcounter.com/**","**/images.igdb.com/**","**/i.ytimg.com/**","**/www.youtube*.com/**","**/challenges.cloudflare.com/**"]:await pg.route(u,lambda r:r.abort())
        await pg.route("**/statystyki.grypopolsku.pl/**",lambda r:r.fulfill(body=POP,content_type="application/json") if "popularne" in r.request.url else r.abort())
        await pg.add_init_script(init(path))
        try:
          await pg.goto("http://localhost:%d%s"%(PORT,path),wait_until="domcontentloaded");await pg.wait_for_timeout(3500)
          # przewinięcie do końca i z powrotem (strony gier doczytują rozmowy przy przewijaniu)
          await pg.evaluate("async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)}");await pg.wait_for_timeout(1200)
          r=await pg.evaluate(CHECK)
          if ZRZ:   # zrzut całej strony (najwyżej 6000 px wysokości) – do obejrzenia
            os.makedirs(ZRZ,exist_ok=True);nm=re.sub(r"[^a-z0-9]+","-",path.lower()).strip("-") or "glowna"
            h=min(6000,await pg.evaluate("document.documentElement.scrollHeight"))
            try:await pg.screenshot(path=os.path.join(ZRZ,"%d-%s.jpg"%(W,nm[:60])),clip={"x":0,"y":0,"width":W,"height":h},full_page=True,quality=70,type="jpeg")
            except Exception as e:print("    (zrzut się nie udał:",str(e)[:80]+")")
        except Exception as e:
          r={"szer":0,"W":W,"wystaje":[],"wylewa":[],"nachodzi":[]};errs.append("test: "+str(e)[:150])
        bl=[]
        if r["szer"]>W+1:bl.append("strona szersza niż ekran: %d px zamiast %d (da się przewinąć w bok)"%(r["szer"],W))
        for x in r["wystaje"][:6]:bl.append("wystaje za ekran o %d px: %s  „%s”"%(x["o"],x["gdzie"],x["tekst"]))
        for x in r["wylewa"][:6]:bl.append("napis wychodzi poza ramkę (%s) o %d px: %s  „%s”"%(x["ramka"],x["o"],x["gdzie"],x["tekst"]))
        for x in r["nachodzi"][:6]:bl.append("napisy na sobie: „%s” ↔ „%s”   (%s)"%(x["a"],x["b"],x["gdzie"]))
        ile=(r["szer"]>W+1)+len(r["wystaje"])+len(r["wylewa"])+len(r["nachodzi"])+sum(e.startswith("test: ") for e in errs)   # (24.12) strona się nie otworzyła = błąd, nie „OK”
        wyn.append((path,W,ile,errs[:2]))
        print(("✓" if not ile else "✗"),f"{path} ({W}px)"+(f" – {ile} problem(y)" if ile else "")+(f"  BŁĘDY JS: {errs[:2]}" if errs else ""),flush=True)
        for x in bl:print("    -",x,flush=True)
        if ile:
          zle.append((path,W,ile))
          # (20.12) adnotacja na GitHubie – czyta ją strażnik na VPS i pisze na #alerty
          if os.environ.get("GITHUB_ACTIONS"):print("::error title=Telefon %s (%d px)::%s"%(path,W," · ".join(bl[:3]).replace("\n"," ")[:400]),flush=True)
        await ctx.close()
    await b.close()
  s=os.environ.get("GITHUB_STEP_SUMMARY")
  if s:
    with open(s,"a") as f:
      f.write("## Test telefonu\n\n"+("**WSZYSTKO OK ✓**" if not zle else "**DO POPRAWY: %d**"%len(zle))+"\n\n| Strona | Szer. | Problemy |\n|---|---|---|\n")
      for a,W,i,e in wyn:f.write(f"| `{a}` | {W} | {'✓' if not i else '✗ %d'%i}{' · błąd JS' if e else ''} |\n")
  print("\nWYNIK:","WSZYSTKO OK ✓" if not zle else "DO POPRAWY %d ✗: "%len(zle)+", ".join("%s (%dpx)"%z[:2] for z in zle))
  sys.exit(1 if zle else 0)
asyncio.run(main())
