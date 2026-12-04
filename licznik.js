// GryPoPolsku.pl – mały licznik (2.12.2026), bez ciasteczek i bez danych osobowych:
// 1) „Teraz na stronie” dla Pulpitu admina: co 45 s, tylko gdy karta jest widoczna, wysyła losowy numer karty i dział strony
//    (główna / gra / tawerna / aktualności) do funkcji Supabase „obecny”; po zamknięciu/ukryciu karty – „wyszedł”.
// 2) Kliknięcie linku z data-pob="<gra>" (przyciski „Pobierz” na stronach gier) → funkcja „pobranie” (+1 dla gry na dziś).
// Przeglądarka, w której admin otwiera Pulpit, nie jest liczona w „Teraz na stronie” (localStorage gp.ja).
(function(){
  var U="https://qbozpokxgtspwdxvbevv.supabase.co/rest/v1/rpc/",K="sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV";
  function rpc(f,b,keep){try{fetch(U+f,{method:"POST",keepalive:!!keep,headers:{apikey:K,Authorization:"Bearer "+K,"Content-Type":"application/json"},body:JSON.stringify(b)}).catch(function(){})}catch(e){}}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-pob]");if(a)rpc("pobranie",{p_gra:a.getAttribute("data-pob")},true)},true);
  var ja=false;try{ja=localStorage.getItem("gp.ja")==="1"}catch(e){}
  if(ja||navigator.webdriver||/bot|crawl|spider|headless|lighthouse|preview/i.test(navigator.userAgent))return;
  var k=null;try{k=sessionStorage.getItem("gp.k")}catch(e){}
  if(!k||!/^[a-z0-9]{6,20}$/.test(k)){k=Math.random().toString(36).slice(2,12).replace(/[^a-z0-9]/g,"")+"x";try{sessionStorage.setItem("gp.k",k)}catch(e){}}
  function gdzie(){var p=location.pathname;return p.indexOf("/gra/")===0?"gra":p.indexOf("/tawerna")===0?"tawerna":p.indexOf("/aktualnosci")===0?"aktualnosci":"glowna"}
  var stop=false;
  function jestem(){if(!stop&&document.visibilityState==="visible")rpc("obecny",{p_klucz:k,p_gdzie:gdzie()})}
  function wyszedl(){rpc("obecny",{p_klucz:k,p_gdzie:""},true)}
  window.gpLicznikStop=function(){if(!stop){stop=true;wyszedl()}};   // Pulpit admina: ta karta przestaje się liczyć od razu
  setTimeout(jestem,2000);setInterval(jestem,45000);
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible")jestem();else wyszedl()});
  addEventListener("pagehide",wyszedl);
})();
// 3) (3.12) podpowiedź „Twoje gry ze Steam” poza stroną główną – doczytywana tylko, gdy nikt jej jeszcze nie zamknął
(function(){try{if(localStorage.getItem("steam.tip")||location.pathname==="/"||location.pathname==="/index.html")return;var s=document.createElement("script");s.src="/steamtip.js?v=3";s.defer=true;document.head.appendChild(s)}catch(e){}})();
