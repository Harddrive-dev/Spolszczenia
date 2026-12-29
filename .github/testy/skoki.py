# (16.12) TEST SKOKÓW – uruchamiany przez automat (.github/workflows/test-skokow.yml) przy każdym wgraniu zmian w wyglądzie.
# Każda strona: 1. wejście (pamięć przeglądarki się zapełnia), potem ODŚWIEŻENIE z opóźnioną bazą (1,5 s) i wolnym katalogiem
# (spolszczenia.json +1 s: przychodzi przed bazą, jak na żywo) – mierzy przesunięcia układu (CLS) jak na żywo po F5. Atrapa bazy: stub.js (bez prawdziwych danych).
# Użycie: python3 skoki.py [--port 8770] [--szer 1400,390] [adresy...]   Wynik: kod 1, gdy któraś strona skacze ponad próg.
import asyncio, sys, json, os, time
from playwright.async_api import async_playwright
TU=os.path.dirname(os.path.abspath(__file__))
STUB=open(os.path.join(TU,"stub.js")).read()
arg=sys.argv[1:]
def opt(n,d):
  if n in arg:i=arg.index(n);v=arg[i+1];del arg[i:i+2];return v
  return d
PORT=int(opt("--port","8770")); SZER=[int(x) for x in opt("--szer","1400,390").split(",")]
NOWY=opt("--nowy","0")=="1"   # (24.12) --nowy 1 = ukryty podgląd nowego wyglądu (nowy.css, klasa wyg2)
PROG=float(opt("--prog","0.02"))   # CLS strony powyżej progu = błąd (Google: „dobrze” to < 0,1; my chcemy ~0)
# znane, sprawdzone wyjątki (atrapa, nie błąd strony): adres@szerokość → dozwolony CLS
WYJ={"/#/profil/harddrive@1400":0.3,"/#/zgloszenia@1400":0.1,"/#/zgloszenia@390":0.1}
GTA="grand-theft-auto1-definitive-retro-edition-gta-1-london-69-london-61"
def wpis(i,**k):
  w={"id":i,"rodzaj":"pytanie","gra":"call-of-duty-3","tytul":"Wpis testowy %d"%i,"tresc":"Treść wpisu testowego.\n\nDruga linijka.","author":"Tester","user_id":"u2","rola":None,
     "created_at":"2026-12-16T17:00:00Z","ostatnia_akt":"2026-12-16T17:00:00Z","odpowiedzi":0,"glosy":1};w.update(k);return w
ONE={"/tawerna/?w=57":wpis(57,rodzaj="projekt",gra=GTA,author="Na100procent",rola="dev",przypiety=True,tytul="GTA 1 Definitive Retro Edition PL – instalacja"),
     "/tawerna/?w=35":wpis(35)}
# (22.12) projekty twórców: lista (RPC tawerna_projekty) i karta projektu spoza katalogu
def pjw(i,n,a,**p):
  return {"id":i,"user_id":"u%d"%i,"author":a,"rola":None,"ranga":None,"gra":None,"tytul":n+" PL – projekt spolszczenia","odpowiedzi":12,"bledy":3,"created_at":"2026-12-10T10:00:00Z","kiedy":"2026-12-%02dT10:00:00Z"%(i%20+1),
    "pj":dict({"etap":"trakcie","proc":60,"wer":"","link":"","nazwa":n,"plat":"PC","co":["napisy","dubbing","grafiki"],"zm":"2026-12-10T10:00:00Z"},**p)}
PJL=[pjw(201,"Bardzo długa nazwa gry spoza katalogu: Definitive Edition Remastered","BardzoDlugiNickGracza123",plat="Game Boy Advance"),pjw(202,"Nocna Zmiana","PixelMaciek",etap="testy",wer="0.8.1 beta",link="https://mega.nz/a"),
  pjw(203,"Port Widmo","Zosia",etap="gotowe",proc=100,wer="1.1",link="https://drive.google.com/a")]+[pjw(210+i,"Projekt %d"%i,"Gracz%d"%i,proc=i*9) for i in range(8)]
ONE["/tawerna/?w=202"]=wpis(202,rodzaj="projekt",gra=None,tytul=PJL[1]["tytul"],pj=PJL[1]["pj"])
PAGES=arg or ["/","/#/profil","/#/ulubione","/#/steam","/#/pulpit","/#/zgloszenia","/#/ranking","/#/glosowanie","/#/konto","/#/nowosci","/#/panel","/#/dodaj",
  "/#/oceny","/#/ostatnie-komentarze","/#/profil/harddrive","/tawerna/","/tawerna/d/darmowe-gry/","/tawerna/?w=57","/tawerna/?w=35","/tawerna/?widok=na-czasie","/tawerna/?projekty=w-trakcie","/tawerna/?projekty=ukonczone","/tawerna/?w=202","/aktualnosci/","/aktualnosci/#premiery","/aktualnosci/#premiery-kalendarz",
  "/aktualnosci/back-4-blood-2-wycieklo-przez-steamdb-tuz-przed-the-game-awards/","/gra/007-first-light/","/platforma/psp/","/okazje/"]
FROM={"tawerna_obserwuj":[{"gra":"call-of-duty-2-big-red-one"},{"gra":"silver-pines"}],"tawerna_dzialy":[{"slug":"darmowe-gry","nazwa":"Darmowe gry","ikona":"🎁","kolejnosc":1},
  {"slug":"sprzet","nazwa":"Sprzęt i ustawienia","ikona":"🖥️","kolejnosc":2},{"slug":"luzne-rozmowy","nazwa":"Luźne rozmowy","ikona":"💬","kolejnosc":3}]}
CLSJS=("window.__CLS=[];try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){if(e.hadRecentInput)return;window.__CLS.push({ms:Math.round(e.startTime),v:+e.value.toFixed(4),src:(e.sources||[]).map(function(s){var n=s.node;if(!n)return '?';var d=n.nodeType===1?n:n.parentElement;"
  "var o=d?(d.tagName.toLowerCase()+(d.id?'#'+d.id:'')+(d.className&&typeof d.className=='string'?'.'+d.className.trim().split(/\\s+/).slice(0,2).join('.'):'')):'?';var t=(d&&d.innerText||'').replace(/\\s+/g,' ').slice(0,50);"
  "return o+' dy='+Math.round(s.currentRect.y-s.previousRect.y)+' „'+t+'”'})})})}).observe({type:'layout-shift',buffered:true})}catch(e){}")
# (16.12) CLS nie widzi skoku, gdy strona przerysowuje cały fragment (innerHTML = nowe elementy). Dlatego dodatkowo co klatkę zapisujemy
# położenie „punktów orientacyjnych” (elementy z id, nagłówki, artykuły, sekcje, panele) – klucz: id albo znacznik + początek tekstu.
# Skok = element widoczny na ekranie przesunął się o > 12 px od pierwszego pokazania (liczone od pierwszego malowania strony – FCP).
PKTJS=("(function(){var M={},t0=performance.now();function k(e){if(e.id)return '#'+e.id;var t=(e.textContent||'').replace(/\\s+/g,' ').trim().slice(0,40);return t?e.tagName.toLowerCase()+':'+t:null}"
  "var fcp=false;try{new PerformanceObserver(function(l){if(l.getEntries().length)fcp=true}).observe({type:'paint',buffered:true})}catch(e){fcp=true}"
  "function f(){if(!window.__REL)return;if(!fcp){requestAnimationFrame(f);return}var H=innerHeight,n=0;document.querySelectorAll('[id],h1,h2,h3,article,section,.panel').forEach(function(e){if(n++>400||e.closest('footer,#twtk,.twtk,[aria-live]'))return;var r=e.getBoundingClientRect();if(!r.height||!r.width)return;var y=r.top+scrollY,key=k(e);if(!key)return;"
  "var m=M[key];if(!m){M[key]={y:y,n:1,max:0,vis:r.top<H&&r.bottom>0,ms:0};return}if(m.dup)return;m.n++;var d=Math.abs(y-m.y);if(d>m.max&&(r.top<H||m.vis)){m.max=d;m.ms=Math.round(performance.now()-t0)}});"
  "if(performance.now()-t0<6000)requestAnimationFrame(f)}requestAnimationFrame(f);"
  "window.__PKM=M;window.__PKT=function(){return Object.keys(M).filter(function(x){return M[x].max>12}).map(function(x){return {k:x,dy:Math.round(M[x].max),ms:M[x].ms}})}})();")
POP=json.dumps({"t":int(time.time()*1000),"d1":[],"d7":[{"gra":"007-first-light","n":"Gra %d"%i,"pob":10-i,"wej":5,"wynik":40-i,"img":"","pl":"PC"} for i in range(10)]})
def init(path):
  return (("localStorage.setItem('wyg2','1');" if NOWY else "")+"window.__OPOZ=window.__OPOZ_SET||0;localStorage.setItem('steam.tip','1');localStorage.setItem('sb-qbozpokxgtspwdxvbevv-auth-token','{}');"
    "if(!localStorage.getItem('ja.c'))localStorage.setItem('ja.c',JSON.stringify({id:'u1',r:'admin'}));"
    "window.__FROM="+json.dumps(FROM)+";window.__ONE="+json.dumps({"tawerna_wpisy":ONE[path]} if path in ONE else {})+";window.__RPCD={tawerna_projekty:"+json.dumps(PJL)+"};"+CLSJS+PKTJS)
async def main():
  zle=[];wyn=[]
  async with async_playwright() as p:
    ch="/usr/bin/google-chrome"
    b=await (p.chromium.launch(executable_path=ch,args=["--no-sandbox"]) if os.path.exists(ch) else p.chromium.launch())
    for W in SZER:
      for path in PAGES:
        ctx=await b.new_context(viewport={"width":W,"height":900},is_mobile=W<500,has_touch=W<500)
        pg=await ctx.new_page();errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:150]))
        # (24.12) własny profil: atrapa oddaje profil zalogowanej osoby (wcześniej był to cudzy profil i lewa kolumna pojawiała się i znikała tylko w teście)
        body=STUB.replace("profil:{nick:'Klaudia',poziom:3}","profil:{id:'u1',nick:'Harddrive',poziom:3,wlasny:true,rola:'admin',punkty:90,tydzien:5,miesiac:40,ranking:2,dolaczyl:'2026-10-02T10:00:00Z',glosy:2,oceny:3,zgloszenia:1,komentarze:4,lajki:5,ulubione:6}") if path=="/#/profil" else STUB
        async def stub(r): await r.fulfill(body=body,content_type="application/javascript")
        async def wolno(r):
          if getattr(pg,"_wolno",False):await asyncio.sleep(1.0)
          await r.continue_()
        await pg.route("**/supabase-js*/**",stub);await pg.route("**/spolszczenia.json*",wolno)
        for u in ["**/cdn.grypopolsku.pl/**","**/gc.zgo.at/**","**/*.goatcounter.com/**","**/images.igdb.com/**","**/i.ytimg.com/**","**/www.youtube*.com/**"]:await pg.route(u,lambda r:r.abort())
        await pg.route("**/statystyki.grypopolsku.pl/**",lambda r:r.fulfill(body=POP,content_type="application/json") if "popularne" in r.request.url else r.abort())
        await pg.add_init_script(init(path))
        try:
          await pg.goto("http://localhost:%d%s"%(PORT,path),wait_until="domcontentloaded");await pg.wait_for_timeout(4000)
          await pg.add_init_script("window.__OPOZ_SET=1500;window.__REL=1");pg._wolno=True
          await pg.reload(wait_until="domcontentloaded");await pg.wait_for_timeout(5000)
          cls=await pg.evaluate("()=>window.__CLS||[]");pkt=await pg.evaluate("()=>window.__PKT?__PKT():[]")
        except Exception as e:
          cls=[];pkt=[];errs.append("test: "+str(e)[:150])
        # sama stopka (footer) = treść nad nią w atrapie jest pusta/krótka; na żywo stopka jest pod ekranem – tylko uwaga, nie błąd
        stop=[x for x in cls if x["src"] and all(y.startswith("footer") for y in x["src"])];cls=[x for x in cls if x not in stop]
        if stop:print("   (uwaga: przesunięta tylko stopka, CLS %.3f – nie liczone)"%sum(x["v"] for x in stop),flush=True)
        tot=round(sum(x["v"] for x in cls),4);dop=WYJ.get("%s@%d"%(path,W),PROG);ok=tot<=dop and (not pkt or "%s@%d"%(path,W) in WYJ) and not any(e.startswith("test: ") for e in errs)   # (24.12) strona się nie otworzyła = błąd, nie „OK”
        wyn.append((path,W,tot,ok,errs[:2]))
        print(("✓" if ok else "✗"),f"{path} ({W}px) CLS={tot:.4f}"+(f" (próg {dop})" if dop!=PROG else "")+(f"  BŁĘDY JS: {errs[:2]}" if errs else ""),flush=True)
        for x in pkt[:6]:print("    przesunął się:",x["k"],"o",x["dy"],"px po",x["ms"],"ms",flush=True)
        if not ok:
          zle.append((path,W,tot))
          if os.environ.get("GITHUB_ACTIONS"):print("::error title=Skoki %s (%d px)::CLS %.3f"%(path,W,tot)+("".join(" · "+str(x["k"])+" o "+str(x["dy"])+" px" for x in pkt[:3]))[:400],flush=True)   # (20.12) dla strażnika na VPS
          for x in cls:
            if x["v"]>=0.001:print("    ",x["ms"],"ms",x["v"],"|"," ; ".join(x["src"][:3]),flush=True)
        await ctx.close()
    await b.close()
  s=os.environ.get("GITHUB_STEP_SUMMARY")
  if s:
    with open(s,"a") as f:
      f.write("## Test skoków po F5\n\n"+("**WSZYSTKO OK ✓**" if not zle else "**SKACZE: %d**"%len(zle))+"\n\n| Strona | Szer. | CLS | |\n|---|---|---|---|\n")
      for a,W,t,ok,e in wyn:f.write(f"| `{a}` | {W} | {t} | {'✓' if ok else '✗ skacze'}{' · błąd JS' if e else ''} |\n")
  print("\nWYNIK:","WSZYSTKO OK ✓" if not zle else "SKACZE %d ✗: "%len(zle)+", ".join("%s (%dpx) %.3f"%z for z in zle))
  sys.exit(1 if zle else 0)
asyncio.run(main())
