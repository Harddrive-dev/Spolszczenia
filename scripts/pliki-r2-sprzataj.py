# (15.12.2026) Sprzątanie plików spolszczeń wgranych przez DEV-ów / admina (R2, folder spolszczenia/<gra>/).
# Decyzja właściciela 15.12: „Nowy plik, stary usuwany sam” – po „Nowym wydaniu” nowy plik dostaje nowy link,
# a stary znika z serwera. Usuwamy plik, którego NIE używa żaden wpis w spolszczenia.json (link główny, dodatkowe
# spolszczenia – szukamy adresu w całym pliku) od co najmniej GODZ godzin (domyślnie 2): w tym czasie strony gier
# zdążą się przebudować (inaczej stara strona przez chwilę prowadziłaby do usuniętego pliku), a świeżo wgrany plik
# czeka, aż DEV kliknie „Zapisz” / „Opublikuj”. Stan „od kiedy nieużywany” – scripts/pliki-r2-nieuzywane.json.
# Rusza TYLKO pliki z panelu: spolszczenia/tworcy/<twórca>/<gra>/<plik> (od 15.12 wieczorem) i stare spolszczenia/<gra>/<plik>
# (2 poziomy, sprzed folderów twórców). (21.12) Plik znika tylko, gdy inny plik tej gry jest w katalogu, i najwcześniej 48 h po wgraniu. Pliki wgrane ręcznie przez właściciela (spolszczenia/<platforma>/<gra>/<plik>) zostają zawsze.
# PRZENIES (scripts/pliki-r2-przenies.json, {stary klucz: nowy}) – jednorazowe skopiowanie plików do folderów twórców;
# stary plik znika sam 2 h po tym, jak katalog przestanie go używać. Adresy porównujemy po odkodowaniu (%5B = [). Bezpiecznik: katalog musi mieć ≥ 1000 gier, najwyżej LIMIT usunięć na przebieg.
import os, re, json, datetime, urllib.parse
import boto3
from botocore.config import Config

# (19.12) pliki spolszczeń są w osobnym buckecie (pliki.grypopolsku.pl) – na cdn zostały tylko obrazki
CDN = "https://pliki.grypopolsku.pl/"
BUCKET = "grypopolsku-pliki"
PREFIX = "spolszczenia/"
GODZ = float(os.environ.get("GODZ") or 2)
LIMIT = int(os.environ.get("LIMIT") or 30)
STAN_F = "scripts/pliki-r2-nieuzywane.json"
teraz = datetime.datetime.now(datetime.timezone.utc)

txt = open("spolszczenia.json", encoding="utf-8").read()
if len(json.loads(txt)) < 1000:
    raise SystemExit("Katalog ma za mało gier – przerywam, nic nie usuwam.")
uzywane = {urllib.parse.unquote(u.split("?")[0].split("#")[0]) for u in re.findall(r'https://pliki\.grypopolsku\.pl/(spolszczenia/[^"\s\\]+)', txt)}

s3 = boto3.client(
    "s3",
    endpoint_url="https://%s.r2.cloudflarestorage.com" % os.environ["R2_ACCOUNT_ID"],
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
    config=Config(request_checksum_calculation="when_required", response_checksum_validation="when_required"),
)
PRZ_F = "scripts/pliki-r2-przenies.json"
if os.path.exists(PRZ_F):
    for st, nw in json.load(open(PRZ_F, encoding="utf-8")).items():
        if not (st.startswith(PREFIX) and nw.startswith(PREFIX + "tworcy/")):
            continue
        try:
            s3.head_object(Bucket=BUCKET, Key=nw)
            continue  # już skopiowany
        except Exception:
            pass
        try:
            s3.copy_object(Bucket=BUCKET, Key=nw, CopySource={"Bucket": BUCKET, "Key": st})
            print("Skopiowany do folderu twórcy: %s -> %s" % (st, nw))
        except Exception as e:
            print("Nie udało się skopiować %s: %s" % (st, e))

pliki = {}
for strona in s3.get_paginator("list_objects_v2").paginate(Bucket=BUCKET, Prefix=PREFIX):
    for o in strona.get("Contents", []):
        k = o["Key"]
        if k.endswith("/"):
            continue  # „spolszczenia/pc/” = znacznik folderu z panelu Cloudflare – zostaje
        if k.count("/") == 2 or (k.startswith(PREFIX + "tworcy/") and k.count("/") == 4):   # tylko pliki z panelu
            pliki[o["Key"]] = o["LastModified"]

stan = json.load(open(STAN_F, encoding="utf-8")) if os.path.exists(STAN_F) else {}
# (21.12) Bezpieczniki po utracie plików System Shock 2 i Kulta (Na100procent): automat zgubił wpisy z katalogu, a sprzątanie usunęło wszystkie ich pliki.
# 1) Usuwamy plik tylko wtedy, gdy w tym samym folderze gry jakiś INNY plik jest w katalogu (czyli to naprawdę stara wersja zastąpiona nową).
#    Gdy żaden plik gry nie jest używany – nic nie ruszamy (błąd katalogu albo spolszczenie jeszcze nieopublikowane).
# 2) Świeżo wgrany plik (< SWIEZY godzin od wgrania) zostaje – DEV mógł go wgrać i jeszcze nie kliknąć „Opublikuj”.
SWIEZY = float(os.environ.get("SWIEZY") or 48)
folder = lambda k: k.rsplit("/", 1)[0] + "/"
foldery_uzywane = {folder(u) for u in uzywane}
nowy, usun = {}, []
for k, kiedy in sorted(pliki.items()):
    if k in uzywane:
        continue  # używany – zostaje
    od = stan.get(k) or teraz.isoformat()
    nowy[k] = od
    start = max(kiedy, datetime.datetime.fromisoformat(od))
    if (teraz - start).total_seconds() < GODZ * 3600:
        continue
    if folder(k) not in foldery_uzywane:
        print("Zostaje (żaden plik tej gry nie jest w katalogu – nic nie usuwam): %s" % k)
        continue
    if (teraz - kiedy).total_seconds() < SWIEZY * 3600:
        print("Zostaje (wgrany niedawno, %s): %s" % (kiedy.isoformat()[:16], k))
        continue
    usun.append(k)

for k in usun[:LIMIT]:
    s3.delete_object(Bucket=BUCKET, Key=k)
    nowy.pop(k, None)
    print("Usunięty (nieużywany od %s): %s" % (stan.get(k, "?")[:16], k))
print("Pliki spolszczeń na R2: %d, nieużywane: %d, usunięte teraz: %d" % (len(pliki), len(nowy) + min(len(usun), LIMIT), min(len(usun), LIMIT)))
if nowy != stan:
    json.dump(nowy, open(STAN_F, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
