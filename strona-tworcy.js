// ====== „EDYTUJ STRONĘ” (#/panel/strona[/<klucz>], 30.12.2026) – twórca sam zmienia swoją stronę /tworca/<klucz>/ ======
// index.html wczytuje ten plik dopiero przy wejściu w edycję (tylko DEV z grupą i ADMIN). Uprawnień pilnuje baza: tworca_strona_zapisz, tworca_strona_historia (repo bota: pulpit/strona-tworcy.sql),
// logo wgrywa funkcja „zrzuty” (akcja „logo”). Zapis idzie od razu, bez zatwierdzania (decyzja właściciela); stronę przebudowuje automat (sync.mjs → dane/tworcy-strony.json → gry.mjs).
// Pamięć (kasowana przy wylogowaniu – snapClear): stw.c = ostatnio wczytane dane, stw.d = niezapisane zmiany, stw.z = świeży zapis (pasek na /tworca/<klucz>/).
if(!window.gpH){window.gpH=function(){return location.hash};window.gpGo=function(w){location.hash=w}}   // (30.12) karta otwarta jeszcze przed wgraniem prawdziwych adresów (gpH/gpGo są w index.html)
(function(){"use strict";
if(window.GPSTW)return;
var MAKS={opis:400,linki:10,ekipa:40,n:40,r:60,u:300},S=null,V=null,T0=0,ODST=0;
var IK={dc:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.028C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.042-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.009c.12.099.246.198.373.292a.077.077 0 0 1-.007.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.363 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.331c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z"/></svg>',
 yt:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z"/></svg>',
 kawa:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v2M14 2v2M6 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/></svg>',
 fb:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/></svg>',
 ig:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
 tw:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0 1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z"/></svg>',
 x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',tt:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>',
 www:'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/></svg>'};
var NZ={dc:"Discord",yt:"Kanał YouTube",kawa:"Postaw kawę",fb:"Facebook",ig:"Instagram",tw:"Twitch",tt:"TikTok",x:"X",www:"Strona twórcy"};
// to samo rozpoznawanie co w scripts/tworcy.mjs
function typ(u){return /discord\.(gg|com)/i.test(u)?"dc":/youtube\.com|youtu\.be/i.test(u)?"yt":/buycoffee|buymeacoffee|ko-fi|patronite|zrzutka|tipply|paypal|suppi\.pl/i.test(u)?"kawa":/facebook\.com|fb\.com/i.test(u)?"fb":/instagram\.com/i.test(u)?"ig":/twitch\.tv/i.test(u)?"tw":/tiktok\.com/i.test(u)?"tt":/^(https:\/\/)?(www\.)?(x|twitter)\.com\//i.test(u)?"x":"www"}
function pelny(u){u=String(u||"").trim();return u&&!/^[a-z][a-z0-9+.-]*:/i.test(u)?"https://"+u:u.replace(/^http:/i,"https:")}
function dobry(u){u=pelny(u);return u.length<=MAKS.u&&/^https:\/\/[^\][\s"'<>\\/.]+(\.[^\][\s"'<>\\/.]+)+([/?#][^\s"'<>\\]*)?$/i.test(u)}
function host(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return u}}
function $(i){return document.getElementById(i)}
function kop(o){return JSON.parse(JSON.stringify(o))}
function lit(n){return (String(n||"").replace(/[^\p{L}\p{N}]/gu,"").charAt(0).toUpperCase())||"?"}

// ---------- wygląd (kolory z motywu strony) ----------
var st=document.createElement("style");st.textContent=
".stw{--sz:#e0485a;font-size:16px;line-height:1.5}.stw h2,.stw h3,.stw p{margin:0}.stw [hidden]{display:none!important}"+
".stw-hd{display:flex;align-items:flex-end;gap:14px 20px;flex-wrap:wrap;margin:4px 0 22px}.stw-hd>div:first-child{flex:1 1 300px}.stw-hd small{display:block;font-size:15px;color:var(--muted)}.stw-hd small a{color:inherit}.stw-hd small a:hover{color:var(--accent)}.stw-hd h2{font-size:clamp(28px,2.6vw,38px);line-height:1.1;letter-spacing:-.03em;font-weight:800;margin-top:2px}"+
".stw .btn{min-height:44px;box-sizing:border-box;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}.stw .btn[disabled]{opacity:.55;cursor:default}.stw-bt{display:flex;flex-wrap:wrap;gap:10px;align-items:center}"+
".stw-2{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:24px;align-items:start}.stw-f{display:flex;flex-direction:column;gap:16px;min-width:0}"+
".stw-k{background:var(--surface);border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:14px;min-width:0}.stw-k h3{font-size:20px;line-height:1.25;letter-spacing:-.015em}.stw-m{color:var(--muted);font-size:15px}.stw-k h3+.stw-m{margin-top:-8px}"+
".stw input[type=text],.stw input[type=url],.stw textarea{font:inherit;font-size:16px;width:100%;box-sizing:border-box;min-width:0;min-height:46px;padding:0 14px;border-radius:12px;background:var(--bg);color:var(--text);border:1px solid var(--line);transition:border-color .15s}.stw textarea{padding:12px 14px;line-height:1.5;resize:vertical;min-height:126px;display:block}.stw :is(input,textarea):hover{border-color:var(--accent)}.stw :is(input,textarea):focus-visible{outline:2px solid var(--accent);outline-offset:1px}.stw :is(input,textarea)::placeholder{color:var(--muted);opacity:1}.stw input.zle{border-color:var(--sz)}"+
".stw label.nl{font-weight:600;display:block;margin-bottom:6px}.stw-zn{display:block;text-align:right;font-size:14px;color:var(--muted);margin-top:6px}"+
".stw-lg{display:flex;align-items:center;gap:16px;flex-wrap:wrap}.stw-lg>div{flex:1 1 200px;display:flex;flex-direction:column;gap:8px}.stw-av{flex:none;display:grid;place-items:center;font-weight:800;object-fit:cover;color:#1f1513;background:linear-gradient(135deg,#f2c14e,#e8905f)}img.stw-av{background:none}.stw-av.a{width:88px;height:88px;border-radius:22px;font-size:40px}.stw-av.b{width:64px;height:64px;border-radius:16px;font-size:30px}.stw-av.c{width:40px;height:40px;border-radius:50%;font-size:17px}.stw-av.czek{opacity:.5}"+
".stw-l{display:grid;grid-template-columns:22px minmax(0,1fr) 44px 44px;gap:4px 8px;align-items:center;grid-template-areas:\"a b c d\" \". e e e\"}.stw-l>.i{grid-area:a;display:flex}.stw-l>input{grid-area:b}.stw .stw-l>.w{grid-area:c}.stw .stw-l>.u{grid-area:d}.stw-l>small{grid-area:e;font-size:14px;color:var(--muted)}.stw-l>small.zle{color:var(--sz)}.stw-i svg,.stw-l>.i svg{width:22px;height:22px}"+
".stw .ib{all:unset;box-sizing:border-box;cursor:pointer;width:44px;height:44px;border-radius:12px;border:1px solid var(--line);color:var(--muted);display:grid;place-items:center;transition:border-color .15s,color .15s}.stw .ib:hover,.stw .ib:focus-visible{border-color:var(--accent);color:var(--accent)}.stw .ib svg{width:18px;height:18px}"+
".stw-o{display:flex;align-items:flex-start;gap:8px}.stw-o>div{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) minmax(0,1.6fr);gap:8px}"+
".stw .i-dc{color:#8f9cff}.stw .i-yt{color:#ff3355}.stw .i-fb{color:#4b8ff7}.stw .i-ig{color:#f0507f}.stw .i-tw{color:#a970ff}.stw :is(.i-kawa,.i-www){color:var(--accent)}"+
".stw-st{font-size:15px;color:var(--muted)}.stw-st.zle{color:var(--sz)}.stw-st.ok{color:color-mix(in srgb,#2fb36a 78%,var(--text))}"+
".stw-uw{padding:14px 16px;border-radius:14px;border:1px solid color-mix(in srgb,#d9922a 60%,transparent);background:color-mix(in srgb,#d9922a 12%,var(--surface));display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin:0 0 16px}.stw-uw>span{flex:1 1 260px}.stw-uw.ok{border-color:color-mix(in srgb,#2fb36a 60%,transparent);background:color-mix(in srgb,#2fb36a 12%,var(--surface))}"+
".stw-p{position:sticky;top:calc(var(--hh,64px) + 16px);display:flex;flex-direction:column;gap:10px;min-width:0}.stw-p>b{font-weight:600;color:var(--muted);font-size:15px}.stw-pr{border:1px solid var(--line);border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:18px;min-width:0}.stw-ph{display:flex;gap:14px;align-items:center}.stw-ph strong{display:block;font-size:23px;line-height:1.15;letter-spacing:-.02em;overflow-wrap:anywhere}.stw-ph small{color:var(--muted);font-size:15px}.stw-po{white-space:pre-line;overflow-wrap:anywhere}"+
".stw-ch{display:flex;flex-wrap:wrap;gap:8px}.stw-ch a{display:inline-flex;align-items:center;gap:8px;min-height:44px;box-sizing:border-box;padding:0 14px;border-radius:12px;border:1px solid transparent;background:var(--surface);color:var(--text);font-weight:600;font-size:15px;text-decoration:none;max-width:100%;overflow-wrap:anywhere;transition:border-color .15s,transform .15s}.stw-ch a:hover{border-color:var(--accent);transform:translateY(-2px)}.stw-ch svg{width:20px;height:20px;flex:none}"+
".stw-pe{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}.stw-pe>div{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:var(--surface);min-width:0}.stw-pe span:last-child{min-width:0;overflow-wrap:anywhere;line-height:1.3}.stw-pe small{display:block;color:var(--muted);font-size:14px}.stw-p h4{margin:0 0 10px;font-size:19px}"+
".stw-hi{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}.stw-hi li{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:10px 0;border-top:1px solid var(--line)}.stw-hi li>div{flex:1 1 220px;min-width:0}.stw-hi small{display:block;color:var(--muted);font-size:14px}"+
".stw .tel{display:none}"+
"@media(max-width:900px){.stw-2{grid-template-columns:minmax(0,1fr)}.stw .tel{display:inline-flex}.stw-p{position:static;display:none}.stw.pv .stw-f{display:none}.stw.pv .stw-p{display:flex}.stw-k{padding:18px 16px}.stw-hd{align-items:stretch}.stw-hd .stw-bt{display:none}.stw-l{grid-template-areas:\"a b b b\" \". e c d\";gap:8px}.stw-o>div{grid-template-columns:minmax(0,1fr)}.stw-o{padding-bottom:14px;border-bottom:1px solid var(--line)}}";
document.head.appendChild(st);
var IX='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',IU='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

// ---------- pamięć ----------
function uid(){var u=me()||jaId();return u&&u.id}
function pam(k){try{var c=JSON.parse(localStorage.getItem(k)||"null");return c&&c.u===uid()&&c.k||{}}catch(e){return {}}}
function pamZap(k,kl,v){var u=uid();if(!u)return;try{var m=pam(k);if(v)m[kl]=v;else delete m[kl];if(Object.keys(m).length)localStorage.setItem(k,JSON.stringify({u:u,k:m}));else localStorage.removeItem(k)}catch(e){}}

// ---------- czyja strona ----------
function moje(){if(roleLoaded)return isAdmin()?null:(isDev()?myGrp:[]);try{var c=JSON.parse(localStorage.getItem("ja.c")||"null");return c&&c.r==="admin"?null:(c&&c.r==="dev"&&c.g)||[]}catch(e){return []}}   // null = ADMIN, każda strona
function grupy(){var m=moje()||dstListaGr();return m.map(function(x){return String(x||"").trim()}).filter(Boolean)}
function osobyG(g){var a=function(o){return (Array.isArray(o.tworcy)?o.tworcy:[]).map(function(x){return typeof x==="string"?x:x&&x.name||""}).concat(String(o.author||"").split(/\s*,\s*/))},w=a(g);(Array.isArray(g.spolszczenia)?g.spolszczenia:[]).forEach(function(s){if(s)w=w.concat(a(s))});return w.map(function(x){return String(x).replace(/\s+i inni$/i,"").trim()})}
function info(k){var n=0,nz="";items.forEach(function(g){var o=osobyG(g).filter(function(x){return slug(x)===k});if(o.length){n++;nz=nz||o[0]}});return {n:n,nazwa:grupy().filter(function(g){return slug(g)===k})[0]||nz||k}}

// ---------- dane ----------
var PUSTE={opis:"",logo:"",linki:[],ekipa:[]};
function zWiersza(w){return {opis:w.opis||"",logo:w.logo||"",linki:(w.linki||[]).slice(),ekipa:(w.ekipa||[]).map(function(o){return {n:o.n||"",r:o.r||"",k:o.k||""}})}}
// strona, której twórca jeszcze nie zapisał: to, co wpisaliśmy my (dane/tworcy.json)
function zPliku(T,k){var t=T&&T[k];if(!t)return kop(PUSTE);var kawa=function(o){var x=T[slug(o.w||o.n)];x=(x&&x.linki||[]).filter(function(y){return y&&/^https:/.test(y.u)&&typ(y.u)==="kawa"})[0];return x?x.u:""};
  return {opis:"",logo:"",linki:(t.linki||[]).map(function(x){return x.u}).filter(Boolean),ekipa:(t.ekipa||[]).map(function(o){return {n:o.n||"",r:o.r||"",k:kawa(o)}})}}
function czyste(d){return {opis:d.opis.replace(/\r/g,"").trim(),logo:d.logo,linki:d.linki.map(pelny).filter(Boolean),ekipa:d.ekipa.map(function(o){return {n:o.n.trim(),r:o.r.trim(),k:pelny(o.k)}}).filter(function(o){return o.n||o.r||o.k})}}
function zmiany(){return !!S&&JSON.stringify(czyste(S.d))!==JSON.stringify(czyste(S.b))}

async function wczytaj(){var s=S,k=s.k;if(!CM||!me()||s.ld)return;s.ld=1;
  try{var r=await Promise.all([sb.from("tworca_strony").select("klucz,opis,logo,linki,ekipa,zmieniono").eq("klucz",k).maybeSingle(),fetch("/dane/tworcy.json",{cache:"no-cache"}).then(function(x){if(!x.ok)throw new Error("HTTP "+x.status);return x.json()})]);
    if(r[0].error)throw r[0].error;var w=r[0].data||null,start=zPliku(r[1],k),b=w?zWiersza(w):start,z=w?w.zmieniono:null;
    pamZap("stw.c",k,{b:b,z:z,s:start});if(S!==s)return;s.start=start;s.err="";
    if(!s.b){s.b=b;s.z=z;s.d=kop(b);szkic();rysuj()}
    else if(JSON.stringify(s.b)!==JSON.stringify(b)||s.z!==z){if(zmiany())s.nowsza={b:b,z:z};else{s.nowsza=null;s.d=kop(b);s.b=b;s.z=z;s.lokal=""}rysuj()}}
  catch(e){if(S===s){s.err=blad(e);if(!s.b)rysuj()}}
  s.ld=0}
// niezapisane zmiany z poprzedniej wizyty
function szkic(){var p=pam("stw.d")[S.k];if(!p||!p.d)return;if(JSON.stringify(czyste(p.d))===JSON.stringify(czyste(S.b))){pamZap("stw.d",S.k);return}
  S.d=p.d;S.zSzkicu=1;if(p.z!==S.z){S.nowsza={b:S.b,z:S.z};S.z=p.z}}
function zapiszSzkic(){clearTimeout(T0);var s=S;T0=setTimeout(function(){pamZap("stw.d",s.k,zmianyS(s)?{d:s.d,z:s.z}:null)},300)}
function zmianyS(s){return JSON.stringify(czyste(s.d))!==JSON.stringify(czyste(s.b))}
function blad(e){var t=String(e&&e.message||e||"");return /failed to fetch|networkerror|load failed/i.test(t)?"Brak połączenia. Sprawdź internet i spróbuj ponownie.":t||"Nieznany błąd."}

// ---------- rysowanie ----------
function av(kl,logo,n){return logo?'<img class="stw-av '+kl+(S.wgr?' czek':'')+'" src="'+esc(logo)+'" alt="Logo">':'<span class="stw-av '+kl+'" aria-hidden="true">'+esc(lit(n))+'</span>'}
function linkH(u,i){var p=!String(u).trim(),ok=dobry(u),t=typ(u),nr="link "+(i+1);
  return '<div class="stw-l" data-li="'+i+'"><span class="i i-'+t+'">'+IK[t]+'</span><input type="url" inputmode="url" maxlength="'+MAKS.u+'" value="'+esc(u)+'" placeholder="https://" aria-label="Adres, '+nr+'" autocomplete="off"'+(p||ok?'':' class="zle" aria-invalid="true"')+'>'+
    '<button type="button" class="ib w" data-sa="wyzej" aria-label="Przesuń wyżej '+nr+'" title="Przesuń wyżej"'+(i?'':' style="visibility:hidden"')+'>'+IU+'</button><button type="button" class="ib u" data-sa="usunL" aria-label="Usuń '+nr+'" title="Usuń">'+IX+'</button><small class="'+(p||ok?'':'zle')+'">'+linkP(u)+'</small></div>'}
function linkP(u){return !String(u).trim()?"Pusty, nie pokaże się na stronie":dobry(u)?NZ[typ(u)]:"To nie wygląda na adres strony"}
function osobaH(o,i){var k=esc(o.n||"osoba "+(i+1)),zk=o.k.trim()&&!dobry(o.k);
  return '<div class="stw-o" data-oi="'+i+'"><div><input type="text" data-p="n" maxlength="'+MAKS.n+'" value="'+esc(o.n)+'" placeholder="Nick" aria-label="Nick, osoba '+(i+1)+'" autocomplete="off"><input type="text" data-p="r" maxlength="'+MAKS.r+'" value="'+esc(o.r)+'" placeholder="Rola, np. tłumacz" aria-label="Rola: '+k+'" autocomplete="off"><input type="url" inputmode="url" data-p="k" maxlength="'+MAKS.u+'" value="'+esc(o.k)+'" placeholder="Link do kawy" aria-label="Link do kawy: '+k+'" autocomplete="off"'+(zk?' class="zle"':'')+'></div>'+
    '<button type="button" class="ib" data-sa="usunO" aria-label="Usuń: '+k+'" title="Usuń">'+IX+'</button></div>'}
function rysLinki(){$("stwL").innerHTML=S.d.linki.map(linkH).join("");$("stwLd").hidden=S.d.linki.length>=MAKS.linki}
function rysEkipa(){$("stwE").innerHTML=S.d.ekipa.map(osobaH).join("");$("stwEd").hidden=S.d.ekipa.length>=MAKS.ekipa}
function rysLogo(){$("stwLg").innerHTML=av("a",S.lokal||S.d.logo,S.i.nazwa)+'<div><div class="stw-bt"><button type="button" class="btn" data-sa="logo"'+(S.wgr?' disabled':'')+'>'+(S.wgr?'Wgrywam…':S.d.logo?'Zmień logo':'Wgraj logo')+'</button>'+(S.d.logo&&!S.wgr?'<button type="button" class="btn" data-sa="usunLogo">Usuń</button>':'')+'</div><span class="stw-m'+(S.lerr?' stw-st zle':'')+'" role="status">'+esc(S.lerr||"Kwadratowy obrazek PNG, JPG albo WebP.")+'</span></div>'}
function chipy(){var www=0,w=S.d.linki.filter(function(u){return u.trim()&&dobry(u)}).map(function(u){u=pelny(u);var t=typ(u);return {t:t,u:u,n:t==="www"&&www++?host(u):NZ[t]}});
  if(S.d.ekipa.some(function(o){return o.n.trim()&&o.k.trim()&&dobry(o.k)}))w.push({t:"kawa",u:"",n:"Postaw kawę"});return w}
function podglad(){var p=$("stwP");if(!p)return;var d=S.d,c=chipy(),e=d.ekipa.filter(function(o){return o.n.trim()}),n=S.i.n;
  p.innerHTML='<div class="stw-ph">'+av("b",S.lokal||d.logo,S.i.nazwa)+'<div><strong>'+esc(S.i.nazwa)+'</strong>'+(n?'<small>'+n+' '+(n===1?"spolszczenie":(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?"spolszczenia":"spolszczeń")+' w katalogu</small>':'')+'</div></div>'+
    (d.opis.trim()?'<p class="stw-po">'+esc(d.opis.trim())+'</p>':'')+(c.length?'<div class="stw-ch">'+c.map(function(x){return '<a'+(x.u?' href="'+esc(x.u)+'" target="_blank" rel="noopener"':' title="Okienko z osobami z ekipy, które podały link do kawy"')+'><span class="i-'+x.t+'" style="display:flex">'+IK[x.t]+'</span>'+esc(x.n)+'</a>'}).join("")+'</div>':'')+
    (e.length?'<div><h4>Ekipa</h4><div class="stw-pe">'+e.map(function(o){return '<div><span class="stw-av c" aria-hidden="true">'+esc(lit(o.n))+'</span><span><strong>'+esc(o.n.trim())+'</strong>'+(o.r.trim()?'<small>'+esc(o.r.trim())+'</small>':'')+'</span></div>'}).join("")+'</div></div>':'')}
// przyciski i napis pod formularzem – bez rysowania pól od nowa
function stan(){if(!S||!$("stwS"))return;var z=zmiany(),a=$("stwS"),t=S.msg||(S.zap?"Zapisuję…":z?"Masz niezapisane zmiany.":"");a.textContent=t;a.className="stw-st"+(S.msgZ?" zle":"");
  V.querySelectorAll("[data-sa=zapisz]").forEach(function(b){b.disabled=!!(S.zap||S.wgr)});$("stwC").hidden=!z;
  var u=$("stwU"),n=S.nowsza,h=n?'<span>Ktoś zmienił tę stronę w międzyczasie. Twoje zmiany nie są jeszcze zapisane.</span><button type="button" class="btn" data-sa="wezNowsza">Wczytaj nowszą wersję</button><button type="button" class="btn" data-sa="mojaWersja">Zostaw moją</button>':
    S.byl&&!z?'<span>Zapisane. Gracze zobaczą zmiany za kilka minut.</span><a class="btn" href="/tworca/'+esc(S.k)+'/">Zobacz stronę</a>':S.zSzkicu&&z?'<span>To Twoje niezapisane zmiany z ostatniej wizyty.</span><button type="button" class="btn" data-sa="cofnij">Cofnij zmiany</button>':"";
  if(u._h!==h){u._h=h;u.innerHTML=h;u.hidden=!h}u.className="stw-uw"+(S.byl&&!n&&!z?" ok":"")}
function zmiana(){S.byl=0;S.msg="";S.msgZ=0;zapiszSzkic();podglad();stan()}
function naglowek(prz){var G=grupy(),h='<div class="stw-hd"><div><small><a href="#/panel">Panel twórcy</a> · '+esc(S.i.nazwa)+'</small><h2>Edytuj '+(moje()===null?'stronę twórcy':'swoją stronę')+'</h2></div>'+(prz?'<div class="stw-bt">'+(S.z||S.i.n>1?'<a class="btn" href="/tworca/'+esc(S.k)+'/">Zobacz stronę</a>':'')+'<button type="button" class="btn on" data-sa="zapisz">Zapisz i opublikuj</button></div>':'')+'</div>';
  if(G.length>1)h+='<div class="pt-gr" role="group" aria-label="Grupa"><small>Grupa:</small>'+G.map(function(g){var on=slug(g)===S.k;return '<button type="button" class="'+(on?'on':'')+'" data-sg="'+esc(slug(g))+'"'+(on?' aria-pressed="true"':'')+'>'+esc(g)+'</button>'}).join("")+'</div>';return h}
function rysuj(){if(!V||!S)return;V._h="";
  if(!S.b){V.innerHTML='<div class="stw">'+naglowek(0)+(S.err?'<p class="msg err">Nie udało się wczytać strony: '+esc(S.err)+'</p><button type="button" class="btn" data-sa="ponow">Spróbuj ponownie</button>':'<p class="msg"><span class="spn"></span>Wczytuję stronę…</p>')+'</div>';return}
  var d=S.d;
  V.innerHTML='<div class="stw'+(S.pv?' pv':'')+'">'+naglowek(1)+'<div class="stw-uw" id="stwU" role="status" hidden></div><div class="stw-2"><div class="stw-f">'+
    '<section class="stw-k"><h3>Logo i opis</h3><div class="stw-lg" id="stwLg"></div><input type="file" id="stwPl" accept="image/png,image/jpeg,image/webp" hidden>'+
      '<div><label class="nl" for="stwO">O nas</label><textarea id="stwO" rows="5" maxlength="'+MAKS.opis+'" placeholder="Kim jesteście i co tłumaczycie?">'+esc(d.opis)+'</textarea><span class="stw-zn" id="stwZ">'+d.opis.length+' z '+MAKS.opis+' znaków</span></div></section>'+
    '<section class="stw-k"><h3>Linki</h3><p class="stw-m">Wklej adres, a ikonkę i nazwę dobierzemy sami. Te same linki są też przy Twoich spolszczeniach na stronach gier.</p><div id="stwL" class="stw-f" style="gap:12px"></div><button type="button" class="btn" id="stwLd" data-sa="dodajL" style="align-self:flex-start">Dodaj link</button></section>'+
    '<section class="stw-k"><h3>Ekipa</h3><p class="stw-m">Działasz sam? Zostaw tę część pustą, wtedy nie pokaże się na stronie. Link do kawy nie jest obowiązkowy.</p><div id="stwE" class="stw-f" style="gap:12px"></div><button type="button" class="btn" id="stwEd" data-sa="dodajO" style="align-self:flex-start">Dodaj osobę</button></section>'+
    '<div class="stw-bt"><button type="button" class="btn on" data-sa="zapisz">Zapisz i opublikuj</button><button type="button" class="btn tel" data-sa="podglad">Podgląd</button><button type="button" class="btn" id="stwC" data-sa="cofnij" hidden>Cofnij zmiany</button><button type="button" class="btn" data-sa="hist" aria-expanded="false">Poprzednie wersje</button><span class="stw-st" id="stwS" role="status"></span></div>'+
    '<section class="stw-k" id="stwH" hidden></section></div>'+
    '<aside class="stw-p" aria-label="Podgląd strony"><b>Tak zobaczą to gracze</b><div class="stw-pr" id="stwP"></div><div class="stw-bt tel"><button type="button" class="btn" data-sa="podglad">Wróć do edycji</button><button type="button" class="btn on" data-sa="zapisz">Zapisz i opublikuj</button></div></aside></div></div>';
  rysLogo();rysLinki();rysEkipa();podglad();stan();if(S.hist)histRys()}

// ---------- poprzednie wersje ----------
function kiedy(t){var d=new Date(t);return d.toLocaleDateString("pl-PL",{day:"numeric",month:"long",year:"numeric"})+", "+d.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"})}
function roznica(a,b){if(!b)return "pierwszy zapis";a=czyste(zWiersza(a));b=czyste(zWiersza(b));var w=[];[["logo","logo"],["opis","opis"],["linki","linki"],["ekipa","ekipa"]].forEach(function(x){if(JSON.stringify(a[x[0]])!==JSON.stringify(b[x[0]]))w.push(x[1])});return w.length?"zmienione: "+w.join(", "):"bez zmian"}
function histRys(){var h=$("stwH"),L=S.hist;if(!h)return;h.hidden=!L;var b=V.querySelector("[data-sa=hist]");if(b)b.setAttribute("aria-expanded",L?"true":"false");if(!L)return;
  h.innerHTML='<h3>Poprzednie wersje</h3>'+(L.err?'<p class="stw-st zle">Nie udało się wczytać: '+esc(L.err)+'</p>':L.w?'<p class="stw-m">„Przywróć” wpisuje tamtą wersję do formularza. Na stronę trafi dopiero po „Zapisz i opublikuj”.</p><ul class="stw-hi">'+
    L.w.map(function(x,i){return '<li><div><strong>'+esc(kiedy(x.t))+'</strong><small>'+esc((x.kto||"?")+" · "+roznica(x.dane,L.w[i+1]&&L.w[i+1].dane))+'</small></div>'+(i?'<button type="button" class="btn" data-sa="przywroc" data-i="'+i+'">Przywróć</button>':'<small>obecna wersja</small>')+'</li>'}).join("")+
    '<li><div><strong>Wersja początkowa</strong><small>Strona sprzed pierwszej zmiany w Panelu</small></div>'+(L.w.length?'<button type="button" class="btn" data-sa="przywroc" data-i="-1">Przywróć</button>':'<small>obecna wersja</small>')+'</li></ul>':'<p class="msg"><span class="spn"></span>Wczytuję…</p>')}
async function historia(){var s=S;if(s.hist){s.hist=null;histRys();return}s.hist={};histRys();
  try{var r=await sb.rpc("tworca_strona_historia",{p_klucz:s.k});if(r.error)throw r.error;if(s.hist)s.hist={w:r.data||[]}}catch(e){if(s.hist)s.hist={err:blad(e)}}
  if(S===s)histRys()}

// ---------- logo ----------
function kwadrat(f){return new Promise(function(ok,no){var u=URL.createObjectURL(f),im=new Image();im.onload=function(){var w=im.naturalWidth,h=im.naturalHeight,b=Math.min(w,h),m=Math.min(512,b),c=document.createElement("canvas");c.width=c.height=m;var x=c.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(im,(w-b)/2,(h-b)/2,b,b,0,0,m,m);URL.revokeObjectURL(u);
  c.toBlob(function(p){if(!p)return no(new Error("nie udało się przerobić obrazka"));var r=new FileReader();r.onload=function(){ok({typ:p.type,url:String(r.result),dane:String(r.result).split(",")[1],przyc:Math.abs(w-h)>Math.max(w,h)*.02})};r.onerror=function(){no(new Error("błąd odczytu"))};r.readAsDataURL(p)},"image/webp",.9)};im.onerror=function(){URL.revokeObjectURL(u);no(new Error("to nie jest obrazek"))};im.src=u})}
async function wgrajLogo(f){var s=S;if(!f||s.wgr)return;s.lerr="";if(!/^image\//.test(f.type||"")){s.lerr="Wybierz obrazek PNG, JPG albo WebP.";rysLogo();return}s.wgr=1;
  try{var o=await kwadrat(f);s.lokal=o.url;if(S===s){rysLogo();podglad();stan()}
    var r=await sb.functions.invoke("zrzuty",{body:{action:"logo",klucz:s.k,typ:o.typ,dane:o.dane}});
    if(r.error){var t=r.error.message||"błąd";try{var j=await r.error.context.json();if(j&&j.error)t=j.error}catch(e){}throw new Error(t)}
    if(!r.data||!r.data.url)throw new Error(r.data&&r.data.error||"serwer nie podał adresu");
    s.d.logo=r.data.url}
  catch(e){s.lerr="Nie udało się wgrać logo: "+blad(e);s.lokal=""}
  s.wgr=0;if(S!==s){pamZap("stw.d",s.k,zmianyS(s)?{d:s.d,z:s.z}:null);return}if(!s.lerr)zmiana();rysLogo();podglad();stan()}   // S.lokal zostaje do końca wizyty: obrazek z dysku jest od razu, bez czekania na serwer

// ---------- zapis ----------
function sprawdz(){var d=S.d,b=null,t="";
  d.linki.forEach(function(u,i){if(!t&&u.trim()&&!dobry(u)){t="Popraw adres zaznaczony na czerwono.";b=V.querySelector('[data-li="'+i+'"] input')}});
  var byl={};d.ekipa.forEach(function(o,i){if(t)return;var w=V.querySelector('[data-oi="'+i+'"]'),n=o.n.trim().toLowerCase();
    if(o.k.trim()&&!dobry(o.k)){t="Popraw adres zaznaczony na czerwono.";b=w.querySelector("[data-p=k]")}else if(!n&&(o.r.trim()||o.k.trim())){t="Wpisz nick każdej osoby w ekipie.";b=w.querySelector("[data-p=n]")}else if(n&&byl[n]){t="Osoba „"+o.n.trim()+"” jest w ekipie dwa razy.";b=w.querySelector("[data-p=n]")}byl[n]=n?1:0});
  if(!t)return true;S.msg=t;S.msgZ=1;if(S.pv){S.pv=0;V.firstChild.classList.remove("pv")}stan();if(b){b.classList.add("zle");b.focus()}return false}
async function zapisz(){var s=S;if(!s.b||s.zap||s.wgr)return;s.msg="";s.msgZ=0;if(!sprawdz())return;
  if(!zmiany()&&s.z){s.msg="Nic się nie zmieniło.";stan();return}
  s.zap=1;stan();var d=czyste(s.d),z0=s.z;clearTimeout(T0);pamZap("stw.d",s.k,{d:s.d,z:s.z});
  try{var r=await sb.rpc("tworca_strona_zapisz",{p_klucz:s.k,p_dane:d,p_od:z0});if(r.error)throw r.error;var w=r.data||{};s.b=d;s.z=w.zmieniono;s.byl=1;s.zSzkicu=0;s.nowsza=null;
    var po=JSON.stringify(czyste(s.d))!==JSON.stringify(d);   // coś dopisane w trakcie zapisywania – zostaje jako niezapisane
    pamZap("stw.d",s.k,po?{d:s.d,z:s.z}:null);pamZap("stw.c",s.k,{b:d,z:s.z,s:s.start});try{localStorage.setItem("stw.z",JSON.stringify({k:s.k,z:s.z,t:Date.now()}))}catch(e){}
    if(s.hist){s.hist=null;if(S===s)histRys()}
    // automat przebudowuje strony po zapisie; drugi zapis w ciągu 20 s czeka, aż odswiezStrone znowu przyjmie prośbę
    odswiezStrone();clearTimeout(ODST);if(s.t&&Date.now()-s.t<21000)ODST=setTimeout(odswiezStrone,21000);s.t=Date.now();
    s.zap=0;if(S===s){if(!po){s.d=kop(d);rysuj();window.scrollTo(0,0)}else stan()}return}
  catch(e){if(e&&(e.hint==="nowsza"||/w międzyczasie/.test(e.message||""))){s.zap=0;s.ld=0;wczytaj()}else{s.msg="Nie zapisano. "+blad(e);s.msgZ=1}}
  s.zap=0;if(S===s)stan()}

// ---------- klikanie i pisanie ----------
document.addEventListener("click",function(e){if(!V||!S||!e.target.closest||!onDst)return;var t=e.target.closest("#dstview .stw [data-sa],#dstview .stw [data-sg]");if(!t)return;
  if(t.dataset.sg){gpGo(H+"/"+t.dataset.sg);return}
  var a=t.dataset.sa,d=S.d,w=t.closest("[data-li],[data-oi]"),i=w?+(w.dataset.li||w.dataset.oi||0):0;
  if(a==="zapisz")zapisz();
  else if(a==="ponow"){S.err="";S.ld=0;rysuj();wczytaj()}
  else if(a==="logo"){$("stwPl").value="";$("stwPl").click()}
  else if(a==="usunLogo"){d.logo="";S.lokal="";S.lerr="";rysLogo();zmiana()}
  else if(a==="dodajL"){d.linki.push("");rysLinki();zmiana();$("stwL").lastChild.querySelector("input").focus()}
  else if(a==="usunL"){d.linki.splice(i,1);rysLinki();zmiana();$("stwLd").focus()}
  else if(a==="wyzej"){if(i){d.linki.splice(i-1,0,d.linki.splice(i,1)[0]);rysLinki();zmiana();var x=$("stwL").children[i-1];(x.querySelector(i>1?".w":"input")).focus()}}
  else if(a==="dodajO"){d.ekipa.push({n:"",r:"",k:""});rysEkipa();zmiana();$("stwE").lastChild.querySelector("input").focus()}
  else if(a==="usunO"){d.ekipa.splice(i,1);rysEkipa();zmiana();$("stwEd").focus()}
  else if(a==="podglad"){S.pv=S.pv?0:1;V.firstChild.classList.toggle("pv",!!S.pv);window.scrollTo(0,0)}
  else if(a==="cofnij"){S.d=kop(S.b);S.lokal="";S.lerr="";S.zSzkicu=0;S.msg="";S.msgZ=0;pamZap("stw.d",S.k);rysuj()}
  else if(a==="wezNowsza"){var n=S.nowsza;S.nowsza=null;S.b=n.b;S.z=n.z;S.d=kop(n.b);S.lokal="";S.zSzkicu=0;pamZap("stw.d",S.k);rysuj()}
  else if(a==="mojaWersja"){S.b=S.nowsza.b;S.z=S.nowsza.z;S.nowsza=null;S.zSzkicu=0;zapiszSzkic();stan()}
  else if(a==="hist")historia();
  else if(a==="przywroc"){var h=+t.dataset.i,p=h<0?S.start:zWiersza(S.hist.w[h].dane);if(!p)return;S.d=kop(p);S.lokal="";S.lerr="";S.zSzkicu=0;S.byl=0;rysuj();zapiszSzkic();window.scrollTo(0,0)}});
document.addEventListener("input",function(e){if(!V||!S||!onDst)return;var t=e.target;if(!t.closest||!t.closest("#dstview .stw"))return;
  if(t.id==="stwO"){S.d.opis=t.value;$("stwZ").textContent=t.value.length+" z "+MAKS.opis+" znaków";zmiana();return}
  var w=t.closest("[data-li]");if(w){var u=t.value,p=!u.trim(),ok=p||dobry(u),i=w.querySelector(".i"),y=typ(u),m=w.querySelector("small");S.d.linki[+w.dataset.li]=u;if(i._t!==y){i._t=y;i.className="i i-"+y;i.innerHTML=IK[y]}
    // czerwono dopiero po wyjściu z pola – w trakcie pisania adres jest zawsze „jeszcze niedobry”
    m.textContent=ok?linkP(u):"";m.className="";if(ok)t.classList.remove("zle");zmiana();return}
  w=t.closest("[data-oi]");if(w){S.d.ekipa[+w.dataset.oi][t.dataset.p]=t.value;if(t.dataset.p!=="k"||!t.value.trim()||dobry(t.value))t.classList.remove("zle");zmiana()}});
document.addEventListener("change",function(e){if(!V||!S||!onDst)return;var t=e.target;if(t.id==="stwPl"){wgrajLogo(t.files&&t.files[0]);return}
  if(!t.closest||!t.closest("#dstview .stw"))return;var w=t.closest("[data-li]");
  if(w){var ok=!t.value.trim()||dobry(t.value),m=w.querySelector("small");t.classList.toggle("zle",!ok);m.textContent=linkP(t.value);m.className=ok?"":"zle"}
  else if(t.dataset.p==="k")t.classList.toggle("zle",!!t.value.trim()&&!dobry(t.value))});

var H="#/panel/strona";
// wołane przez renderDst (index.html) przy każdym odświeżeniu widoku: rysuje tylko przy wejściu, zmianie strony albo uprawnień
function pokaz(){V=$("dstview");var m=moje(),G=grupy(),h=gpH().split("?")[0].slice(H.length+1),k="";try{k=decodeURIComponent(h)}catch(e){}if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k))k="";
  if(!k)k=slug(m===null&&DST.gr||G[0]||"");
  if(!k||(m!==null&&!G.some(function(g){return slug(g)===k}))){S=null;V._h="";V.innerHTML='<div class="stw"><p class="msg">'+(roleLoaded?(m===null?'Wybierz twórcę w <a href="#/panel">Panelu twórcy</a>.':'To nie jest strona Twojej grupy. <a href="#/panel">Wróć do Panelu twórcy</a>'):'<span class="spn"></span>Sprawdzam uprawnienia…')+'</p></div>';return}
  if(!S||S.k!==k||!V.querySelector(".stw")){var c=pam("stw.c")[k];if(S&&S.k===k&&S.b){S.i=info(k);S.byl=0;S.hist=null;S.pv=0}else{S={k:k,i:info(k),b:null,d:null,z:null,start:null};if(c&&c.b){S.b=c.b;S.z=c.z;S.start=c.s;S.d=kop(c.b);szkic()}}rysuj()}
  else{var i=info(k);if(JSON.stringify(i)!==JSON.stringify(S.i)){S.i=i;if(S.b)podglad();var x=V.querySelector(".stw-hd small");if(x&&x.lastChild)x.lastChild.textContent=" · "+i.nazwa}}
  if(me()&&(!S.wt||Date.now()-S.wt>30000)&&!S.zap){S.wt=Date.now();wczytaj()}}
window.GPSTW={pokaz:pokaz};
if(onDst&&gpH().indexOf(H)===0)pokaz();
})();
