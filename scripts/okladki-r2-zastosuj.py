# Podmienia adresy okładek w spolszczenia.json według scripts/okladki-r2-mapa.json (stary adres -> adres na cdn.grypopolsku.pl).
# Zmienia tylko te gry, które nadal mają dokładnie stary adres (jeśli ktoś w międzyczasie ustawił inną okładkę – zostaje).
# Cofnięcie: uruchomić z ODWROC=1 (nowy adres -> stary).
import json, os
MAPA_F = "scripts/okladki-r2-mapa.json"
mapa = json.load(open(MAPA_F, encoding="utf-8"))
if os.environ.get("ODWROC") == "1":
    mapa = {v: k for k, v in mapa.items()}
gry = json.load(open("spolszczenia.json", encoding="utf-8"))
# (30.12) okładka = zrzut, którego już nie ma w galerii → bez okładki (strona pokazuje literę zamiast zepsutego obrazka)
BLEDY_F = "scripts/okladki-r2-bledy.json"
bledy = json.load(open(BLEDY_F, encoding="utf-8")) if os.path.exists(BLEDY_F) else {}
n = 0
for g in gry:
    if g.get("img") in mapa:
        g["img"] = mapa[g["img"]]
        n += 1
    elif "/zrzuty/" in (g.get("img") or "") and g["img"] in bledy:
        print("Bez okładki (zrzut usunięty): %s" % g.get("game"))
        del g["img"]
with open("spolszczenia.json", "w", encoding="utf-8") as f:
    f.write(json.dumps(gry, ensure_ascii=False, indent=2) + "\n")
print("Podmieniono okładki w %d grach." % n)
