// (29.12.2026, decyzja właściciela) Zwiastuny filmów i seriali: na podstawie gier – tak, pozostałe – nie.
// Wspólne reguły dla strony (scripts/zwiastuny.mjs) i bota na Discordzie (vps/discord-bot). Plik bez zależności: zmiana tutaj = skopiować cały plik do bota.
// Skąd wiemy, że film powstał na podstawie gry: 1) lista tytułów z Wikipedii (aktualnosci/filmy-z-gier.json, automat odświeża co 7 dni),
// 2) opis zwiastuna („based on the video game…”). Gdy nie wiadomo – nie pokazujemy (nie zgadujemy); film można dodać ręcznie w dane/zwiastuny-reczne.json.

// ── tytuł zwiastuna ──
const TAK=/\b(trailer|teaser|reveal|gameplay|zwiastun)\b/i;
const INNE=/\b(episode|official clip|tv spot|podcast|livestream|live stream|reaction|review|recap|explained|interview|unboxing|shorts?)\b|#shorts/i;
const FILM_T=/\b(movie|film|(?<!xbox )series|netflix(?! games)|hbo|disney\+|prime video|paramount)(?!\w)/i;   // słowo w tytule = film albo serial
// (6.12) tylko zwiastuny GIER (zapowiedź, premiera, rozgrywka) – bez aktualizacji, sezonów, dodatków, nowych postaci, wydarzeń itp. (decyzja właściciela)
const DODATEK=/\b(update|updates|season|dlc|add-?ons?|expansions?|hero|patch|event|collab(?:oration)?|packs?|battle ?pass|saga|anniversary|years of|highlights|pro features|christmas|holiday|free weekend|sale|roadmap|new mode|new map|characters?|skins?|crossover|esports|tournament|championship|showcase)\b/i;
// ── opis zwiastuna ── („Xbox Series X|S” to nie serial)
// ślady pewne (kino, serwisy z filmami, „upcoming … movie”) – na każdym kanale
const KINO=/\bin (?:[\w.]+ ){0,2}(?:cinemas|theat(?:er|re)s)\b|\b(?:prime original|prime video|amazon original|netflix(?! games)|hbo|max original|apple tv|peacock|hulu|crunchyroll|tv series|tv show|series premiere|box office|feature film|live-action (?:film|movie))\b|\b(?:disney|paramount)\+|\b(?:upcoming|new) (?:(?!game|entry|in\b|of\b|the\b)[\w-]+ ){0,4}(?:movie|film)\b/i;
// ślady słabsze – tylko na kanale mieszanym (IGN) i tylko wtedy, gdy opis nie mówi o grze
const FILM_O=/\b(?:movie|film|series|starring|feature directorial)\b/i;
const GRA_O=/\b(?:gameplay|playable|playtest|early access|roguelike|roguelite|metroidvania|video ?game|co-op|multiplayer)\b|\b(?:upcoming|new|indie|action|adventure|horror|strategy|puzzle|simulation|sim|racing|fighting|platformer|platforming|survival|open-world|first-person|third-person|sports|mobile|management|building|builder|shooter|story-driven|narrative) game\b/i;
const SPRZET=/\b(?:PS[45]|PlayStation|Xbox|Nintendo Switch|Switch 2|Steam|PC|RPG|FPS|Epic Games Store)\b/;
const SEZON=/\b(?:season \d+|episodes?)\b/i;
const bezXbox=s=>String(s||"").replace(/xbox series [xs](?:\s*[|/&]\s*[xs])?|xbox series/gi,"Xbox");
export const czyFilm=(t,opis,mieszany)=>{const o=bezXbox(opis);return FILM_T.test(bezXbox(t))||KINO.test(o)||!!mieszany&&FILM_O.test(o)&&!GRA_O.test(o)&&!SPRZET.test(o)};

// ── film na podstawie gry? ──
const RZYM={ii:"2",iii:"3",iv:"4",v:"5",vi:"6",vii:"7",viii:"8",ix:"9"};
export const klucz=n=>String(n||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\([^)]*\)/g," ").replace(/&/g," and ").replace(/['’]/g,"")
  .replace(/\bseason (?:\d+|one|two|three|four|five)\b|\b(?:the|a|an)\b|\b(?:movie|film|tv|series)\b/g," ").replace(/\b(?:viii|vii|vi|iv|ix|iii|ii|v)\b/g,x=>RZYM[x]).replace(/[^a-z0-9]+/g,"");
const OPIS_GRY=/\b(?:based on|adaptation of|adapted from)\b[^.]{0,90}\bvideo ?games?\b|\bvideo ?game (?:adaptation|movie|film|series)\b/i;
// nazwa – sam tytuł filmu („The Legend of Zelda”, „Fallout: Season 3”), lista – tytuły z Wikipedii
export function zGry(nazwa,opis,lista){const z=lista instanceof Set?lista:new Set((lista||[]).map(klucz).filter(Boolean));
  const c=[nazwa,String(nazwa).split(/:\s|\s[-–—|]\s/)[0]].map(klucz).filter(k=>k.length>2);return c.some(k=>z.has(k))||OPIS_GRY.test(String(opis||""))}
// sam tytuł, bez opisu (wpisy, które już są na liście)
export const tytulOk=t=>TAK.test(t)&&!INNE.test(t)&&!DODATEK.test(t);
// Ocena jednego zwiastuna → "gra" | "film" (na podstawie gry) | "film-nie" (film, ale nie z gry) | "" (coś innego: recenzja, aktualizacja, sezon…).
// mieszany = kanał z grami, filmami i serialami (IGN) – tam dodatkowo odpadają sezony i odcinki wspomniane w opisie
export function ocen(t,nazwa,opis,mieszany,lista){if(!TAK.test(t)||INNE.test(t))return "";
  if(czyFilm(t,opis,mieszany))return zGry(nazwa,opis,lista)?"film":"film-nie";
  return DODATEK.test(t)||mieszany&&SEZON.test(bezXbox(opis))?"":"gra"}

// ── lista filmów i seriali z gier (Wikipedia) ──
export const WIKI=["List_of_films_based_on_video_games","List_of_television_series_based_on_video_games"];
// działy, których nie bierzemy: filmy dokumentalne, filmy O grach (np. WarGames), teleturnieje, przypisy
const BEZ=/documentar|centered on|unscripted|game show|see also|^notes$|references|external links/i;
// tytuły z kodu strony: pierwszy tekst pochyły w wierszu tabeli albo listy; z długiego działu anime tylko nazwy z kilku słów (jest tam dużo ogólnych, np. „Gift”, „Air”)
export function tytulyZWiki(w){const o=[];let pomin=0,anime=0;
  w=String(w).replace(/<!--[\s\S]*?-->/g,"").replace(/<ref[^>]*\/>/g,"").replace(/<ref[\s\S]*?<\/ref>/g,"");
  for(const l of w.split("\n")){const h=/^(=+)\s*(.+?)\s*\1\s*$/.exec(l);
    if(h){const p=h[1].length;if(pomin&&p>pomin)continue;pomin=BEZ.test(h[2])?p:0;if(!(anime&&p>anime))anime=/japanese anime/i.test(h[2])?p:0;continue}
    if(pomin||!/^\s*[|!*]/.test(l)||/^\s*\|[-}+]/.test(l))continue;
    const m=/''+(.+?)''+/.exec(l);if(!m||l.slice(0,m.index).replace(/\[\[[^\]]*$|\{\{[^}]*$/,"").replace(/(?:row|col)span="?\d+"?|scope="?row"?|style="[^"]*"|[|!*\s]/g,""))continue;
    const t=m[1].replace(/\[\[(?:[^\]|]*\|)?|\]\]/g,"").replace(/\{\{[^{}]*\}\}|<[^>]+>|&nbsp;/g," ").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
    if(t.length>1&&t.length<90&&!/^untitled|^nintendo film$/i.test(t)&&!(anime&&!/\s/.test(t)))o.push(t)}
  return [...new Set(o)]}
