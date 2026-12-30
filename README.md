# GryPoPolsku.pl

Kod strony **[GryPoPolsku.pl](https://grypopolsku.pl)** – katalogu polskich spolszczeń gier (PC i konsole),
z aktualnościami, Tawerną (rozmowy graczy) i profilami użytkowników.

Strona jest statyczna (GitHub Pages), a konta, oceny, komentarze i zgłoszenia trzyma baza Supabase.
Większość plików w tym repozytorium tworzy **automat** – nie trzeba ich edytować ręcznie.

## Co gdzie jest

| Miejsce | Co to jest | Kto to zmienia |
|---|---|---|
| `index.html` | strona główna i cały katalog (wyszukiwarka, profil, ranking, Pulpit) | człowiek |
| `spolszczenia.json` | katalog gier – lista wszystkich spolszczeń | automat |
| `katalog-czas.json` | kiedy katalog był ostatnio zapisany | automat |
| `aktualnosci-lektor.json` | lista nagrań lektora do newsów | automat (`lektor.yml`) |
| `*.js` w głównym folderze | wspólne skrypty stron (pasek u góry, powiadomienia, ulubione, liczniki) | człowiek |
| `gra/` | osobna strona dla każdej gry (`/gra/<nazwa>/`) | automat |
| `platforma/` | strony platform (`/platforma/psp/` itd.) | automat |
| `tworca/` | strony twórców spolszczeń (`/tworca/<nick>/`) | automat |
| `aktualnosci/` | Aktualności: lista i strony newsów (`news.js`, `news.css` – ręcznie) | automat + człowiek |
| `tawerna/` | Tawerna: strony działów, gier i wpisów (`tawerna.js`, `tawerna.css` – ręcznie) | automat + człowiek |
| `archiwum/` | „Archiwum spolszczeń” – lista plików w kopii offline | automat |
| `img/` | obrazki strony (logo, paski platform) | człowiek |
| `lib/` | gotowe biblioteki trzymane u nas, żeby strona nie zależała od obcych serwerów (`supabase-js` – połączenie z bazą) | człowiek |
| `dane/` | ustawienia automatu: twórcy, szerokie obrazki premier (`premiery-tla.json`), kanały zwiastunów, ręczne blokady plików | człowiek / automat |
| `scripts/` | skrypty automatu (Node.js i Python); `scripts/stopka.mjs` = tekst i linki na dole wszystkich stron | człowiek |
| `.github/workflows/` | zadania automatu na GitHubie | człowiek |
| `sitemap.xml`, `robots.txt` | dla Google i innych wyszukiwarek | automat / człowiek |
| `CNAME`, `404.html`, `favicon*`, `icon-192.png` | adres strony, strona błędu, ikonki | człowiek |

Plików z kolumny „automat” nie zmieniamy ręcznie – przy następnym przebiegu automat i tak je nadpisze.

## Automat

- **`sync.yml`** – co 30 minut (o :13 i :43) i po każdej zmianie na stronie: pobiera zatwierdzone zmiany z bazy,
  zapisuje `spolszczenia.json`, robi strony gier, platform, twórców, Aktualności i Tawerny, `sitemap.xml`,
  wysyła okładki i zrzuty na serwer plików i ogłasza nowości na Discordzie.
- **`lektor.yml`** – nagranie lektora do newsa (uruchamiane ręcznie).
- **`okladki-r2-sprzataj.yml`** – raz w tygodniu usuwa nieużywane okładki z serwera plików.
- **`discord-podmien.yml`**, **`zrzuty-przenies.yml`** – zadania uruchamiane ręcznie w razie potrzeby.

## Powiązane repozytoria

- `spolszczenia-bot` (prywatne) – bot szukający nowych spolszczeń i notatki projektu.
- `spolszczenia-newsy` (prywatne) – codzienny raport newsów ze świata gier.
- `spolszczenia-skaner` – skaner plików spolszczeń (antywirus) w chmurze i program na komputer.
- `spolszczenia-kopia` (prywatne) – codzienna kopia zapasowa bazy.
