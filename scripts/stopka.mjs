// (30.12) Wspólna stopka: JEDYNE miejsce z tekstem i linkami na dole wszystkich stron.
// Nowy link = dopisać tu jedną linijkę i uruchomić automat (sync.yml). Korzystają z tego: gry.mjs (strony gier, platform, twórców, archiwum),
// news.mjs (Aktualności), tawerna.mjs (Tawerna, Okazje) oraz strona główna: w index.html gry.mjs podmienia tekst między <!--stopka--> a <!--/stopka-->.
// Rządek „Spolszczenia na:” (platformy) robi osobno platformy.mjs / gry.mjs, bo zależy od katalogu.
// Adresy widoków piszemy jako /#/oceny, cf-buduj.mjs zamienia je na /oceny/.
const TEKST="Do każdego spolszczenia potrzebna jest własna, legalnie nabyta kopia gry.";
const LINKI=[
  ["/aktualnosci/","Aktualności"],
  ["/tawerna/","Tawerna"],
  ["/okazje/","Okazje"],
  ["/#/glosowanie","Głosowanie"],
  ["/#/oceny","Oceny"],
  ["/gra/","Katalog gier A–Z"],
  ["/tworca/","Twórcy spolszczeń"],
  ["/archiwum/","Archiwum"],
  ["/polityka-prywatnosci.html","Polityka prywatności"],
];
const YT='<a href="https://www.youtube.com/@GryPoPolskuPL" target="_blank" rel="noopener" style="white-space:nowrap"><svg width="15" height="11" viewBox="0 0 28 20" aria-hidden="true" style="vertical-align:-1px;margin-right:4px"><rect width="28" height="20" rx="5" fill="#ff0033"/><path d="M11 5.5v9l8-4.5z" fill="#fff"/></svg>Nasz kanał YouTube</a>';
export const STOPKA=TEKST+" "+[...LINKI.map(([u,t])=>'<a href="'+u+'">'+t+"</a>"),YT].join(" · ");

// strona główna: wstawia aktualną stopkę między znaczniki (brak znaczników = ostrzeżenie w logu automatu, strona zostaje bez zmian)
export function stopkaWstaw(html){
  if(!/<!--stopka-->[\s\S]*?<!--\/stopka-->/.test(html)){console.log("::warning::index.html: brak znaczników <!--stopka-->, stopka strony głównej nie została odświeżona");return html}
  return html.replace(/<!--stopka-->[\s\S]*?<!--\/stopka-->/,()=>"<!--stopka-->"+STOPKA+"<!--/stopka-->");
}
