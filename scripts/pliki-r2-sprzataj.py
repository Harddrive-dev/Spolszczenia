# (15.12.2026) Sprzątanie plików spolszczeń wgranych przez DEV-ów / admina (R2, folder spolszczenia/<gra>/).
# Decyzja właściciela 15.12: „Nowy plik, stary usuwany sam” – po „Nowym wydaniu” nowy plik dostaje nowy link,
# a stary znika z serwera. Usuwamy plik, którego NIE używa żaden wpis w spolszczenia.json (link główny, dodatkowe
# spolszczenia – szukamy adresu w całym pliku) od co najmniej GODZ godzin (domyślnie 2): w tym czasie strony gier
# zdążą się przebudować (inaczej stara strona przez chwilę prowadziłaby do usuniętego pliku), a świeżo wgrany plik
# czeka, aż DEV kliknie „Zapisz” / „Opublikuj”. Stan „od kiedy nieużywany” – scripts/pliki-r2-nieuzywane.json.
# Rusza TYLKO pliki z panelu: spolszczenia/<gra>/<plik> (2 poziomy). Pliki wgrane ręcznie przez właściciela
# (spolszczenia/<platforma>/<gra>/<plik>, 3 poziomy) zostają zawsze. Adresy porównujemy po odkodowaniu (%5B = [). Bezpiecznik: katalog musi mieć ≥ 1000 gier, najwyżej LIMIT usunięć na przebieg.
import os, re, json, datetime, urllib.parse
import boto3
from botocore.config import Config

CDN = "https://cdn.grypopolsku.pl/"
BUCKET = "grypopolsku"
PREFIX = "spolszczenia/"
GODZ = float(os.environ.get("GODZ") or 2)
LIMIT = int(os.environ.get("LIMIT") or 30)
STAN_F = "scripts/pliki-r2-nieuzywane.json"
teraz = datetime.datetime.now(datetime.timezone.utc)

txt = open("spolszczenia.json", encoding="utf-8").read()
if len(json.loads(txt)) < 1000:
    raise SystemExit("Katalog ma za mało gier – przerywam, nic nie usuwam.")
uzywane = {urllib.parse.unquote(u.split("?")[0].split("#")[0]) for u in re.findall(r'https://cdn\.grypopolsku\.pl/(spolszczenia/[^"\s\\]+)', txt)}

s3 = boto3.client(
    "s3",
    endpoint_url="https://%s.r2.cloudflarestorage.com" % os.environ["R2_ACCOUNT_ID"],
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
    config=Config(request_checksum_calculation="when_required", response_checksum_validation="when_required"),
)
pliki = {}
for strona in s3.get_paginator("list_objects_v2").paginate(Bucket=BUCKET, Prefix=PREFIX):
    for o in strona.get("Contents", []):
        if o["Key"].count("/") == 2 and not o["Key"].endswith("/"):   # tylko pliki z panelu (spolszczenia/<gra>/<plik>); „spolszczenia/pc/” = znacznik folderu z panelu Cloudflare – zostaje
            pliki[o["Key"]] = o["LastModified"]

stan = json.load(open(STAN_F, encoding="utf-8")) if os.path.exists(STAN_F) else {}
nowy, usun = {}, []
for k, kiedy in sorted(pliki.items()):
    if k in uzywane:
        continue  # używany – zostaje
    od = stan.get(k) or teraz.isoformat()
    nowy[k] = od
    start = max(kiedy, datetime.datetime.fromisoformat(od))
    if (teraz - start).total_seconds() >= GODZ * 3600:
        usun.append(k)

for k in usun[:LIMIT]:
    s3.delete_object(Bucket=BUCKET, Key=k)
    nowy.pop(k, None)
    print("Usunięty (nieużywany od %s): %s" % (stan.get(k, "?")[:16], k))
print("Pliki spolszczeń na R2: %d, nieużywane: %d, usunięte teraz: %d" % (len(pliki), len(nowy) + min(len(usun), LIMIT), min(len(usun), LIMIT)))
if nowy != stan:
    json.dump(nowy, open(STAN_F, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
