# Sprzątanie zdjęć Tawerny na R2 (folder tawerna/<numer konta>/…).
# Automat (krok w sync.yml): usuwa zdjęcia, których nie używa już żaden wpis ani odpowiedź w Tawernie
# (wpis usunięty albo zdjęcie wgrane, ale wpis nigdy nie opublikowany) – tylko pliki starsze niż 24 godziny,
# żeby nie skasować zdjęcia komuś, kto właśnie pisze wpis.
# Bezpieczniki: gdy nie da się odczytać wpisów z bazy – nic nie usuwa; najwyżej 200 plików na jeden przebieg.
# W logach (publiczne repozytorium) tylko liczby – bez adresów plików (są w nich numery kont).
# Klucze R2 tylko w sekretach GitHuba: R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ACCOUNT_ID.
import os, json, urllib.request, datetime
import boto3
from botocore.config import Config

BUCKET, PREFIX, CDN = "grypopolsku", "tawerna/", "https://cdn.grypopolsku.pl/"
SB = "https://qbozpokxgtspwdxvbevv.supabase.co"
KEY = "sb_publishable_0StDDiTyHHv_ZIW0nh590g_ij3wNMTV"   # klucz publiczny (ten sam co na stronie) – wpisy Tawerny są do odczytu dla wszystkich
MAX_USUN = 200

def uzywane():
    req = urllib.request.Request(SB + "/rest/v1/tawerna_wpisy?select=zdjecia&limit=100000",
                                 headers={"apikey": KEY, "Authorization": "Bearer " + KEY})
    with urllib.request.urlopen(req, timeout=30) as r:
        if r.status != 200:
            raise RuntimeError("Supabase %s" % r.status)
        dane = json.loads(r.read().decode("utf-8"))
    if not isinstance(dane, list):
        raise RuntimeError("Dziwna odpowiedź bazy")
    # (3.12) także zdjęcia w odpowiedziach – inaczej znikałyby po dobie
    req2 = urllib.request.Request(SB + "/rest/v1/tawerna_odp?select=zdjecia&limit=100000",
                                  headers={"apikey": KEY, "Authorization": "Bearer " + KEY})
    with urllib.request.urlopen(req2, timeout=30) as r2:
        if r2.status != 200:
            raise RuntimeError("Supabase %s" % r2.status)
        odp = json.loads(r2.read().decode("utf-8"))
    if not isinstance(odp, list):
        raise RuntimeError("Dziwna odpowiedź bazy")
    dane = dane + odp
    out = set()
    for w in dane:
        for u in (w.get("zdjecia") or []):
            if isinstance(u, str) and u.startswith(CDN + PREFIX):
                out.add(u[len(CDN):])
    return out

try:
    uzyte = uzywane()
except Exception as e:
    print("Tawerna R2: nie udało się odczytać wpisów – nic nie usuwam (%s)" % type(e).__name__)
    raise SystemExit(0)

s3 = boto3.client(
    "s3",
    endpoint_url="https://%s.r2.cloudflarestorage.com" % os.environ["R2_ACCOUNT_ID"],
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
    config=Config(request_checksum_calculation="when_required", response_checksum_validation="when_required"),
)
granica = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=24)
wszystkie, do_usuniecia = 0, []
for strona in s3.get_paginator("list_objects_v2").paginate(Bucket=BUCKET, Prefix=PREFIX):
    for o in strona.get("Contents", []):
        wszystkie += 1
        if o["Key"] not in uzyte and o["LastModified"] < granica:
            do_usuniecia.append(o["Key"])
do_usuniecia = do_usuniecia[:MAX_USUN]
for i in range(0, len(do_usuniecia), 1000):
    s3.delete_objects(Bucket=BUCKET, Delete={"Objects": [{"Key": k} for k in do_usuniecia[i:i + 1000]], "Quiet": True})
print("Tawerna R2: zdjęć %d, używanych we wpisach %d, usunięto niepotrzebnych %d" % (wszystkie, len(uzyte), len(do_usuniecia)))
