// ====== MODERACJA (#/moderacja, 30.12.2026) – skargi, gracze i kary, odwołania, dziennik, zasady ======
// Tylko dla ADMINA i moderatorów: index.html wczytuje ten plik dopiero przy pasku Moderacji. Uprawnień pilnuje baza (funkcje mod_*, repo bota: moderatorzy/kary.sql),
// tutaj chowamy tylko przyciski, które i tak by nie zadziałały. Zakładki mają adresy: #/moderacja[/gracze|/odwolania|/dziennik|/zasady|/gracz/<id>].
// Pamięć „mod.c” (kasowana przy wylogowaniu – snapClear): każda zakładka rysuje się od razu, baza odświeża ją w tle.
if(!window.gpH){window.gpH=function(){return location.hash};window.gpGo=function(w){location.hash=w}}   // (30.12) karta otwarta jeszcze przed wgraniem prawdziwych adresów (gpH/gpGo są w index.html)
(function(){"use strict";
if(window.GPMOD)return;
var H="#/moderacja",V=null,S={tab:"q",uid:null,szuk:"",filtr:"all",rozw:{},notka:"",odp:{},skad:"q"},D={q:null,o:null,g:null,d:null,k:null},ERR={},NR={},ZAL=null,DLG=null,TT=0;
var TAB={"":"q",gracze:"g",odwolania:"o",dziennik:"d",zasady:"z",gracz:"k"};
var OB={w:["Wpis w Tawernie","Usuń wpis"],o:["Odpowiedź w Tawernie","Usuń odpowiedź"],c:["Czat Okazji","Usuń wiadomość"]};
var POW=[["Obrażanie innych","Twój wpis obrażał innych. Można się nie zgadzać, ale bez wyzwisk."],
  ["Spam i reklama","Twój wpis był reklamą albo spamem. Tawerna i czaty są do rozmów o grach."],
  ["Treści 18+","Twój wpis zawierał treści dla dorosłych. Ze strony korzystają też młodsi gracze."],
  ["Groźny link lub oszustwo","Twój link prowadził do niebezpiecznej strony albo próby oszustwa."],
  ["Podszywanie się","Podszywasz się pod inną osobę. Zmień nick albo zdjęcie."],["Inny powód",""]];
var FIL=[["all","Wszyscy"],["strike","Ze strike'em"],["cisza","Wyciszeni"],["blokada","Zablokowani"]];

// ---------- wygląd (kolory z motywu strony, więc działa też jasny) ----------
var st=document.createElement("style");st.textContent=
"#mdview{--zi:#3fae74;--zo:#d9922a;--ni:#4d9be6;--cz:#e5485a;max-width:none;margin:0 0 56px;padding:10px 0 0;font-size:16px;line-height:1.5}"+
"html.wyg2 .pfside.bok:not([style*=\"none\"])~#mdview{margin-left:280px}"+
"#mdview h2.mdh{margin:0;font-size:clamp(32px,2.5vw,44px);line-height:1.1;letter-spacing:-.035em;font-weight:800}#mdview h3{margin:0;font-size:18px;letter-spacing:-.015em}#mdview p{margin:0}"+
".mdgl{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:14px 24px;margin-bottom:18px}.mdgl>div{display:flex;flex-direction:column;gap:6px}.mdm{color:var(--muted);font-size:14.5px}"+
".mdsz{flex:0 1 320px;display:flex;flex-direction:column;gap:6px;font-size:14px;color:var(--muted)}"+
".mdf{width:100%;box-sizing:border-box;background:var(--surface);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:12px 14px;font:inherit;font-size:16px;line-height:1.5;resize:vertical}.mdf:hover{border-color:color-mix(in srgb,var(--accent) 55%,transparent)}.mdf:focus{border-color:var(--accent);outline:none}.mdc .mdf,.mddl .mdf{background:var(--bg)}"+
".mdtabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:18px}.mdtabs::-webkit-scrollbar{display:none}"+
".mdt{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;box-sizing:border-box;border-radius:11px;border:1px solid transparent;background:none;color:var(--muted);font:inherit;font-weight:600;font-size:15px;text-decoration:none;white-space:nowrap;cursor:pointer}.mdt:hover,.mdt:focus-visible{color:var(--text);border-color:var(--accent);outline:none}.mdt.on{background:var(--hov,color-mix(in srgb,var(--text) 10%,var(--surface)));color:var(--text)}"+
".mdt .bd{background:#d9534f;color:#fff;border-radius:999px;padding:1px 8px;font-size:12.5px;font-weight:700}"+
".mdb{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:8px 16px;box-sizing:border-box;border-radius:12px;border:1px solid transparent;background:color-mix(in srgb,var(--text) 13%,var(--surface));color:var(--text);font:inherit;font-weight:600;font-size:15px;line-height:1.25;text-decoration:none;cursor:pointer}"+
".mdb:hover,.mdb:focus-visible{border-color:var(--accent);outline:none;background:color-mix(in srgb,var(--text) 18%,var(--surface))}.mdb.p{background:var(--accent);color:var(--onacc,#1f1513)}.mdb.p:hover,.mdb.p:focus-visible{background:color-mix(in srgb,var(--accent) 86%,var(--text))}.mdb.g{background:none;border-color:var(--line)}.mdb.g:hover,.mdb.g:focus-visible{border-color:var(--accent);background:color-mix(in srgb,var(--text) 6%,transparent)}"+
".mdb:focus-visible,.mdt:focus-visible,.mdo:focus-visible{box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 35%,transparent)}.mdb:disabled,.mdo:disabled{opacity:.5;cursor:not-allowed;border-color:var(--line)}.mdb.on{background:color-mix(in srgb,var(--accent) 20%,var(--surface));border-color:var(--accent)}"+
".mdl{display:flex;flex-direction:column;gap:14px}.mdc{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:20px;display:flex;flex-direction:column;gap:14px;min-width:0;box-sizing:border-box}article.mdc:hover{border-color:color-mix(in srgb,var(--text) 30%,var(--line))}"+
".mdr{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}.mdr .r{margin-left:auto}.mdpust{padding:48px 24px;text-align:center;align-items:center}.mdpust b{font-size:20px}"+
".mdz{display:inline-block;border-radius:8px;padding:4px 11px;font-size:14px;font-weight:600;--k:var(--zi);background:color-mix(in srgb,var(--k) 18%,var(--surface));color:color-mix(in srgb,var(--k) 52%,var(--text))}.mdz.strike{--k:var(--zo)}.mdz.cisza{--k:var(--ni)}.mdz.blokada{--k:var(--cz)}"+
".mdos{display:flex;align-items:center;gap:12px;min-width:0}.mdos .cav{width:40px;height:40px;flex:none}.mdos b{overflow-wrap:anywhere}.mdos>span:last-child{display:flex;flex-direction:column;min-width:0}.mdos a{color:inherit;text-decoration:none}.mdos a:hover{color:var(--accent)}.mdos.d .cav{width:64px;height:64px;font-size:26px}"+
".mdtr{background:var(--bg);border-radius:12px;padding:14px 16px;font-size:17px;white-space:pre-wrap;overflow-wrap:anywhere}#mdview .mdtr b{display:block}.mdroz{display:flex;flex-direction:column;gap:8px;padding:0 16px;font-size:15px;color:color-mix(in srgb,var(--text) 80%,var(--bg));overflow-wrap:anywhere}"+
".mdzd{display:flex;flex-wrap:wrap;gap:8px}.mdzd img{height:110px;max-width:100%;border-radius:10px;border:1px solid var(--line);display:block}.mdzd a:hover img{border-color:var(--accent)}"+
".mdkr{display:flex;align-items:center;gap:6px}.mdkr i{width:26px;height:8px;border-radius:4px;background:color-mix(in srgb,var(--text) 18%,var(--surface))}.mdkr i.on{background:var(--zo)}.mdkr span{font-size:14px;color:var(--muted);margin-left:4px}"+
".mdg2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:14px;align-items:start}.mdg2>.mdl{min-width:0}.mdw{border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:3px;overflow-wrap:anywhere}.mdw.cof{opacity:.62}.mdw.cof b:first-child{text-decoration:line-through}.mdnt{background:var(--bg);border-radius:12px;padding:12px 14px;overflow-wrap:anywhere;white-space:pre-wrap}"+
".mdlab{display:flex;flex-direction:column;gap:6px;font-size:14px;color:var(--muted)}.mdlk{background:none;border:0;padding:4px 0;font:inherit;font-size:14px;font-weight:600;color:var(--accent);cursor:pointer;text-decoration:none}.mdlk:hover,.mdlk:focus-visible{text-decoration:underline;outline:none}"+
"#mdview table.mdtb,#mdview .mdtb :is(th,td){min-width:0}.mdtb{width:100%;border-collapse:separate;border-spacing:0;font-size:15px;line-height:1.45}.mdtb :is(th,td){padding:13px 16px;text-align:left;border-bottom:1px solid var(--line);vertical-align:middle;overflow-wrap:break-word;width:auto}.mdtb thead th{font-size:13.5px;font-weight:600;color:var(--muted)}.mdtb tbody tr:last-child>*{border-bottom:0}.mdtb tbody tr:hover>*{background:color-mix(in srgb,var(--text) 5%,transparent)}.mdtb .k{text-align:right;white-space:nowrap}.mdtbo{padding:0;overflow:clip}.mdtb .mdos .cav{width:36px;height:36px}.mdtb th[scope=row]{color:var(--text);font-weight:600;font-size:15px;text-transform:none;letter-spacing:0}.mdtb thead th{overflow-wrap:normal}#mdview .mdsz .mdf{flex:none;height:46px}#mdview .mdt .bd{background:#c92a3d;color:#fff}#mdview a.mdlk,#mdview .mdc a:not(.mdb){text-decoration:none}#mdview .mdc a:not(.mdb):hover{text-decoration:underline}"+
".mdop{border-left:3px solid var(--ni);padding:2px 0 2px 14px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:17px}.mdul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;max-width:80ch}"+
"@media(max-width:760px){#mdview{padding-top:4px}.mdsz{flex:1 1 100%}.mdc{padding:16px;border-radius:16px}.mdtbo{padding:0}.mdtb,.mdtb tbody{display:block}.mdtb thead{display:none}.mdtb tr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:14px 16px;border-bottom:1px solid var(--line)}.mdtb tr:last-child{border-bottom:0}.mdtb :is(th,td){padding:0;border:0}.mdtb tbody tr:hover>*{background:none}.mdtb :is(th[scope=row],.s){flex:1 0 100%}.mdtb td[data-l]::before{content:attr(data-l) \": \";color:var(--muted);font-weight:400}.mdtb .k{margin-left:auto}.mdc .mdr>.mdb{flex:1 1 auto}.mdos.d .cav{width:52px;height:52px}}"+
".mddl{border:1px solid var(--line);border-radius:22px;padding:24px;width:min(680px,calc(100vw - 24px));max-height:calc(100dvh - 24px);box-sizing:border-box;background:var(--surface);color:var(--text);font-size:16px;line-height:1.5;overflow-y:auto;overscroll-behavior:contain}.mddl::backdrop{background:rgba(0,0,0,.66);backdrop-filter:blur(6px)}.mddl[open]{display:flex;flex-direction:column;gap:18px}.mddl[open]>*{flex:none}.mddl h2{margin:0;font-size:24px;line-height:1.2;letter-spacing:-.02em}.mddl p{margin:4px 0 0}.mddl .g{display:flex;flex-direction:column;gap:8px}.mddl .w{display:flex;flex-wrap:wrap;gap:8px}.mddl .kk{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:8px}"+
".mdo{display:flex;align-items:flex-start;gap:12px;padding:12px 14px;text-align:left;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:inherit;font:inherit;line-height:1.4;cursor:pointer}.mdo:hover:not(:disabled),.mdo:focus-visible{border-color:var(--accent);outline:none}.mdo i{width:18px;height:18px;flex:none;margin-top:2px;box-sizing:border-box;border-radius:50%;border:2px solid var(--muted)}.mdo.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,var(--surface))}.mdo.on i{border:6px solid var(--accent)}.mdo span{display:flex;flex-direction:column}.mdo small{font-size:14.5px;color:color-mix(in srgb,var(--text) 75%,var(--bg))}"+
".mdch{display:flex;align-items:center;gap:12px;min-height:40px;cursor:pointer}.mdch:hover{color:var(--accent)}.mdch input{width:20px;height:20px;flex:none;accent-color:var(--accent)}.mddl .kon{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:10px;position:sticky;bottom:-24px;margin:0 -24px -24px;padding:14px 24px 20px;background:var(--surface);border-top:1px solid var(--line)}"+
"@media(max-width:640px){.mddl{padding:18px 16px;border-radius:18px}.mddl .kon{bottom:-18px;margin:0 -16px -18px;padding:12px 16px 14px}.mddl .kon .mdb{flex:1 1 auto}}"+
"#mdtoast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9000;width:max-content;max-width:calc(100% - 28px);box-sizing:border-box;background:var(--text);color:var(--bg);border-radius:14px;padding:8px 8px 8px 18px;display:flex;align-items:center;gap:14px;font-weight:600;box-shadow:0 18px 44px rgba(0,0,0,.5)}#mdtoast.sam{padding:14px 18px}#mdtoast.err{background:#8f2330;color:#fff}#mdtoast button{min-height:44px;padding:0 16px;border:0;border-radius:10px;background:var(--bg);color:var(--text);font:inherit;font-weight:700;cursor:pointer}#mdtoast button:hover,#mdtoast button:focus-visible{background:var(--accent);color:var(--onacc,#1f1513);outline:none}";
document.head.appendChild(st);

// ---------- drobiazgi ----------
function odm(n,a,b,c){return n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c}
var FD=new Intl.DateTimeFormat("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
function cz(t){var o={};FD.formatToParts(new Date(t)).forEach(function(x){o[x.type]=x.value});return o}
function dz(t,bez){var a=cz(t),n=cz(Date.now());return a.day+" "+a.month+(a.year!==n.year?" "+a.year:"")+(bez?"":", "+a.hour+":"+a.minute)}   // „2 stycznia, 14:20”, tak samo jak data_pl w bazie
function kiedy(t){var m=Math.floor((Date.now()-new Date(t))/6e4),a=cz(t),d=function(x){return x.day+x.month+x.year};if(m<1)return "przed chwilą";if(m<60)return m+" "+odm(m,"minutę","minuty","minut")+" temu";
  if(d(a)===d(cz(Date.now())))return "dziś, "+a.hour+":"+a.minute;if(d(a)===d(cz(Date.now()-864e5)))return "wczoraj, "+a.hour+":"+a.minute;return dz(t)}
function wiek(t){var d=Math.floor((Date.now()-new Date(t))/864e5);if(d<1)return "konto od dziś";if(d<2)return "konto od wczoraj";if(d<14)return "konto od "+d+" dni";if(d<60)return "konto od "+Math.floor(d/7)+" tygodni";if(d<365)return "konto od "+Math.max(2,Math.floor(d/30.4))+" miesięcy";var l=Math.floor(d/365);return "konto od "+(l<2?"roku":l+" lat")}
function naDni(n){return n===0?"na stałe":n===1?"na 1 dzień":"na "+n+" dni"}
function trwalo(k){return !k["do"]&&!k.do_kiedy?0:Math.max(1,Math.round((new Date(k.do_kiedy)-new Date(k.created_at))/864e5))}
function stan(s){s=s||{};if(s.skutek)return [s.skutek,(s.skutek==="cisza"?"Wyciszenie ":"Blokada ")+(s.stale?"na stałe":"do "+dz(s["do"]))];if(s.logowanie)return ["blokada","Logowanie wyłączone"];return s.strike?["strike","Strike "+s.strike+" z 3"]:["","Bez kar"]}
function stanZ(s){var x=stan(s);return '<span class="mdz '+x[0]+'">'+esc(x[1])+'</span>'}
function karaT(k){var n=k.rodzaj==="upomnienie"?"Upomnienie":k.rodzaj==="strike"?"Strike "+k.nr+" z 3":k.rodzaj==="blokada"?"Blokada konta":"Wyciszenie";return n}
function skutekT(k){return !k.skutek?"Sama wiadomość, nic nie zablokowane.":(k.skutek==="cisza"?"Wyciszenie ":"Blokada ")+naDni(trwalo(k))+(k.do_kiedy?", do "+dz(k.do_kiedy):"")+"."}
function nick(o){return o&&o.nick||"Gracz"}
function osoba(o,duza){return '<span class="mdos'+(duza?" d":"")+'">'+avHtml(o.avatar,nick(o))+'<span>'+(duza?'<h2 style="margin:0;font-size:26px;line-height:1.2">'+esc(nick(o))+'</h2>':'<a href="'+H+'/gracz/'+esc(o.id)+'"><b>'+esc(nick(o))+'</b></a>')+'<span class="mdm">'+(duza?esc(duza):esc(wiek(o.od)))+'</span></span></span>'}
function wpisy(n){return n+" "+odm(n,"wpis","wpisy","wpisów")}
function pusto(a,b){return '<div class="mdc mdpust"><b>'+a+'</b><p class="mdm">'+b+'</p></div>'}
function czekaj(){return '<p class="msg"><span class="spn"></span>Wczytywanie…</p>'}
function blad(k){return '<p class="msg err" role="alert">Nie udało się wczytać: '+esc(ERR[k])+'</p><p><button type="button" class="mdb" data-md="ponow">Spróbuj ponownie</button></p>'}
function adm(){return modJa().adm}

// ---------- pamięć przeglądarki ----------
function pamCzyt(){var j=jaId();if(!j||ZAL===j.id)return;ZAL=j.id;D={q:null,o:null,g:null,d:null,k:null};try{var c=JSON.parse(localStorage.getItem("mod.c")||"null");if(c&&c.u===j.id){["q","o","g","d","k"].forEach(function(x){D[x]=c[x]||null})}}catch(e){}}
function pamZap(){var u=me();if(!u||!isMod())return;try{localStorage.setItem("mod.c",JSON.stringify({u:u.id,q:D.q,o:D.o,g:S.filtr==="all"&&!S.szuk?D.g:gAll,d:D.d&&D.d.slice(0,40),k:D.k}))}catch(e){}}
var gAll=null;

// ---------- rysowanie ----------
function wstaw(el,h){   // tylko przy zmianie; pisany tekst i kursor zostają na miejscu
  if(!el||el.__h===h)return;var a=document.activeElement,id=a&&el.contains(a)&&a.id,ss=id&&a.selectionStart,se=id&&a.selectionEnd;el.innerHTML=h;el.__h=h;
  if(id){var n=document.getElementById(id);if(n){n.focus({preventScroll:true});try{if(ss!=null)n.setSelectionRange(ss,se)}catch(e){}}}}
function rys(){V=$("mdview");if(!V)return;var ja=modJa();
  if(!ja.mod){V.__r=0;wstaw(V,'<div class="mdgl"><div><h2 class="mdh">Moderacja</h2></div></div>'+(authWait()||(me()&&!roleLoaded)?czekaj():'<p class="msg">Ta strona jest tylko dla ADMINA i moderatorów.</p>'));return}
  if(!V.__r){V.__h=null;V.innerHTML='<div class="mdgl"><div><h2 class="mdh">Moderacja</h2><p class="mdm">Skargi od graczy, kary i odwołania w jednym miejscu.</p></div><label class="mdsz">Znajdź gracza<input class="mdf" id="mdszuk" type="search" placeholder="Wpisz nick" autocomplete="off" maxlength="40"></label></div><nav class="mdtabs" id="mdtabs" aria-label="Moderacja"></nav><div id="mdbody"></div>';V.__r=1;$("mdszuk").value=S.szuk}
  wstaw($("mdtabs"),[["q","","Do sprawdzenia","mdq"],["g","/gracze","Gracze"],["o","/odwolania","Odwołania","mdo"],["d","/dziennik","Dziennik"],["z","/zasady","Zasady kar"]].filter(function(x){return x[0]!=="o"||ja.adm}).map(function(x){var on=S.tab===x[0]||(S.tab==="k"&&x[0]==="g");
    return '<a class="mdt'+(on?" on":"")+'" href="'+H+x[1]+'"'+(on?' aria-current="page"':'')+'>'+x[2]+(x[3]?liczSpan(x[3],0,"bd"):"")+'</a>'}).join(""));
  licz();
  wstaw($("mdbody"),({q:rysQ,g:rysG,k:rysK,o:rysO,d:rysD,z:rysZ}[S.tab])());
  var on=V.querySelector(".mdt.on"),tb=$("mdtabs");if(on&&tb.scrollWidth>tb.clientWidth&&tb.__on!==S.tab){tb.__on=S.tab;tb.scrollLeft=Math.max(0,on.offsetLeft-tb.offsetLeft-12)}}
function licz(){mdLicz(D.q?D.q.filter(function(q){return adm()||!q.sprawa}).length:null,adm()?(D.o?D.o.length:null):0)}   // liczby przy zakładkach, na pasku Moderacji i przy nicku (index.html)

function rysQ(){if(!D.q)return ERR.q?blad("q"):czekaj();if(!D.q.length)return pusto("Wszystko sprawdzone","Nowe skargi pojawią się tutaj same.");
  return '<div class="mdl">'+D.q.map(function(q){var k=klucz(q),o=q.autor||{},ob=OB[q.obiekt]||OB.w,rz=S.rozw[k],kar=mozna(o),s=q.sprawa;if(s)return rysS(q,k,o,ob,rz,kar);
    return '<article class="mdc"><div class="mdr mdm"><span class="mdz blokada">'+q.ile+' '+odm(q.ile,"skarga","skargi","skarg")+'</span><b style="color:var(--text)">'+ob[0]+'</b>'+(q.watek?'<span>w wątku „'+esc(q.watek)+'”</span>':'')+'<span class="r">'+esc(kiedy(q.kiedy))+'</span></div>'+
      '<div class="mdr">'+osoba(o)+stanZ(o.stan)+'<a class="mdb g r" href="'+H+'/gracz/'+esc(o.id)+'">Karta gracza</a></div>'+
      trescH(q,rz)+
      '<p><span class="mdm">'+(q.powody&&q.powody.length>1?"Powody skarg":"Powód skargi")+':</span> '+(q.powody&&q.powody.length?q.powody.map(esc).join("; "):"nikt nie podał")+'</p>'+
      '<div class="mdr"><button type="button" class="mdb g" data-md="zostaw" data-k="'+k+'">Zostaw, jest w porządku</button><button type="button" class="mdb" data-md="usun" data-k="'+k+'">'+ob[1]+'</button>'+(kar?'':'<button type="button" class="mdb p" data-md="karz" data-k="'+k+'">Usuń i ukarz…</button>')+(adm()||o.rola==="admin"?'':czekaS(o.id)?'<span class="mdm">Inna sprawa tego gracza czeka już na ADMINA.</span>':'<button type="button" class="mdb g" data-md="przek" data-k="'+k+'">Przekaż ADMINOWI…</button>')+
      linkiH(q,k,rz)+'</div></article>'}).join("")+'</div>'}
function klucz(q){return q.sprawa?"s"+q.sprawa.id:q.obiekt+q.id}
function trescH(q,rz){return (rz&&q.rozmowa?'<div class="mdroz">'+q.rozmowa.map(function(r){return '<div><b>'+esc(r.a||"Gracz")+':</b> '+esc(r.x)+'</div>'}).join("")+'</div>':'')+
  '<div class="mdtr">'+(q.tytul?'<b>'+esc(q.tytul)+'</b>':'')+esc(q.tresc)+'</div>'+
  (q.zdjecia&&q.zdjecia.length?'<div class="mdzd">'+q.zdjecia.map(function(z){var u=safe(typeof z==="string"?z:z&&(z.url||z.u));return u==="#"?"":'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer"><img alt="Zdjęcie z tego wpisu" loading="lazy" referrerpolicy="no-referrer" src="'+esc(u)+'"></a>'}).join("")+'</div>':'')}
function linkiH(q,k,rz){return '<span class="mdr r">'+(q.rozmowa&&q.rozmowa.length?'<button type="button" class="mdlk" data-md="rozw" data-k="'+k+'" aria-expanded="'+!!rz+'">'+(rz?"Ukryj rozmowę":"Pokaż rozmowę")+'</button>':'')+(q.wpis?'<a class="mdlk" href="/tawerna/'+(+q.wpis)+'/'+(q.obiekt==="o"?"#odp-"+(+q.id):"")+'">Zobacz w Tawernie</a>':'')+'</span>'}
// (30.12) sprawa od moderatora („Przekaż ADMINOWI”): u ADMINA na górze listy z decyzjami, u moderatorów na końcu, tylko do wglądu; autor sprawy może ją wycofać
function czekaS(id){return (D.q||[]).some(function(q){return q.sprawa&&q.autor&&q.autor.id===id})}
function rysS(q,k,o,ob,rz,kar){var s=q.sprawa,a=adm();
  return '<article class="mdc"><div class="mdr mdm"><span class="mdz cisza">'+(a?"Czeka na Ciebie":"Czeka na ADMINA")+'</span><b style="color:var(--text)">Sprawa od: '+esc(s.kto||"moderator")+'</b><span class="r">'+esc(kiedy(s.kiedy))+'</span></div>'+
    '<div class="mdr">'+osoba(o)+stanZ(o.stan)+'<a class="mdb g r" href="'+H+'/gracz/'+esc(o.id)+'">Karta gracza</a></div><div class="mdop">'+esc(s.opis)+'</div>'+
    (q.tresc?'<p class="mdm">'+(q.jest?ob[0]+(q.watek?' w wątku „'+esc(q.watek)+'”':''):'Tej treści nie ma już na stronie. To jej kopia')+':</p>'+trescH(q,rz):'')+
    (q.ile?'<p><span class="mdm">'+q.ile+' '+odm(q.ile,"skarga","skargi","skarg")+(q.powody&&q.powody.length?':</span> '+q.powody.map(esc).join("; "):'</span>')+'</p>':'')+
    '<div class="mdr">'+(a?'<button type="button" class="mdb g" data-md="szam" data-k="'+k+'">Zamknij bez kary</button>'+(q.jest?'<button type="button" class="mdb" data-md="susun" data-k="'+k+'">'+ob[1]+'</button>':'')+(kar?'<span class="mdm">'+kar+'</span>':'<button type="button" class="mdb p" data-md="karz" data-k="'+k+'">'+(q.jest?"Usuń i ukarz…":"Ukarz…")+'</button>')
      :s.moja&&s.log?'<button type="button" class="mdb g" data-md="cofnij" data-id="'+(+s.log)+'">Wycofaj</button>':'')+linkiH(q,k,rz)+'</div></article>'}
// czego nie wolno: null = można karać; inaczej zdanie, dlaczego nie (to samo sprawdza baza)
function mozna(o){var u=me()||jaId();if(!o||!o.id)return "Tego konta już nie ma.";if(u&&u.id===o.id)return "To Twoje konto.";if(o.rola==="admin")return "ADMINA nie można ukarać.";if(o.rola&&!adm())return "Moderatora, opiekuna i DEV-a może ukarać tylko ADMIN.";return null}

function rysG(){var h='<div class="mdr" style="margin-bottom:14px" role="group" aria-label="Pokaż">'+FIL.map(function(f){return '<button type="button" class="mdb g'+(S.filtr===f[0]?" on":"")+'" aria-pressed="'+(S.filtr===f[0])+'" data-md="filtr" data-f="'+f[0]+'">'+f[1]+'</button>'}).join("")+'</div>';
  if(!D.g)return h+(ERR.g?blad("g"):czekaj());if(!D.g.length)return h+pusto("Nikogo takiego nie ma",S.szuk?"Sprawdź nick albo zmień filtr.":"Zmień filtr, żeby zobaczyć innych graczy.");
  return h+'<div class="mdc mdtbo"><table class="mdtb"><thead><tr><th scope="col">Gracz</th><th scope="col">Stan konta</th><th scope="col">Strike\'i</th><th scope="col">Skargi na gracza</th><th scope="col"><span class="sr" style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden">Karta</span></th></tr></thead><tbody>'+
    D.g.map(function(o){return '<tr><th scope="row">'+osoba(o)+'</th><td>'+stanZ(o.stan)+'</td><td data-l="Strike\'i">'+(o.stan&&o.stan.strike||0)+' z 3</td><td data-l="Skargi">'+(+o.skargi||0)+'</td><td class="k"><a class="mdb" href="'+H+'/gracz/'+esc(o.id)+'">Karta gracza</a></td></tr>'}).join("")+'</tbody></table></div>'+
    (D.g.length>=40?'<p class="mdm" style="margin-top:12px">Pokazujemy 40 ostatnio aktywnych. Innych znajdziesz po nicku.</p>':'')}

function rysK(){var k=D.k,h='<p style="margin-bottom:12px"><a class="mdlk" href="'+H+(S.skad==="g"?"/gracze":S.skad==="o"?"/odwolania":S.skad==="d"?"/dziennik":"")+'">← Wróć</a></p>';
  if(!k||k.id!==S.uid)return h+(ERR.k?blad("k"):czekaj());var s=k.stan||{},nie=mozna(k),B=function(r,t,p){return '<button type="button" class="mdb'+(p?" p":"")+'" data-md="kara" data-r="'+r+'">'+t+'</button>'},ile=s.strike||0;
  h+='<div class="mdl"><section class="mdc"><div class="mdr">'+osoba(k,"Konto od "+dz(k.od,1)+" · poziom "+(+k.poziom||1)+" · "+wpisy(+k.wpisy||0))+'<div class="mdl r" style="gap:8px;align-items:flex-start">'+stanZ(s)+'<div class="mdkr">'+[1,2,3].map(function(i){return '<i class="'+(i<=ile?"on":"")+'"></i>'}).join("")+'<span>strike: '+ile+' z 3'+(s.znika?', znika '+dz(s.znika,1):'')+'</span></div></div></div>'+
    (s.logowanie?'<p class="mdm">Logowanie na to konto jest wyłączone w Supabase, poza tym panelem. Włączyć je może tylko ADMIN w Supabase.</p>':'')+
    '<div class="mdr">'+(nie?'<span class="mdm">'+nie+'</span>':B("upomnienie","Upomnij")+B("strike","Daj strike")+B("wyciszenie","Wycisz")+(adm()?B("blokada","Zablokuj konto",1):""))+(s.kara&&(!nie||adm())?'<button type="button" class="mdb g" data-md="zdejmij" data-id="'+(+s.kara)+'">'+(s.skutek==="cisza"?"Zdejmij wyciszenie":"Odblokuj konto")+'</button>':'')+(!adm()&&!k.sprawa&&k.rola!=="admin"&&(me()||jaId()||{}).id!==k.id?'<button type="button" class="mdb g" data-md="przek">Przekaż ADMINOWI…</button>':'')+'<a class="mdlk r" href="#/profil/'+encodeURIComponent(k.id)+'">Profil gracza</a></div>'+
    (k.sprawa?'<div class="mdr mdm"><span class="mdz cisza">'+(adm()?"Czeka na Ciebie":"Czeka na ADMINA")+'</span><span>Sprawa od: '+esc(k.sprawa.kto||"moderator")+', '+esc(kiedy(k.sprawa.kiedy))+'</span></div><div class="mdop">'+esc(k.sprawa.opis)+'</div>'+(adm()?'<div class="mdr"><button type="button" class="mdb g" data-md="szam" data-id="'+(+k.sprawa.id)+'">Zamknij bez kary</button><span class="mdm">Kara od Ciebie też zamyka tę sprawę.</span></div>':k.sprawa.moja&&k.sprawa.log?'<div><button type="button" class="mdb g" data-md="cofnij" data-id="'+(+k.sprawa.log)+'">Wycofaj</button></div>':''):'')+'</section>'+
    '<div class="mdg2"><section class="mdc"><h3>Historia kar</h3>'+(k.kary&&k.kary.length?k.kary.map(histH).join(""):'<p class="mdm">Czysta karta. Ten gracz nie dostał jeszcze żadnej kary.</p>')+'</section>'+
    '<div class="mdl"><section class="mdc"><h3>Ostatnio na stronie</h3>'+(k.ostatnio&&k.ostatnio.length?k.ostatnio.map(function(x){return '<div class="mdw"><span>'+esc(x.tresc)+'</span><span class="mdr mdm">'+({w:"Tawerna",o:"Tawerna",c:"Czat Okazji"}[x.obiekt])+', '+esc(kiedy(x.kiedy))+(x.wpis?'<a class="mdlk" href="/tawerna/'+(+x.wpis)+'/'+(x.obiekt==="o"?"#odp-"+(+x.id):"")+'">Zobacz</a>':'')+(nie?'':(k.kary||[]).some(function(y){return !y.cofnieta_at&&y.obiekt===x.obiekt&&String(y.obiekt_id)===String(x.id)})?'<span>kara już była</span>':'<button type="button" class="mdlk" data-md="karaza" data-o="'+x.obiekt+'" data-id="'+(+x.id)+'">Ukarz za to…</button>')+'</span></div>'}).join(""):'<p class="mdm">Nic tu jeszcze nie ma.</p>')+'</section>'+
    '<section class="mdc"><h3>Notatki ekipy</h3><p class="mdm">Widzą je tylko ADMIN i moderatorzy. Gracz ich nie zobaczy.</p>'+(k.notatki||[]).map(function(n){return '<div><div class="mdnt">'+esc(n.tresc)+'</div><div class="mdr mdm">'+esc(n.kto||"")+', '+esc(kiedy(n.kiedy))+(n.moja||adm()?'<button type="button" class="mdlk" data-md="nusun" data-id="'+(+n.id)+'">Usuń</button>':'')+'</div></div>'}).join("")+
    '<label class="mdlab">Nowa notatka<textarea class="mdf" id="mdnotka" rows="2" maxlength="1000">'+esc(S.notka)+'</textarea></label><div><button type="button" class="mdb" data-md="notka">Zapisz notatkę</button></div></section></div></div></div>';return h}
function histH(k){var ko=k.cofnieta_at;return '<div class="mdw'+(ko?" cof":"")+'"><div class="mdr" style="justify-content:space-between"><b>'+karaT(k)+'</b><span class="mdm">'+esc(dz(k.created_at))+'</span></div><span>'+esc(k.powod)+'</span>'+(k.cytat?'<span class="mdm">'+esc(k.gdzie||"")+': „'+esc(k.cytat)+'”</span>':'')+
  '<span class="mdm">'+esc(skutekT(k))+' Decyzja: '+esc(k.dal_nick||"")+'.'+(k.usuniete?' Usunięte treści: '+k.usuniete+'.':'')+'</span>'+
  (ko?'<span class="mdm">Cofnięta '+esc(dz(ko))+(k.cofnal_nick?', '+esc(k.cofnal_nick):'')+'.</span>':k.zdjeta_at?'<span class="mdm">Zdjęta wcześniej, '+esc(dz(k.zdjeta_at))+(k.zdjal_nick?', '+esc(k.zdjal_nick):'')+'.</span>':'')+
  (k.odw_at?'<span class="mdm">Odwołanie: '+({utrzymana:"kara została",zdjeta:"zdjęte ograniczenie",cofnieta:"kara cofnięta"}[k.odw_wynik]||"czeka na ADMINA")+'.</span>':'')+'</div>'}

function rysO(){if(!adm())return '<p class="msg">Odwołania rozpatruje ADMIN.</p>';if(!D.o)return ERR.o?blad("o"):czekaj();if(!D.o.length)return pusto("Brak nowych odwołań","Od jednej kary można odwołać się raz.");
  return '<div class="mdl">'+D.o.map(function(k){var o=k.autor||{},b=k.skutek==="blokada",i=+k.id;
    return '<article class="mdc"><div class="mdr" style="justify-content:space-between"><h3><a href="'+H+'/gracz/'+esc(o.id)+'" style="color:inherit">'+esc(nick(o))+'</a> odwołuje się: '+karaT(k)+'</h3><span class="mdm">wysłane: '+esc(kiedy(k.odw_at))+'</span></div>'+
    '<div class="mdg2"><div class="mdnt" style="white-space:normal"><span class="mdm">Za co kara ('+esc(dz(k.created_at,1))+', '+esc(k.dal_nick||"")+')</span><br>'+(k.cytat?'„'+esc(k.cytat)+'”<br>':'')+esc(k.wiadomosc)+'<br><span class="mdm">'+esc(k.powod)+'. '+esc(skutekT(k))+(k.skutek&&!k.trwa?' Już się skończyła.':'')+'</span></div><div class="mdnt"><span class="mdm">Co pisze gracz</span>\n„'+esc(k.odwolanie)+'”</div></div>'+
    '<label class="mdlab">Odpowiedź dla gracza (nieobowiązkowa)<textarea class="mdf" id="mdodp'+i+'" data-odp="'+i+'" rows="2" maxlength="1000">'+esc(S.odp[i]||"")+'</textarea></label>'+
    '<div class="mdr"><button type="button" class="mdb g" data-md="odw" data-w="utrzymana" data-id="'+i+'">Utrzymaj karę</button>'+(k.trwa?'<button type="button" class="mdb" data-md="odw" data-w="zdjeta" data-id="'+i+'">'+(b?"Odblokuj konto":"Zdejmij wyciszenie")+(k.rodzaj==="strike"?", zostaw strike":", zostaw w historii")+'</button>':'')+'<button type="button" class="mdb p" data-md="odw" data-w="cofnieta" data-id="'+i+'">Cofnij całą karę</button></div></article>'}).join("")+'</div>'}

function rysD(){if(!D.d)return ERR.d?blad("d"):czekaj();if(!D.d.length)return pusto("Dziennik jest pusty","Każda kara, usunięcie i cofnięcie zapisze się tutaj.");
  return '<div class="mdc mdtbo"><table class="mdtb"><thead><tr><th scope="col">Kiedy</th><th scope="col">Kto</th><th scope="col">Co</th><th scope="col">Powód</th><th scope="col"><span class="sr" style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden">Cofnij</span></th></tr></thead><tbody>'+
    D.d.map(function(l){return '<tr><td style="color:var(--muted)">'+esc(kiedy(l.kiedy))+'</td><td>'+esc(l.kto||"")+'</td><td class="s"><b>'+esc(l.opis)+'</b><br>'+(l.kogo?'<a class="mdlk" href="'+H+'/gracz/'+esc(l.kogo)+'">'+esc(l.nick||"Gracz")+'</a>':'<span class="mdm">'+esc(l.nick||"")+'</span>')+'</td><td class="s">'+esc(l.powod||"")+'</td><td class="k">'+(l.moze?'<button type="button" class="mdb g" data-md="cofnij" data-id="'+(+l.id)+'">Cofnij</button>':l.cofniete?'<span class="mdm">cofnięte'+(l.cofnal?': '+esc(l.cofnal):'')+'</span>':'')+'</td></tr>'}).join("")+'</tbody></table></div>'+
    (D.d.length%40===0&&!D.dk?'<p style="margin-top:14px"><button type="button" class="mdb" data-md="starsze">Pokaż starsze</button></p>':'')}

function rysZ(){return '<div class="mdl"><div class="mdc mdtbo"><table class="mdtb"><thead><tr><th scope="col">Kara</th><th scope="col">Co się dzieje</th><th scope="col">Na ile</th><th scope="col">Kto może ją dać</th></tr></thead><tbody>'+
  [["Upomnienie","Gracz dostaje wiadomość z zasadą, którą złamał. Nic mu nie blokujemy.","zostaje w historii","moderator i ADMIN"],["Strike 1","Wyciszenie: może czytać i pobierać, nie może pisać.","1 dzień","moderator i ADMIN"],["Strike 2","Wyciszenie, tylko dłuższe.","7 dni","moderator i ADMIN"],["Strike 3","Blokada konta. Po zalogowaniu widzi tylko powód i odwołanie.","30 dni albo na stałe","tylko ADMIN"],["Samo wyciszenie","Gdy ktoś się zagalopował i wystarczy przerwa, bez strike'a.","od 1 do 30 dni","moderator do 7 dni, ADMIN do 30"],["Blokada od razu","Spamboty, oszustwa, groźne pliki. Bez czekania na trzy strike'i.","7 dni, 30 dni albo na stałe","tylko ADMIN"]].map(function(x){return '<tr><th scope="row">'+x[0]+'</th><td class="s">'+x[1]+'</td><td data-l="Na ile">'+x[2]+'</td><td data-l="Kto">'+x[3]+'</td></tr>'}).join("")+'</tbody></table></div>'+
  '<section class="mdc"><h3>Zawsze obowiązuje</h3><ul class="mdul"><li>Strike znika sam po 90 dniach, jeśli gracz nie dostanie następnego.</li><li>Gracz zawsze widzi powód kary, jej koniec i swój wpis, którego dotyczy.</li><li>Od każdej kary można odwołać się raz. Odwołania rozpatruje ADMIN.</li><li>Gdy potrzebna jest blokada albo trzeci strike, moderator klika „Przekaż ADMINOWI” i opisuje sprawę.</li><li>Nikt nie może ukarać ADMINA. Moderatora, opiekuna i DEV-a może ukarać tylko ADMIN.</li><li>Wyciszony gracz dalej może czytać, pobierać, oceniać, głosować i zgłaszać gry.</li><li>Każda decyzja trafia do Dziennika i da się ją cofnąć. Usunięte treści można przywrócić przez 30 dni.</li></ul></section></div>'}

// ---------- dane ----------
function rpc(n,a){return sb.rpc(n,a||{}).then(function(r){if(r.error)throw r.error;return r.data})}
function errT(e){return plMsg(e&&(e.message||e)||"Coś poszło nie tak.")}
function pob(k,n,a,po){var nr=NR[k]=(NR[k]||0)+1;return rpc(n,a).then(function(d){if(NR[k]!==nr)return;ERR[k]="";po(d);pamZap();if(onMd)rys()},function(e){if(NR[k]!==nr)return;ERR[k]=errT(e);if(onMd)rys()})}
function laduj(t){if(!me()||!isMod())return;t=t||S.tab;
  if(t==="q")return pob("q","mod_kolejka",{},function(d){D.q=d||[]});
  if(t==="o")return adm()?pob("o","mod_odwolania",{},function(d){D.o=d||[]}):null;
  if(t==="g"){var wsz=S.filtr==="all"&&!S.szuk;return pob("g","mod_gracze",{p_q:S.szuk,p_filtr:S.filtr},function(d){D.g=d||[];if(wsz)gAll=D.g})}
  if(t==="k"&&S.uid)return pob("k","mod_karta",{p_kto:S.uid},function(d){D.k=d});
  if(t==="d")return pob("d","mod_dziennik_lista",{},function(d){D.d=d||[];D.dk=0})}
function poZmianie(){laduj();if(S.tab!=="q")laduj("q");if(adm()&&S.tab!=="o")laduj("o")}

// ---------- wejście: adres → zakładka ----------
function pokaz(h){pamCzyt();var p=String(h||gpH()).slice(H.length+1).split("/"),t=TAB[p[0]]||"q",id=t==="k"&&/^[0-9a-f-]{36}$/i.test(p[1]||"")?p[1].toLowerCase():null;if(t==="k"&&!id)t="g";
  if(t==="k"&&S.tab!=="k")S.skad=S.tab;if(id!==S.uid)S.notka="";var zm=t!==S.tab||id!==S.uid;S.tab=t;S.uid=id;if(zm){ERR[t]="";if($("mdview"))$("mdview").__zm=1}rys();laduj();if(t!=="q"&&!D.q)laduj("q");if(adm()&&t!=="o"&&!D.o)laduj("o")}

// ---------- komunikat z „Cofnij” ----------
function toast(t,log,err){var e=$("mdtoast");if(e)e.remove();clearTimeout(TT);e=document.createElement("div");e.id="mdtoast";e.setAttribute("role",err?"alert":"status");e.className=(log?"":"sam")+(err?" err":"");e.innerHTML='<span>'+esc(t)+'</span>'+(log?'<button type="button" data-md="cofnij" data-id="'+(+log)+'">Cofnij</button>':'');document.body.appendChild(e);
  var kon=function(){clearTimeout(TT);TT=setTimeout(function(){e.remove()},err?9000:log?8000:4500)};e.addEventListener("pointerenter",function(){clearTimeout(TT)});e.addEventListener("focusin",function(){clearTimeout(TT)});e.addEventListener("pointerleave",kon);e.addEventListener("focusout",kon);kon()}
function rob(b,f){if(b){if(b.disabled)return;b.disabled=true}return f().catch(function(e){toast(errT(e),0,1)}).then(function(){if(b&&b.isConnected)b.disabled=false})}

// ---------- okienko „Kara dla…” ----------
function zgadnij(p){p=String(p||"").toLowerCase();return /spam|reklam|sprzeda/.test(p)?1:/18\+|porn|nago|erot/.test(p)?2:/oszu|scam|wirus|link|wyłudz/.test(p)?3:/podszyw/.test(p)?4:0}
function okno(o,rodzaj,tr,pow){if(DLG)DLG.remove();var s=o.stan||{},nast=Math.min(3,(s.strike||0)+1),a=adm(),p=pow!=null?pow:0,X={r:rodzaj,p:p,dni:null,msg:POW[p][1]};
  if(tr&&a&&(p===1||p===3)&&Date.now()-new Date(o.od)<7*864e5)X.r="blokada";   // świeże konto ze spamem albo oszustwem: od razu propozycja blokady (można zmienić)
  if(X.r==="strike"&&nast===3&&!a)X.r="wyciszenie";
  var KA=[["upomnienie","Upomnienie","Sama wiadomość. Zostaje w historii, nic nie blokuje."],["strike","Strike "+nast+" z 3",nast===1?"Wyciszenie na 1 dzień. Zniknie po 90 dniach.":nast===2?"Wyciszenie na 7 dni. Zniknie po 90 dniach.":a?"Trzeci strike to blokada konta.":"Trzeci strike to blokada konta. Daje ją ADMIN, więc przekaż mu sprawę.",nast===3&&!a],
    ["wyciszenie","Wyciszenie","Może czytać i pobierać, nie może pisać."],["blokada","Blokada konta",a?"Po zalogowaniu widzi tylko powód i odwołanie.":"Daje ją ADMIN, więc przekaż mu sprawę.",!a]];
  var d=DLG=document.createElement("dialog");d.className="mddl";d.setAttribute("aria-labelledby","mddh");
  var PR=function(t,x,on,k,ak){return '<button type="button" class="mdb g'+(on?" on":"")+'" aria-pressed="'+!!on+'" data-dl="'+ak+'" data-v="'+x+'">'+t+'</button>'};
  d.innerHTML='<div class="mdr" style="align-items:flex-start;flex-wrap:nowrap;justify-content:space-between"><div><h2 id="mddh">Kara dla '+esc(nick(o))+'</h2><p class="mdm">Teraz: '+esc(stan(s)[1].replace(/^./,function(m){return m.toLowerCase()}))+(s.skutek&&s.strike?", strike: "+s.strike+" z 3":"")+'</p></div><button type="button" class="mdb g" data-dl="x" aria-label="Zamknij" style="padding:0;width:44px;flex:none">✕</button></div>'+
    (tr?'<div class="mdtr" style="font-size:15.5px;max-height:110px;overflow:auto">'+esc(tr.tresc)+'</div>':'')+
    '<div class="g"><b id="mddz">Za co</b><div class="w" role="group" aria-labelledby="mddz">'+POW.map(function(x,i){return PR(x[0],i,X.p===i,0,"p")}).join("")+'</div></div>'+
    '<div class="g"><b id="mddk">Jaka kara</b><div class="kk" role="group" aria-labelledby="mddk">'+KA.map(function(x){return '<button type="button" class="mdo" data-dl="r" data-v="'+x[0]+'"'+(x[3]?" disabled":"")+'><i aria-hidden="true"></i><span><b>'+x[1]+'</b><small>'+x[2]+'</small></span></button>'}).join("")+'</div></div>'+
    '<div class="g" id="mddcz"><b id="mddn">Na jak długo</b><div class="w" role="group" aria-labelledby="mddn"></div></div>'+
    '<label class="g"><b>Wiadomość dla gracza</b><textarea class="mdf" id="mddm" rows="3" maxlength="1000"></textarea></label>'+
    '<div>'+(tr?'<label class="mdch"><input type="checkbox" id="mddu" checked>'+(tr.obiekt==="w"?"Usuń ten wpis (razem z odpowiedziami)":tr.obiekt==="o"?"Usuń tę odpowiedź":"Usuń tę wiadomość")+'</label>':'')+'<label class="mdch"><input type="checkbox" id="mdda"'+(X.r==="blokada"&&tr&&p===1?" checked":"")+'>Usuń też wszystkie wpisy tej osoby z ostatnich 24 godzin (na spam)</label></div>'+
    '<p class="msg err" id="mdde" role="alert" style="margin:0"></p><div class="kon"><button type="button" class="mdb g" data-dl="x">Anuluj</button><button type="button" class="mdb p" data-dl="ok"></button></div>';
  var q=function(x){return d.querySelector(x)},czasy=function(){return X.r==="wyciszenie"?(a?[1,3,7,30]:[1,3,7]):X.r==="blokada"?[7,30,0]:X.r==="strike"&&nast===3?[30,0]:null};
  function ust(){var c=czasy();if(c&&c.indexOf(X.dni)<0)X.dni=X.r==="wyciszenie"?1:X.r==="blokada"?0:30;
    d.querySelectorAll('[data-dl="p"]').forEach(function(b){var on=+b.getAttribute("data-v")===X.p;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
    d.querySelectorAll('[data-dl="r"]').forEach(function(b){var on=b.getAttribute("data-v")===X.r;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
    q("#mddcz").style.display=c?"":"none";if(c)wstaw(q("#mddcz .w"),c.map(function(n){return PR(n===0?"na stałe":n===1?"1 dzień":n+" dni",n,X.dni===n,0,"d")}).join(""));
    q('[data-dl="ok"]').textContent=X.r==="upomnienie"?"Wyślij upomnienie":X.r==="strike"?"Daj strike "+nast:X.r==="wyciszenie"?"Wycisz "+naDni(X.dni):"Zablokuj "+naDni(X.dni)}
  q("#mddm").value=X.msg;ust();
  d.addEventListener("click",function(e){if(obok(e,d,q("#mddm").value===X.msg))return;
    var b=e.target.closest("[data-dl]");if(!b||b.disabled)return;var c=b.getAttribute("data-dl"),v=b.getAttribute("data-v");
    if(c==="x")return d.close();
    if(c==="p"){var ta=q("#mddm"),wl=ta.value.trim()&&ta.value!==X.msg;X.p=+v;if(!wl){X.msg=POW[X.p][1];ta.value=X.msg}if(!ta.value)ta.focus();return ust()}   // własna treść zostaje przy zmianie powodu
    if(c==="r"){if(X.r!==v)X.dni=-1;X.r=v;return ust()}if(c==="d"){X.dni=+v;return ust()}
    if(c==="ok"){var er=q("#mdde"),m=q("#mddm").value.trim();er.textContent="";if(m.length<5){er.textContent="Napisz krótko, co było nie tak. Gracz zobaczy tę wiadomość.";q("#mddm").focus();return}
      b.disabled=true;rpc("mod_ukarz",{p_kto:o.id,p_rodzaj:X.r,p_dni:czasy()?X.dni:null,p_powod:POW[X.p][0],p_wiadomosc:m,p_obiekt:tr?tr.obiekt:null,p_id:tr?tr.id:null,p_usun:!!(tr&&q("#mddu").checked),p_usun24:q("#mdda").checked}).then(function(w){
        d.close();if(D.q)D.q=D.q.filter(function(x){return !(tr&&x.obiekt===tr.obiekt&&x.id===tr.id&&(a||!x.sprawa))&&!(a&&x.sprawa&&x.autor&&x.autor.id===o.id)});rys();toast((w.nick||"Gracz")+": "+String(w.opis||"kara").replace(/^./,function(z){return z.toLowerCase()})+(w.usuniete?", usunięte treści: "+w.usuniete:""),w.log);poZmianie()},function(e){b.disabled=false;er.textContent=errT(e)})}});
  otworz(d);(q('[data-dl="p"].on')||q("button")).focus()}
function obok(e,d,czyste){if(e.target!==d)return false;var r=d.getBoundingClientRect();if(czyste&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();return true}   // klik obok zamyka, chyba że ktoś już coś napisał
function otworz(d){d.addEventListener("close",function(){d.remove();if(DLG===d)DLG=null});document.body.appendChild(d);d.showModal()}

// ---------- okienko „Przekaż ADMINOWI” (moderator) ----------
function przekaz(o,tr){if(DLG)DLG.remove();var d=DLG=document.createElement("dialog"),q=function(x){return d.querySelector(x)};d.className="mddl";d.setAttribute("aria-labelledby","mddh");
  d.innerHTML='<div class="mdr" style="align-items:flex-start;flex-wrap:nowrap;justify-content:space-between"><div><h2 id="mddh">Przekaż ADMINOWI: '+esc(nick(o))+'</h2><p class="mdm">ADMIN dostanie Twój opis i zdecyduje. Do tego czasu sprawa czeka na liście.</p></div><button type="button" class="mdb g" data-dl="x" aria-label="Zamknij" style="padding:0;width:44px;flex:none">✕</button></div>'+
    (tr?'<div class="mdtr" style="font-size:15.5px;max-height:110px;overflow:auto">'+esc(tr.tresc)+'</div>':'')+
    '<label class="g"><b>Co się stało i czego potrzebujesz?</b><textarea class="mdf" id="mddm" rows="4" maxlength="500" placeholder="Np. trzeci raz wrzuca reklamy, proszę o blokadę konta."></textarea></label>'+
    (mozna(o)?'':'<p class="mdm" style="margin:0">Jeśli gracz przeszkadza innym już teraz, możesz go od razu wyciszyć na najwyżej 7 dni. Sprawa dalej będzie czekać na ADMINA.</p>')+
    '<p class="msg err" id="mdde" role="alert" style="margin:0"></p><div class="kon"><button type="button" class="mdb g" data-dl="x">Anuluj</button><button type="button" class="mdb p" data-dl="ok">Przekaż ADMINOWI</button></div>';
  d.addEventListener("click",function(e){if(obok(e,d,!q("#mddm").value.trim()))return;var b=e.target.closest("[data-dl]");if(!b||b.disabled)return;if(b.getAttribute("data-dl")==="x")return d.close();
    var er=q("#mdde"),m=q("#mddm").value.trim();er.textContent="";if(m.length<5){er.textContent="Napisz krótko, o co chodzi. ADMIN zobaczy ten opis.";q("#mddm").focus();return}
    b.disabled=true;rpc("mod_przekaz",{p_kto:o.id,p_opis:m,p_obiekt:tr?tr.obiekt:null,p_id:tr?tr.id:null}).then(function(log){d.close();toast("Sprawa przekazana ADMINOWI",log);poZmianie()},function(e){b.disabled=false;er.textContent=errT(e)})});
  q("#mddm").addEventListener("input",function(){q("#mdde").textContent=""});otworz(d);q("#mddm").focus()}

// ---------- kliknięcia ----------
function znajdzQ(k){return (D.q||[]).filter(function(q){return klucz(q)===k})[0]}
function trQ(q){return q.obiekt&&q.jest!==false?{obiekt:q.obiekt,id:q.id,tresc:(q.tytul?q.tytul+". ":"")+(q.tresc||"")}:null}
document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest("[data-md]");if(!b)return;var a=b.getAttribute("data-md"),id=+b.getAttribute("data-id"),k=b.getAttribute("data-k"),q=k&&znajdzQ(k);
  if(a==="ponow"){ERR[S.tab]="";rys();laduj();return}
  if(!me()||!isMod())return;
  if(a==="rozw"){S.rozw[k]=!S.rozw[k];rys();var n=V.querySelector('[data-md="rozw"][data-k="'+k+'"]');if(n)n.focus({preventScroll:true});return}
  if((a==="zostaw"||a==="usun")&&q){rob(b,function(){return rpc(a==="usun"?"mod_usun":"mod_zostaw",{p_obiekt:q.obiekt,p_id:q.id}).then(function(log){D.q=D.q.filter(function(x){return x!==q});rys();toast(a==="usun"?"Usunięte, bez kary":"Skarga odrzucona, treść zostaje",log);poZmianie()})});return}
  if(a==="karz"&&q)return okno(q.autor,"strike",trQ(q),zgadnij((q.powody||[]).join(" ")+(q.sprawa?" "+q.sprawa.opis:"")));
  if(a==="przek"){if(q)przekaz(q.autor,trQ(q));else if(!k&&D.k)przekaz(D.k,null);return}
  if((a==="szam"||a==="susun")&&(q||id)){var sid=q?q.sprawa.id:id;rob(b,function(){return rpc("mod_sprawa_zamknij",{p_id:sid,p_usun:a==="susun"}).then(function(log){if(D.q)D.q=D.q.filter(function(x){return !x.sprawa||x.sprawa.id!==sid});rys();toast(a==="susun"?"Usunięte, sprawa zamknięta bez kary":"Sprawa zamknięta bez kary",log);poZmianie()})});return}
  if(a==="kara"&&D.k)return okno(D.k,b.getAttribute("data-r"));
  if(a==="karaza"&&D.k){var o=b.getAttribute("data-o"),w=(D.k.ostatnio||[]).filter(function(x){return x.obiekt===o&&+x.id===id})[0];if(w)okno(D.k,"strike",w);return}
  if(a==="zdejmij"){rob(b,function(){return rpc("mod_zdejmij",{p_kara:id}).then(function(log){toast("Kara zdjęta wcześniej",log);poZmianie()})});return}
  if(a==="cofnij"){var t=$("mdtoast");rob(b,function(){return rpc("mod_cofnij",{p_log:id}).then(function(){if(t)t.remove();toast("Cofnięte");poZmianie()})});return}
  if(a==="filtr"){S.filtr=b.getAttribute("data-f");D.g=S.filtr==="all"&&!S.szuk?gAll:null;ERR.g="";rys();laduj("g");return}
  if(a==="notka"){var ta=$("mdnotka"),x=ta.value.trim();if(!x){ta.focus();return}rob(b,function(){return rpc("mod_notatka",{p_kto:S.uid,p_tresc:x}).then(function(){S.notka="";ta.value="";return laduj("k")})});return}
  if(a==="nusun"){if(!uzbroj(b,"Na pewno usunąć?"))return;rob(b,function(){return rpc("mod_notatka_usun",{p_id:id}).then(function(){return laduj("k")})});return}
  if(a==="odw"){if(!uzbroj(b,"Kliknij jeszcze raz"))return;rob(b,function(){return rpc("mod_odwolanie",{p_kara:id,p_wynik:b.getAttribute("data-w"),p_odp:S.odp[id]||""}).then(function(){delete S.odp[id];D.o=(D.o||[]).filter(function(x){return +x.id!==id});rys();toast("Odpowiedź wysłana, gracz dostanie powiadomienie");poZmianie()})});return}
  if(a==="starsze"){rob(b,function(){var L=D.d,nr=NR.d;return rpc("mod_dziennik_lista",{p_przed:L[L.length-1].id}).then(function(d){if(NR.d!==nr)return;D.dk=!d.length;D.d=L.concat(d);rys()})});return}});
// tego nie da się cofnąć, więc drugie kliknięcie potwierdza
function uzbroj(b,t){if(b.__uz)return true;b.__uz=b.textContent;b.textContent=t;setTimeout(function(){if(b.isConnected&&b.__uz){b.textContent=b.__uz;b.__uz=""}},4000);return false}
var ST=0;document.addEventListener("input",function(e){var t=e.target;if(!t||!V||!V.contains(t))return;
  if(t.id==="mdnotka")S.notka=t.value;else if(t.getAttribute("data-odp"))S.odp[t.getAttribute("data-odp")]=t.value;
  else if(t.id==="mdszuk"){S.szuk=t.value.trim();clearTimeout(ST);ST=setTimeout(function(){NR.g=(NR.g||0)+1;if(S.tab!=="g"){gpGo(H+"/gracze")}else laduj("g")},300)}});
// nowe skargi same: co minutę i po powrocie na kartę (tylko gdy panel jest otwarty)
function odsw(){if(!document.hidden&&onMd&&me()&&isMod()&&!DLG){laduj("q");if(adm())laduj("o");if(S.tab==="k")laduj("k")}}
setInterval(odsw,6e4);document.addEventListener("visibilitychange",odsw);
window.GPMOD={pokaz:pokaz};if(typeof onMd!=="undefined"&&onMd)pokaz();
})();
