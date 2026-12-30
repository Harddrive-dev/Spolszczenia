# (30.12) TEST ADRESÓW – prawdziwe adresy widoków (/oceny/ zamiast /#/oceny). Strona musi być złożona dla Cloudflare:
#   node scripts/cf-buduj.mjs --trasy && npx wrangler pages dev _site --port 8799
#   python3 .github/testy/adresy.py [--port 8799]
# Sprawdza: wejście z nowego i starego adresu, F5, klik bez przeładowania, Wstecz / Dalej, przewinięcie po powrocie, linki na innych stronach, linki z maili Supabase. Atrapa bazy: stub.js.
import asyncio, sys, os
from playwright.async_api import async_playwright
TU=os.path.dirname(os.path.abspath(__file__))
STUB=open(os.path.join(TU,"stub.js")).read().replace("profil:{nick:'Klaudia',poziom:3}","profil:{id:'u1',nick:'Harddrive',profilnick:'Harddrive',poziom:3,wlasny:true,rola:'admin',punkty:90,tydzien:5,miesiac:40,ranking:2,dolaczyl:'2026-10-02T10:00:00Z',glosy:2,oceny:3,zgloszenia:1,komentarze:4,lajki:5}")
a=sys.argv[1:]; PORT=int(a[a.index("--port")+1]) if "--port" in a else 8799
B="http://localhost:%d"%PORT
GL="Spolszczenia gier i polski lektor – katalog | GryPoPolsku.pl"
# widok: element na stronie, początek tytułu karty
W={"glosowanie":("voteview","Głosowanie na grę"),"oceny":("ocview","Oceny spolszczeń"),"ranking":("rankview","Ranking graczy"),"nowosci":("nwview","Nowości i aktualizacje"),"dodaj":("addview","Dodaj spolszczenie"),
 "ulubione":("favview","Moje ulubione"),"steam":("steamview","Twoje gry ze Steam"),"konto":("kontoview","Ustawienia konta"),"profil/harddrive":("profview",""),"panel":("dstview","Panel twórcy"),"pulpit":("pulview","Pulpit"),
 "zgloszenia":("subview","Zgłoszenia"),"moderacja":("mdview","Moderacja"),"moderacja/gracze":("mdview","Moderacja"),"moderatorzy":("modsview","Moderatorzy"),"linki":("lnview","Niedziałające linki"),"newsy":("nzview","Newsy"),
 "wpisy":("newsview","Aktualności"),"stan-konta":("skview","Stan konta"),"dodaj/dev":("addview","Dodaj spolszczenie"),"panel/strona/vet":("dstview","Edytuj stronę")}
wyn=[]
# W index.html adres widoku czyta gpH(), a zmienia gpGo() / gpRep(). Zwykłe location.hash działa tylko na starych adresach, więc każde nowe użycie = błąd testu.
ZOSTAJE=5   # potwierdzenie maila, reset hasła, wygasły link, powrót z logowania i sprzątanie „#/” po starych adresach
def ok(n,w,i=""):
  wyn.append((n,bool(w)));print(("✓ " if w else "✗ ")+n+("" if w else "   → "+str(i)),flush=True)
STAN="(id)=>({u:location.pathname+location.search+location.hash,t:document.title,w:!id||!!(document.getElementById(id)&&document.getElementById(id).offsetParent),g:!!document.getElementById('homeview').offsetParent,z:window.__zn||0,y:Math.round(scrollY)})"
async def main():
  async with async_playwright() as p:
    ch="/usr/bin/google-chrome"
    b=await (p.chromium.launch(executable_path=ch,args=["--no-sandbox"]) if os.path.exists(ch) else p.chromium.launch())
    sem=asyncio.Semaphore(6)
    async def karta(gosc=False,tel=False):
      c=await b.new_context(viewport={"width":390 if tel else 1400,"height":900},is_mobile=tel,has_touch=tel);g=await c.new_page();g.bl=[];g.b404=[]
      g.on("pageerror",lambda e:g.bl.append(str(e)[:160]))
      g.on("response",lambda r:g.b404.append(r.url) if r.status>=400 and r.url.startswith(B) else None)
      async def stub(r): await r.fulfill(body=STUB,content_type="application/javascript")
      await c.route("**/supabase-js*/**",stub)
      for u in ["**/cdn.grypopolsku.pl/**","**/statystyki.grypopolsku.pl/**","**/images.igdb.com/**","**/i.ytimg.com/**","**/www.youtube*.com/**","**/*.supabase.co/**","**/raw.githubusercontent.com/**"]:await c.route(u,lambda r:r.abort())
      await c.add_init_script("if(location.protocol==='http:'){localStorage.setItem('steam.tip','1');"+("window.__GOSC=1;" if gosc else "localStorage.setItem('sb-qbozpokxgtspwdxvbevv-auth-token','{}');if(!localStorage.getItem('ja.c'))localStorage.setItem('ja.c',JSON.stringify({id:'u1',r:'admin'}));")+"}")
      return c,g
    async def do(g,war,ile=5000):
      try: await g.wait_for_function(war,timeout=ile);return True
      except Exception: return False
    def pr(f):
      async def x(*k):
        async with sem:
          try: await f(*k)
          except Exception as e: ok(f.__name__+" "+str(k)[:60],False,str(e)[:300])
      return x
    @pr
    async def wejscie(w):
      e,t=W[w];c,g=await karta()
      for n,adr in (("nowy","/%s/"%w),("stary","/#/%s"%w)):
        await g.goto(B+adr,wait_until="domcontentloaded");await g.wait_for_timeout(900);s=await g.evaluate(STAN,e)
        ok("/%s/ – %s adres"%(w,n),s["u"]=="/%s/"%w and s["w"] and not s["g"] and s["t"].startswith(t) and not g.bl and not g.b404,(s,g.bl[:2],g.b404[:3]));g.bl.clear();g.b404.clear()
        await g.goto("about:blank")
      await c.close()
    @pr
    async def chodzenie(tel):
      n="telefon" if tel else "komputer";c,g=await karta(tel=tel)
      await g.goto(B+"/",wait_until="load");await do(g,"document.querySelectorAll('#homeview a[href^=\"/gra/\"]').length>20");await g.evaluate("window.__zn=1;window.scrollTo(0,900)");await g.wait_for_timeout(400)
      kl="(id)=>document.getElementById(id).click()"
      await g.evaluate(kl,"navOc");await g.wait_for_timeout(500);s=await g.evaluate(STAN,"ocview");ok(n+": klik Oceny bez przeładowania",s["u"]=="/oceny/" and s["w"] and s["z"]==1 and s["t"].startswith("Oceny") and s["y"]==0,s)
      await g.evaluate(kl,"navVote");await g.wait_for_timeout(500);s=await g.evaluate(STAN,"voteview");ok(n+": klik Głosowanie",s["u"]=="/glosowanie/" and s["w"] and s["z"]==1,s)
      await g.evaluate(kl,"openForm");await g.wait_for_timeout(500);s=await g.evaluate(STAN,"addview");ok(n+": klik Dodaj spolszczenie",s["u"]=="/dodaj/" and s["w"] and s["z"]==1,s)
      await g.go_back();await g.wait_for_timeout(500);s=await g.evaluate(STAN,"voteview");ok(n+": Wstecz → Głosowanie",s["u"]=="/glosowanie/" and s["w"] and s["z"]==1 and s["t"].startswith("Głosowanie"),s)
      await g.go_back();await g.wait_for_timeout(500);s=await g.evaluate(STAN,"ocview");ok(n+": Wstecz → Oceny",s["u"]=="/oceny/" and s["w"] and s["z"]==1,s)
      await g.go_back();await g.wait_for_timeout(700);s=await g.evaluate(STAN,"homeview");ok(n+": Wstecz → główna w tym samym miejscu",s["u"]=="/" and s["g"] and s["z"]==1 and s["t"]==GL and abs(s["y"]-900)<40,s)
      await g.go_forward();await g.wait_for_timeout(500);s=await g.evaluate(STAN,"ocview");ok(n+": Dalej → Oceny",s["u"]=="/oceny/" and s["w"] and s["z"]==1,s)
      await g.reload(wait_until="domcontentloaded");await g.wait_for_timeout(1200);s=await g.evaluate(STAN,"ocview");ok(n+": F5 na Ocenach",s["u"]=="/oceny/" and s["w"] and not s["g"],s)
      await g.evaluate("window.__zn=2;document.querySelector('a.logo').click()");await g.wait_for_timeout(600);s=await g.evaluate(STAN,"homeview");ok(n+": logo → główna, tytuł głównej",s["u"]=="/" and s["g"] and s["z"]==2 and s["t"]==GL,s)
      await g.evaluate("document.body.insertAdjacentHTML('beforeend','<a id=xx1 href=\"#/ranking\">a</a><a id=xx2 href=\"/#/nowosci\">b</a><a id=xx3 href=\"/ulubione/\">c</a><a id=xx4 href=\"#/dodaj\" style=\"position:fixed;z-index:99999;left:20px;top:20px;background:#fff;padding:10px\">link</a>')")
      for i,u,e in (("xx1","/ranking/","rankview"),("xx2","/nowosci/","nwview"),("xx3","/ulubione/","favview")):
        await g.evaluate(kl,i);await g.wait_for_timeout(500);s=await g.evaluate(STAN,e);ok(n+": link w treści "+u,s["u"]==u and s["w"] and s["z"]==2,s)
      await g.go_back();await g.wait_for_timeout(400);s=await g.evaluate(STAN,"nwview");ok(n+": Wstecz po linkach (bez pustego kroku)",s["u"]=="/nowosci/" and s["w"],s)
      if not tel:
        await g.hover("#xx4");h=await g.get_attribute("#xx4","href");ok(n+": pod kursorem widać /dodaj/",h=="/dodaj/",h)
        async with c.expect_page() as np: await g.click("#xx4",modifiers=["Control"])
        q=await np.value;await q.wait_for_load_state("domcontentloaded");ok(n+": Ctrl+klik otwiera nową kartę",q.url==B+"/dodaj/",q.url)
      await g.evaluate(kl,"navKat");await g.wait_for_timeout(900);s=await g.evaluate(STAN,"homeview");ok(n+": Katalog gier → główna",s["u"]=="/" and s["g"],s)
      ok(n+": bez błędów w konsoli",not g.bl and not g.b404,(g.bl[:3],g.b404[:3]));await c.close()
    @pr
    async def stare(adr,chce,el,cz=1200):
      c,g=await karta();await g.goto(B+adr,wait_until="domcontentloaded");await g.wait_for_timeout(cz)
      if "homeview" in (el or ""): await do(g,"location.pathname+location.hash===%r"%chce,4000)
      s=await g.evaluate("(id)=>({u:location.pathname+location.search+location.hash,w:!id||!!(document.getElementById(id)&&document.getElementById(id).offsetParent)})",el)
      ok("%s → %s"%(adr[:60],chce),s["u"]==chce and s["w"] and not g.bl,(s,g.bl[:2]));await c.close()
    @pr
    async def mail():
      c,g=await karta(gosc=True);await g.goto(B+"/#error=access_denied&error_code=otp_expired",wait_until="domcontentloaded");await g.wait_for_timeout(900)
      t=await g.inner_text("body");ok("wygasły link z maila: okienko „Link wygasł”","Link wygasł" in t and g.url==B+"/",g.url);await c.close()
    @pr
    async def inne(adr):
      c,g=await karta();await g.goto(B+adr,wait_until="domcontentloaded");await g.wait_for_timeout(1500)
      h=await g.evaluate("[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))");st=[x for x in h if "#/" in x]
      ok("%s: linki do widoków bez #"%adr,not st and "/glosowanie/" in h and "/oceny/" in h,st[:5]);await c.close()
    # style w .css też rozpoznają linki po adresie (30.12: „Dodaj spolszczenie” straciło kolor i miejsce po prawej)
    async def styl(adr):
      c,g=await karta();await g.goto(B+adr,wait_until="domcontentloaded");await g.wait_for_timeout(1500)
      k=await g.evaluate("(()=>{const a=document.querySelector('.hbar .btns a[href=\"/dodaj/\"]');if(!a)return null;const p=a.previousElementSibling.getBoundingClientRect(),d=document.createElement('i');d.style.color='var(--accent)';document.body.appendChild(d);return [getComputedStyle(a).color===getComputedStyle(d).color,Math.round(a.getBoundingClientRect().left-p.right)]})()")
      ok("%s: „Dodaj spolszczenie” na pasku w kolorze i po prawej"%adr,k and k[0] and k[1]>20,k);await c.close()
    kod=open(os.path.join(TU,"..","..","index.html"),encoding="utf8").read();kod=kod[kod.index("</script>",kod.index("window.gpTR=0;")):];n=kod.count("location.hash")
    ok("index.html: widoki czytane przez gpH(), nie przez location.hash",n==ZOSTAJE,"location.hash jest %d razy, ma być %d – użyj gpH() / gpGo() / gpRep() (opis na początku index.html)"%(n,ZOSTAJE))
    await asyncio.gather(*[wejscie(w) for w in W],chodzenie(False),chodzenie(True),mail(),*[styl(x) for x in ("/oceny/","/aktualnosci/","/gra/hades/")],*[inne(x) for x in ("/gra/hades/","/tawerna/","/okazje/","/aktualnosci/","/polityka-prywatnosci/","/nie-ma-takiej/")],
      stare("/#/glosowanie?g=hades","/glosowanie/","voteview"),stare("/glosowanie/?g=hades","/glosowanie/","voteview"),stare("/#/polacz/0123456789abcdef0123456789abcdef","/konto/","kontoview"),stare("/polacz/0123456789abcdef0123456789abcdef","/konto/","kontoview"),
      stare("/#/dyskusje","/tawerna/",None),stare("/ostatnie-komentarze/","/tawerna/",None),stare("/#/statystyki","/panel/","dstview"),stare("/statystyki/","/panel/","dstview"),stare("/#/lektor","/","homeview",2500),stare("/lektor/","/","homeview",2500),stare("/#katalog","/","homeview",2500),
      stare("/#/profil//znajomi","/profil//znajomi/","profview"),stare("/profil","/profil/","profview"),stare("/#/profil/harddrive/wpisy","/profil/harddrive/wpisy/","profview"),stare("/oceny","/oceny/","ocview"))
    await b.close()
  zle=[n for n,w in wyn if not w];print("\nWYNIK:","WSZYSTKO OK ✓ (%d)"%len(wyn) if not zle else "ŹLE %d z %d ✗"%(len(zle),len(wyn)));sys.exit(1 if zle else 0)
asyncio.run(main())
