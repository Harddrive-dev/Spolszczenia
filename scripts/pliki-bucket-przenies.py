# (19.12.2026) Jednorazowe przeniesienie plików spolszczeń z bucketu „grypopolsku” (cdn.grypopolsku.pl) do „grypopolsku-pliki” (pliki.grypopolsku.pl).
# Powód: Norton zablokował cały adres cdn.grypopolsku.pl (URL:Blacklist) – razem z plikami .exe/.rar przestały się ładować okładki i obrazki strony.
# TRYB=kopiuj – kopiuje wszystko z folderu spolszczenia/ pod tymi samymi nazwami (pomija pliki, które już są w nowym buckecie z tym samym rozmiarem).
# TRYB=usun   – usuwa z cdn TYLKO pliki, które są w nowym buckecie z tym samym rozmiarem (reszta zostaje i jest wypisana).
# TRYB=sprawdz – nic nie zmienia, tylko porównuje oba buckety.
import os
import boto3
from botocore.config import Config

STARY, NOWY, PREFIX = "grypopolsku", "grypopolsku-pliki", "spolszczenia/"
TRYB = (os.environ.get("TRYB") or "sprawdz").strip()

s3 = boto3.client(
    "s3",
    endpoint_url="https://%s.r2.cloudflarestorage.com" % os.environ["R2_ACCOUNT_ID"],
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
    config=Config(signature_version="s3v4", retries={"max_attempts": 5}),
)

def lista(bucket):
    w = {}
    for strona in s3.get_paginator("list_objects_v2").paginate(Bucket=bucket, Prefix=PREFIX):
        for o in strona.get("Contents", []):
            w[o["Key"]] = o["Size"]
    return w

stare, nowe = lista(STARY), lista(NOWY)
mb = lambda b: "%.1f MB" % (b / 1048576)
print("Tryb:", TRYB)
print("Na cdn (%s): %d plików, %s" % (STARY, len(stare), mb(sum(stare.values()))))
print("W nowym (%s): %d plików, %s" % (NOWY, len(nowe), mb(sum(nowe.values()))))

if TRYB == "kopiuj":
    sk = 0
    for k, n in sorted(stare.items()):
        if nowe.get(k) == n:
            continue
        if n > 5 * 1024 ** 3:
            print("ZA DUŻY na zwykłe kopiowanie (pomijam):", k, mb(n))
            continue
        s3.copy_object(Bucket=NOWY, Key=k, CopySource={"Bucket": STARY, "Key": k}, MetadataDirective="COPY")
        h = s3.head_object(Bucket=NOWY, Key=k)
        if h["ContentLength"] != n:
            raise SystemExit("Rozmiar się nie zgadza po kopiowaniu: " + k)
        sk += 1
        print("Skopiowano:", k, mb(n))
    print("Skopiowane teraz:", sk)
elif TRYB == "usun":
    us, zost = 0, []
    for k, n in sorted(stare.items()):
        if k.endswith("/") and n == 0:
            s3.delete_object(Bucket=STARY, Key=k)   # znacznik folderu z panelu Cloudflare
            continue
        if nowe.get(k) == n:
            s3.delete_object(Bucket=STARY, Key=k)
            us += 1
            print("Usunięto z cdn:", k)
        else:
            zost.append(k)
    print("Usunięte z cdn:", us)
    for k in zost:
        print("ZOSTAJE na cdn (brak w nowym buckecie albo inny rozmiar):", k)
else:
    brak = [k for k, n in stare.items() if nowe.get(k) != n and not k.endswith("/")]
    print("Brakuje w nowym buckecie:", len(brak))
    for k in sorted(brak):
        print("  ", k)
