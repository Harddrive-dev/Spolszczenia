// (17.12, prośba właściciela) „Link nie działa?” na stronie gry – zgłoszenie przy KONKRETNYM spolszczeniu (data-sp = id albo „main”).
// Plik ładowany dopiero po kliknięciu (gry.mjs LNJS). Zgłoszenie = submissions kind „link” (jak „Zgłoś zepsuty link” w katalogu),
// data.sp = które spolszczenie; zatwierdzenie z nowym linkiem podmienia link tylko tego spolszczenia (sync.mjs, index.html).
(function(){
  if(window.__lndz)return;
  var st=document.createElement("style");
  st.textContent='.lndo{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px}'+
   '.lndw{background:var(--panel,#1d1a19);color:var(--text,#eee);border:1px solid var(--line,#3a3433);border-radius:14px;max-width:440px;width:100%;padding:18px 18px 16px;box-shadow:0 18px 50px rgba(0,0,0,.5);font-size:14.5px;line-height:1.45}'+
   '.lndw h3{margin:0 0 6px;font-size:18px}.lndw p{margin:0 0 10px;color:var(--muted,#aaa)}.lndw b{color:var(--text,#eee)}'+
   '.lndw label{display:block;font-size:13px;margin:4px 0 4px;color:var(--muted,#aaa)}.lndw input{width:100%;box-sizing:border-box;padding:9px 10px;border-radius:9px;border:1px solid var(--line,#3a3433);background:var(--bg,#141110);color:inherit;font:inherit}'+
   '.lndw input:focus{outline:none;border-color:var(--accent,#f2994a)}.lndw .lb{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}'+
   '.lndw button.lgo,.lndw button.lno{border-radius:10px;padding:9px 16px;font:inherit;font-weight:700;cursor:pointer;border:1px solid var(--line,#3a3433);transition:transform .15s,border-color .15s,filter .15s}'+
   '.lndw button.lgo{background:var(--accent,#f2994a);color:#1f1513;border-color:transparent}.lndw button.lgo:hover{transform:translateY(-1px);filter:brightness(1.08)}'+
   '.lndw button.lno{background:none;color:inherit}.lndw button.lno:hover{border-color:var(--accent,#f2994a)}.lndw button:disabled{opacity:.6;cursor:default;transform:none}'+
   '.lndw .lm{margin:10px 0 0;font-size:13.5px;color:var(--muted,#aaa)}.lndw .lm.err{color:#ff8a7a}.lndw .lm.ok{color:#3ddc84}';
  document.head.appendChild(st);
  function esc(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function host(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return ""}}
  function zamknij(){var o=document.querySelector(".lndo");if(o)o.remove();document.removeEventListener("keydown",esc1)}
  function esc1(e){if(e.key==="Escape")zamknij()}
  // sesja: news.js (window.__gp) ładowany leniwie – uruchamiamy go i czekamy, aż sprawdzi logowanie
  function sesja(cb){if(window.__gp&&window.__gp.ready)return cb();if(window.__gpLoad)window.__gpLoad();var n=0,iv=setInterval(function(){if(window.__gp&&window.__gp.ready||++n>60){clearInterval(iv);cb()}},150)}
  window.__lndz=function(b){
    zamknij();
    var sp=b.getAttribute("data-sp")||"main",link=b.getAttribute("data-l")||"",au=b.getAttribute("data-a")||"",
        key=document.body.getAttribute("data-key")||"",h1=document.querySelector("h1"),gra=h1?h1.textContent.trim():key,
        wiele=document.querySelectorAll(".spl .spr").length>1;
    var o=document.createElement("div");o.className="lndo";
    o.innerHTML='<div class="lndw" role="dialog" aria-modal="true" aria-labelledby="lndt"><h3 id="lndt">🔗 Link nie działa?</h3>'+
      '<p><b>'+esc(gra)+'</b>'+(wiele&&au?' · spolszczenie: <b>'+esc(au)+'</b>':'')+(host(link)?'<br>Link: '+esc(host(link)):'')+'</p>'+
      '<p>Daj znać – sprawdzimy i poszukamy nowego linku.</p>'+
      '<label for="lndu">Znasz działający link? (nie musisz)</label><input id="lndu" type="url" maxlength="400" placeholder="https://…">'+
      '<div class="lb"><button type="button" class="lgo" id="lndgo">Zgłoś niedziałający link</button><button type="button" class="lno" id="lndno">Anuluj</button></div><p class="lm" id="lndm"></p></div>';
    document.body.appendChild(o);document.addEventListener("keydown",esc1);
    o.addEventListener("click",function(e){if(e.target===o||e.target.id==="lndno")zamknij()});
    var go=o.querySelector("#lndgo"),m=o.querySelector("#lndm");
    function msg(t,c){m.textContent=t;m.className="lm"+(c?" "+c:"")}
    go.onclick=function(){
      var nl=o.querySelector("#lndu").value.trim();
      if(nl&&!/^https?:\/\/\S+$/i.test(nl))return msg("Link musi zaczynać się od https:// (bez spacji).","err");
      go.disabled=true;msg("Wysyłam…");
      sesja(async function(){
        var G=window.__gp;
        if(!G||!G.sb){go.disabled=false;return msg("Nie udało się połączyć. Spróbuj za chwilę.","err")}
        if(!G.me()){go.disabled=false;m.className="lm err";m.innerHTML='Żeby wysłać zgłoszenie, <a href="#" id="lndlog" style="color:var(--accent,#f2994a)">zaloguj się</a> (to chwila – Google albo Discord).';
          var a=m.querySelector("#lndlog");if(a)a.onclick=function(e){e.preventDefault();zamknij();G.login()};return}
        var note="Link nie działa"+(wiele&&au?" – spolszczenie: "+au:"")+" (zgłoszone ze strony gry)";
        var r=await G.sb.from("submissions").insert({kind:"link",game:gra,data:{key:key,sp:sp,currentLink:link,newLink:nl},note:note,user_name:(G.nick&&G.nick())||null});
        if(r.error){go.disabled=false;return msg(/Zbyt szybko|limit/i.test(r.error.message)?r.error.message:"Nie udało się wysłać zgłoszenia. Spróbuj za chwilę.","err")}
        go.style.display="none";o.querySelector("#lndno").textContent="Zamknij";msg("Dziękujemy! Zgłoszenie trafiło do moderacji.","ok")})};
    setTimeout(function(){o.querySelector("#lndu").focus()},30)};
})();
