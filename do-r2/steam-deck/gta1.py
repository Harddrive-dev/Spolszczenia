#!/usr/bin/env python3
# Instalator GTA 1: Definitive Retro Edition PL na SteamOS / Bazzite (GryPoPolsku.pl) - wersja probna 0.11
# Co robi: 1) bierze paczke, ktora masz juz pobrana, 2) rozpakowuje ja do ~/Games/GryPoPolsku/GTA1
#    (przy aktualizacji kopiuje zapisy z poprzedniej wersji, zostawia jej jedna kopie, a starsze kopie usuwa),
# 3) doklada maly program GTA1-start.exe, ktory dopisuje brakujace ustawienia gry (blad 257.426) i wlacza GTA1.exe,
# 4) wlacza sterowanie padem (gotowy uklad autora "Pad i klawiatura"),
# 5) dodaje go do Steama razem z ustawieniem grafiki, okladka i tlem. Z internetu pobiera 4 obrazki
#    (okladka, tlo i logo z GryPoPolsku.pl), a gdy paczka jest w formacie RAR - takze oficjalny program 7-Zip
#    (github.com/ip7z/7zip, kasowany po rozpakowaniu). Gry nie pobiera i nie prosi o haslo.
import base64, hashlib, io, lzma, os, re, shutil, struct, subprocess, sys, tarfile, time, urllib.request, zipfile, zlib
from pathlib import Path

TYTUL = "GTA 1 PL - instalator"
NAZWA = "GTA 1: Definitive Retro Edition PL"
OPCJE = 'WINEDLLOVERRIDES="ddraw=n,b" %command%'
WZOR = re.compile(r"^GTA1_(?:DRE_)?(\d[\d.]*)_PL.*\.(?:zip|rar)$", re.I)   # np. GTA1_DRE_2.05_PL.zip, GTA1_2.10_PL.rar
ZNANE = {"2.05": "28476e303fafe7d6db6c641539e1dab20b7059b15fc93886e13dc019eafcafb1",
         "2.10": "ad7301eadd071d9a169861c645fc43ab100d89100eaab3d8d58e0d8e012df479"}
SIEDEM = ("https://github.com/ip7z/7zip/releases/download/26.06/7z2606-linux-x64.tar.xz",   # oficjalny 7-Zip dla Linuksa
          "2b539cf067b2ad48e1baa5093dbaa8818b73542d1222a0ffde9dc5f2922ea62e")
DOM = Path.home()
NASZE = "https://pliki.grypopolsku.pl/steam-deck/gta1/"
OBRAZKI = {"p.jpg": NASZE + "okladka-2.jpg", ".jpg": NASZE + "kafelek-2.jpg", "_hero.jpg": NASZE + "tlo-2.jpg", "_logo.png": NASZE + "logo-2.png"}
STARE_OBRAZKI = {   # grafiki, ktore wstawialy instalatory 0.6-0.8 - te wolno podmienic, wlasnych gracza nie
    "9f143d1e44ea48927e8975771943699f2e692566e9969bd9f697181908eb773d",
    "d6a62aa707643eebdab37ce0ea4424060e8f771b92ecfe27c5a0523a319f8428",
    "20fd8587cc4b4d5c48ab91e287382bf7d3adf61da7b0e09d7247fbd99ad4de60",
    "39e1cdc31ea1b1be8462d2d22db508fc4a058311cdb046bdfbb69e373ad55093",
    "9984bbb72dd8e10b78d07218a26f39f521b815ba218bc295be9036060a17be67",
    "b88eb3b16df514d8fe1e843fd474d028c3d318f72b8baaa00c8a21cffe4302ad"}
CEL = DOM / "Games" / "GryPoPolsku" / "GTA1"
STARTER = "GTA1-start.exe"   # kod zrodlowy: https://pliki.grypopolsku.pl/steam-deck/gta1-start.c


class Stop(Exception):
    pass


def okno(rodzaj, tekst):
    """Okienko KDE albo GNOME; bez nich zwykly tekst. Zwraca True dla OK / Tak."""
    kde = {"info": "--msgbox", "blad": "--error", "pytanie": "--yesno"}[rodzaj]
    gnome = {"info": "--info", "blad": "--error", "pytanie": "--question"}[rodzaj]
    if os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY"):
        if shutil.which("kdialog"):
            return subprocess.run(["kdialog", "--title", TYTUL, kde, tekst]).returncode == 0
        if shutil.which("zenity"):
            return subprocess.run(["zenity", "--title", TYTUL, gnome, "--no-markup", "--width=460", "--text", tekst]).returncode == 0
    print(tekst, flush=True)
    return rodzaj != "pytanie"


def dymek(tekst):
    print(tekst, flush=True)
    if shutil.which("notify-send"):
        subprocess.run(["notify-send", "-a", TYTUL, TYTUL, tekst], stderr=subprocess.DEVNULL)


# --- paczka ---------------------------------------------------------------
def foldery():
    lista = []
    for n in ("DOWNLOAD", "DESKTOP"):
        if shutil.which("xdg-user-dir"):
            w = subprocess.run(["xdg-user-dir", n], capture_output=True, text=True).stdout.strip()
            if w:
                lista.append(Path(w))
    lista += [DOM / "Downloads", DOM / "Pobrane", DOM / "Desktop", DOM / "Pulpit"]
    return [p for p in dict.fromkeys(lista) if p.is_dir() and p != DOM]


def znajdz_paczke():
    zipy = [f for d in foldery() for f in d.iterdir() if f.is_file() and WZOR.match(f.name)]
    if not zipy:
        raise Stop("Nie widzę paczki z grą.\n\nPobierz ją ze strony gry na GryPoPolsku.pl (nazwa pliku zaczyna się od GTA1), "
                   "zostaw go w folderze Pobrane (Downloads) i uruchom instalator jeszcze raz.")
    return max(zipy, key=lambda f: f.stat().st_mtime)


def sprawdz_paczke(plik):
    h = hashlib.sha256()
    with open(plik, "rb") as f:
        for kawalek in iter(lambda: f.read(1 << 20), b""):
            h.update(kawalek)
    wersja = WZOR.match(plik.name).group(1)
    if wersja in ZNANE and h.hexdigest() != ZNANE[wersja]:
        raise Stop("Ten plik różni się od paczki " + wersja + ", którą sprawdziliśmy. Mógł się pobrać tylko w części. "
                   "Pobierz go jeszcze raz ze strony gry.")
    if wersja not in ZNANE and not okno("pytanie", "Ten instalator nie zna jeszcze wersji " + wersja + ".\n\nInstalować mimo to?"):
        raise Stop("Przerwane. Nic nie zostało zmienione.")


def siedem_zip(folder):
    """Pobiera oficjalny 7-Zip (SteamOS sam nie zawsze umie rozpakowac RAR), sprawdza sume pliku i zwraca program."""
    adres, suma = SIEDEM
    pytanie = urllib.request.Request(adres, headers={"User-Agent": "GryPoPolsku-instalator"})
    with urllib.request.urlopen(pytanie, timeout=60) as o:
        dane = o.read(20 << 20)
    if hashlib.sha256(dane).hexdigest() != suma:
        raise OSError("pobrany 7-Zip ma inną sumę kontrolną")
    with tarfile.open(fileobj=io.BytesIO(dane), mode="r:xz") as t:
        program = folder / "7zzs"
        program.write_bytes(t.extractfile("7zzs").read())
    program.chmod(0o755)
    return program


def rozpakuj_rar(plik, cel, narzedzia):
    try:
        polecenie = [str(siedem_zip(narzedzia)), "x", "-y", "-bd", "-p-", "-o" + str(cel), str(plik)]
    except (OSError, KeyError, tarfile.TarError, lzma.LZMAError) as e:
        if not shutil.which("unrar"):
            raise Stop("Paczka jest w formacie RAR, a nie udało się pobrać programu, który ją rozpakuje. "
                       "Sprawdź internet i uruchom instalator jeszcze raz.\n\n(" + str(e) + ")")
        polecenie = ["unrar", "x", "-y", "-idq", "-p-", str(plik), str(cel) + "/"]
    w = subprocess.run(polecenie, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, stdin=subprocess.DEVNULL, text=True, errors="replace")
    if w.returncode != 0:
        raise Stop("Nie udało się rozpakować paczki. Może być uszkodzona albo pobrana tylko w części. Pobierz ją jeszcze raz.\n\n" + w.stderr.strip()[-300:])


def rozpakuj(plik):
    rar = plik.suffix.lower() == ".rar"
    try:
        potrzeba = plik.stat().st_size * 2 if rar else sum(i.file_size for i in zipfile.ZipFile(plik).infolist())
    except zipfile.BadZipFile:
        raise Stop("Paczka jest uszkodzona albo pobrała się tylko w części. Pobierz ją jeszcze raz.")
    potrzeba += 200 * 1024 * 1024
    CEL.parent.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(CEL.parent).free < potrzeba:
        raise Stop("Za mało wolnego miejsca na dysku. Potrzeba około " + str(potrzeba // 1048576) + " MB.")
    tymcz = CEL.parent / ".GTA1-rozpakowywanie"
    shutil.rmtree(tymcz, ignore_errors=True)
    try:
        gra = tymcz / "gra"
        gra.mkdir(parents=True)
        if rar:
            rozpakuj_rar(plik, gra, tymcz)
        else:
            with zipfile.ZipFile(plik) as z:
                z.extractall(gra)
        # GTA1.exe lezy od razu w paczce (2.10) albo w jednym folderze (2.05)
        exe = [p for p in list(gra.glob("*")) + list(gra.glob("*/*")) if p.is_file() and p.name.lower() == "gta1.exe"]
        if len(exe) != 1:
            raise Stop("W tej paczce nie ma pliku GTA1.exe tam, gdzie powinien być. To chyba nie jest właściwy plik.")
        if CEL.exists():   # poprzednia instalacja (z zapisami) zostaje obok jako kopia
            CEL.rename(CEL.with_name("GTA1-poprzednia-" + time.strftime("%Y%m%d-%H%M%S")))
        exe[0].parent.rename(CEL)
    except (zipfile.BadZipFile, zlib.error, OSError) as e:
        raise Stop("Nie udało się rozpakować paczki: " + str(e))
    finally:
        shutil.rmtree(tymcz, ignore_errors=True)
    (CEL / STARTER).write_bytes(zlib.decompress(base64.b85decode("".join(STARTER_DANE.split()))))
    return CEL / STARTER


def kopie():
    """Foldery z poprzednimi wersjami, od najnowszego. Tylko te, ktore zrobil ten instalator."""
    return sorted((p for p in CEL.parent.glob("GTA1-poprzednia-*") if re.fullmatch(r"GTA1-poprzednia-\d{8}-\d{6}", p.name)
                   and p.is_dir() and not p.is_symlink()), reverse=True)


def pliki_zapisow(folder):
    return [p.relative_to(folder) for p in (folder / "Data").rglob("*") if p.is_file() and (
        p.parent.name.lower() == "saves" or p.suffix.lower() == ".g1s" or re.match(r"player[-_].*\.dat$", p.name, re.I))]


def przenies_zapisy():
    """Kopiuje zapisy z ostatniej wersji, ktora je ma. Oryginaly zostaja w starym folderze. Zwraca liczbe plikow."""
    for stara in kopie():
        zapisy = pliki_zapisow(stara)
        if zapisy:
            for p in zapisy:
                (CEL / p).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(stara / p, CEL / p)
            return len(zapisy)
    return 0


def posprzataj():
    """Zostawia jedna kopie: najnowsza w innej wersji niz obecna (a gdy takiej nie ma - po prostu najnowsza).
    Kopii, w ktorej jest zapis nieobecny w grze, nie usuwa. Zwraca kopie, ktore zostaly."""
    try:
        wszystkie = kopie()
        gra = (CEL / "GTA1.exe").read_bytes()
        inne = [k for k in wszystkie if not (k / "GTA1.exe").is_file() or (k / "GTA1.exe").read_bytes() != gra]
        zostaje = (inne or wszystkie)[:1]
        for k in wszystkie:
            if k not in zostaje and all((CEL / p).is_file() for p in pliki_zapisow(k)):
                shutil.rmtree(k, ignore_errors=True)
    except OSError:
        pass
    return kopie()


def wlacz_pad():
    """Te same ustawienia, ktore zapisuje starter po wyborze ukladu "Pad i klawiatura". Zwraca False, gdy pliki wygladaja inaczej."""
    dane = CEL / "Data"
    nowe = {}
    try:
        uklad, tabela = (dane / "DRE20.json").read_bytes(), bytearray((dane / "DRE20.bin").read_bytes())
        for nazwa, wart in ((b"padEnabled", b"true"), (b"movementMode", b"1"), (b"vibration", b"65")):
            uklad, ile = re.subn(rb'("' + nazwa + rb'":\s*)(?:true|false|\d+)', rb"\g<1>" + wart, uklad)
            if ile != 1:
                return False
        if tabela[:4] != b"DRE2" or len(tabela) != 712 or struct.unpack_from("<I", tabela, 8)[0] > 1:
            return False
        struct.pack_into("<I", tabela, 8, 1)
        nowe[dane / "DRE20.json"], nowe[dane / "DRE20.bin"] = uklad, bytes(tabela)
        for ini in dane.glob("WIN*/scripts/GTA1DRE.ini"):
            t = ini.read_bytes()
            for nazwa, wart in ((b"TwinStick", b"1"), (b"WalkToCrosshair", b"0"), (b"Controller", b"1"), (b"Vibration", b"65")):
                t, ile = re.subn(rb"(?m)^(" + nazwa + rb"=)\d+", rb"\g<1>" + wart, t)
                if ile != 1:
                    return False
            nowe[ini] = t
        for plik, tresc in nowe.items():
            plik.write_bytes(tresc)
    except OSError:
        return False
    return True


# --- Steam: plik shortcuts.vdf --------------------------------------------
def czytaj_vdf(b):
    poz = 0

    def tekst():
        nonlocal poz
        k = b.index(b"\0", poz)
        w = b[poz:k]
        poz = k + 1
        return w

    def mapa():
        nonlocal poz
        w = []
        while True:
            t = b[poz]
            poz += 1
            if t == 8:
                return w
            nazwa = tekst()
            if t == 0:
                w.append((t, nazwa, mapa()))
            elif t == 1:
                w.append((t, nazwa, tekst()))
            elif t == 2:
                w.append((t, nazwa, b[poz:poz + 4]))
                poz += 4
            else:
                raise ValueError("nieznany typ " + str(t))

    return mapa()


def zapisz_vdf(m):
    w = b""
    for t, nazwa, wart in m:
        w += bytes([t]) + nazwa + b"\0" + (zapisz_vdf(wart) if t == 0 else wart + b"\0" if t == 1 else wart)
    return w + b"\x08"


def folder_steama():
    for p in (DOM / ".local/share/Steam", DOM / ".steam/steam", DOM / ".steam/root"):
        if (p / "userdata").is_dir():
            return p.resolve()
    raise Stop("Nie widzę Steama na tym koncie. Uruchom Steama, zaloguj się i spróbuj jeszcze raz.")


def konto(steam):
    konta = [p for p in (steam / "userdata").iterdir() if p.name.isdigit() and p.name != "0" and (p / "config").is_dir()]
    if not konta:
        raise Stop("W Steamie nikt nie jest zalogowany. Zaloguj się i spróbuj jeszcze raz.")
    try:
        t = (steam / "config/loginusers.vdf").read_text("utf-8", "replace")
        for sid, tresc in re.findall(r'"(7656\d{13})"\s*\{(.*?)\}', t, re.S):
            if re.search(r'"MostRecent"\s*"1"', tresc, re.I):
                for p in konta:
                    if p.name == str(int(sid) & 0xFFFFFFFF):
                        return p
    except OSError:
        pass
    return max(konta, key=lambda p: (p / "config").stat().st_mtime)


def steam_dziala():
    return subprocess.run(["pgrep", "-u", str(os.getuid()), "-x", "steam"], stdout=subprocess.DEVNULL).returncode == 0


def zamknij_steam():
    if not steam_dziala():
        return False
    subprocess.Popen(["steam", "-shutdown"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    for _ in range(60):
        time.sleep(1)
        if not steam_dziala():
            time.sleep(2)
            return True
    raise Stop("Steam nie chce się zamknąć. Zamknij go sam (Steam → Zakończ) i uruchom instalator jeszcze raz. "
               "Gra jest już rozpakowana w " + str(CEL))


def pobierz_obrazki():
    """Okladka, tlo, logo i maly obrazek. Bez internetu instalacja idzie dalej, tylko bez obrazkow."""
    gotowe = {}
    for koncowka, adres in OBRAZKI.items():
        try:
            with urllib.request.urlopen(urllib.request.Request(adres, headers={"User-Agent": "GryPoPolsku-instalator"}), timeout=15) as o:
                dane = o.read(5000000)
        except (OSError, ValueError):
            continue
        if dane.startswith((b"\xff\xd8\xff", b"\x89PNG")):
            gotowe[koncowka] = dane
    return gotowe


def wstaw_obrazki(folder, appid, obrazki):
    """Zapisuje obrazki tam, gdzie Steam trzyma wlasne okladki. Tych, ktore gracz juz ustawil, nie rusza."""
    folder.mkdir(exist_ok=True)
    for koncowka, dane in obrazki.items():
        rdzen = str(appid) + koncowka.rsplit(".", 1)[0]
        sa = [folder / (rdzen + e) for e in (".jpg", ".jpeg", ".png", ".webp") if (folder / (rdzen + e)).exists()]
        if all(hashlib.sha256(p.read_bytes()).hexdigest() in STARE_OBRAZKI for p in sa):
            (folder / (str(appid) + koncowka)).write_bytes(dane)


def numer(wpis):
    """Numer skrotu w Steamie - od niego zaleza nazwy plikow z okladkami."""
    return next((struct.unpack("<I", w)[0] for t, n, w in wpis if t == 2 and n.lower() == b"appid"), 0)


def dodaj_do_steama(plik, exe):
    """Zwraca (czy skrot jest nowy, numer skrotu)."""
    stare = plik.read_bytes() if plik.exists() else b"\0shortcuts\0\x08\x08"
    try:
        drzewo = czytaj_vdf(stare)
        if zapisz_vdf(drzewo) != stare or len(drzewo) != 1 or drzewo[0][0] != 0:
            raise ValueError("inny format")
    except (ValueError, IndexError):
        raise Stop("Nie rozumiem listy gier Steama, więc jej nie ruszam. Gra jest rozpakowana w " + str(CEL) +
                   ". Kliknij GTA1-start.exe prawym przyciskiem i wybierz „Add to Steam”.")
    lista = drzewo[0][2]
    sciezka = ('"' + str(exe) + '"').encode()
    dawna = ('"' + str(exe.with_name("GTA1.exe")) + '"').encode()   # skrot z instalatora 0.1
    nowa = True
    for t, _, wpis in lista:
        for j, (_, n, w) in enumerate(wpis if t == 0 else []):
            if n.lower() == b"exe" and w == sciezka:
                return False, numer(wpis)   # skrot juz jest (ponowna instalacja) - ustawien gracza nie zmieniamy
            if n.lower() == b"exe" and w == dawna:
                wpis[j] = (1, n, sciezka)   # ten sam skrot (i ten sam folder Protona), tylko nowy program startowy
                nowa, appid = False, numer(wpis)
    if nowa:
        nazwa = NAZWA.encode()
        appid = zlib.crc32(sciezka + nazwa) | 0x80000000
        s = lambda n, w="": (1, n, w if isinstance(w, bytes) else w.encode())
        i = lambda n, w=0: (2, n, struct.pack("<I", w))
        nr = max([int(n) for t, n, _ in lista if n.isdigit()], default=-1) + 1
        lista.append((0, str(nr).encode(), [
            i(b"appid", appid), s(b"AppName", nazwa), s(b"Exe", sciezka), s(b"StartDir", '"' + str(exe.parent) + '/"'),
            s(b"icon"), s(b"ShortcutPath"), s(b"LaunchOptions", OPCJE), i(b"IsHidden"), i(b"AllowDesktopConfig", 1),
            i(b"AllowOverlay", 1), i(b"OpenVR"), i(b"Devkit"), s(b"DevkitGameID"), i(b"DevkitOverrideAppID"),
            i(b"LastPlayTime"), s(b"FlatpakAppID"), (0, b"tags", [])]))
    if plik.exists():
        shutil.copy2(plik, plik.with_name("shortcuts.vdf.kopia-gpp-" + time.strftime("%Y%m%d-%H%M%S")))
    nowy = plik.with_name("shortcuts.vdf.gpp-nowy")
    nowy.write_bytes(zapisz_vdf(drzewo))
    os.replace(nowy, plik)
    return nowa, appid


def main():
    if os.getuid() == 0:
        raise Stop("Nie uruchamiaj instalatora jako administrator (sudo).")
    steam = folder_steama()
    kto = konto(steam)
    paczka = znajdz_paczke()
    if not okno("pytanie", "Zainstaluję GTA 1 PL z pliku:\n" + paczka.name + "\n\nFolder gry:\n" + str(CEL) +
                "\n\nNa chwilę zamknę Steama, żeby dodać do niego grę. Zaczynamy?"):
        return
    dymek("Sprawdzam i rozpakowuję paczkę. To może potrwać minutę lub dwie.")
    sprawdz_paczke(paczka)
    cel_exe = rozpakuj(paczka)
    try:
        zapisy = przenies_zapisy()
    except OSError:
        zapisy = -1
    pad = wlacz_pad()
    dymek("Dodaję grę do Steama.")
    obrazki = pobierz_obrazki()
    dzialal = zamknij_steam()
    try:
        nowa, appid = dodaj_do_steama(kto / "config/shortcuts.vdf", cel_exe)
        try:
            if appid:
                wstaw_obrazki(kto / "config/grid", appid, obrazki)
        except OSError as e:
            print("Nie udało się zapisać okładki: " + str(e), flush=True)
    finally:
        if dzialal:
            subprocess.Popen(["steam"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    stare = posprzataj() if zapisy >= 0 else kopie()
    okno("info", "Gotowe! " + ("Gra jest w Steamie jako:\n" + NAZWA if nowa else "Gra była już w Steamie, więc wymieniłem tylko jej pliki.") +
         ("" if obrazki else "\n\nNie udało się pobrać okładki i tła, ale gra działa bez nich.") +
         ("\n\nTwoje zapisy gry są już w nowej wersji." if zapisy > 0 else
          "\n\nNie udało się skopiować zapisów gry. Są nadal w starym folderze." if zapisy < 0 else "") +
         ("\n\nKopia poprzedniej wersji została w folderze:\n" + "\n".join(map(str, stare)) if stare else "") +
         ("\n\nPad jest już włączony." if pad else "\n\nW oknie startowym gry zaznacz „Graj na padzie”."))


STARTER_DANE = r'''
c-rkd3sh9swP!xy1O{hfAt4FYtHlOdrQBhFK>_*9C>l@{&_pFT!X2Dun8BGlg2otdAUe63bei8w(<TiyuP?v1o=t5a(IzM=l9+@LYfR9VmzcaE*oL+)YpTtC
d!Ks;2Gp3Y)%Dg}Szg_9&fRD4efIC{bMBp?Y;};R2q9_!Q6!{`NLK;5`qct3b;hex$)4-pn%Si&eQRdr2D^u8bi3-^)&{25>U6qzW<AHay-vpNWX#Jdm<CrJ
mlhWnlPt?9w-8dQxNd^nAu?4Jt5Bwro8cxOKuJjVx1iMnq|4grB|Pe_koBk6Zs}(GECmb~zz`$R;)h-$(ML|!NJw(@R~Y#;Ar9r0hc!inBwhwzu#u3HUm-S)
=bCv`^(I-Nn<I^ou66J~t<K6@p-=slF4;`JJ!vj*PnugI?2nd%ry<nzNpuBi+=dz(L?;Eu%K>5lQZ7Tc-s8c3m#oMY;@_QSm*%BDY?S9UTt>g*6_sHVXyTw9
^DaZjJLtS9h6H80+{@X^Ib5}JY@U{VmwyRe5xI7K<<*lG*z;ZN$W0a7?f=AgCehZKhYl=T-5YiLx&peydZQ}GdgXG@n<ymY0$uB?NR5j*a6k6=RlBr6(oqK=
?cID%uR0k66*_byeC&n~A)y(D{QA&O>CHOn<~1k;zP$K!5YAir*zTSnFycI+2Y_tkkS(a|Tn@VZJyyYIVx#o_o9~r2tV5d~6n=ajI&63QfbP-m;jN-51~w7k
@4u;lgxaR!P+yO4Ge1>#UkwZj{*Xl8hva2Q&VQFwq4g;prJzr*Ia#lUb{Bqhlt>s&JZfrA)<R#Mh&Xj}5;UO;HxSa-6AY9lt9_?O#f=w1(yEme?BH^cCuBab
v4GTdV5Jb6)g#lxUJvH<>e_aKg&-ybbyz&^JEQiW7}fnMuYkJF`}+<vbl5@Pd4;ZRBT&-&_HJF<yT}%$kt0FTl*k6R?Ss0uHY8RT(Euc&>Np{)jgf%)@K)^i
ozaGFjiHF(i~=Gi>;z3giCtSI<A@%NJDdO^U^N&iG&W#-6qlR7>a^dO9J&K67phJRdFT%R{`P@wmHw(BcF=D*?f0Jaf0>4U71U4p!Nh8y4QwS!e{OPUCi0b?
_N#v)#6RWhQTVqeYy6eTYNU&Uv7G85?-9X!5@-Tu_F^y1SAQJN60$^rZ5Rq6VIS!0S3*cM9f?wG)E%fKipd8uAr3Qfmma;=r)zr+Ly&-8Yaie@2Ds5X*4$ZB
9k5>Pp?Xp`?nQ^9FWZ0gr6__EW?%}=Oo;Gu`x7_<b7@*6H$fB9C16C51YHa<Xx|D{JEmhOhc`mk77TqH4^mK>iBn7IU<*p@3OQ2ol5i~we+d|eZvY`^*de%~
`u0ZE$@Igm{}9EXbdT5YM!cu_oG4f{$khZ~eW3kKu(0Gy%2MB%B($Lb<KHO7ACku7?-|3k0anQ4<=kMT#i0HcjQNw2#rJ(@H2%YgNsYklBCwF#&+*seK(f46
mV>n8(0Mu@Y`POy9d{Pp&=YuhY`?)6k&*7P^_bW}C3W-Hg(dWNFj8gFf?Z<5I!P~Be?VX1e~%sTovHMfoo4$Wp_o8b2%02zpx1Ji=51+mBB&HU1HuFYdH^ke
22)3>H!Wg<nTkw?73d9E&Vrz|keR>~u#7^Z4_MA%6%Z^TkfxzZlu(XD;E49!b4Jal2P~)A0hvz^lsKnaimaCEQ7LnlN}MPRZwuhIT&TX-*8|n~6+9eZkOIFg
`9c&cTF)d+0TJzHxG}@fUtb8c?}R=p_O|Px#Z-XR#bR=5)NqGZi3tvn$@aavt^jA!`g^+E&<ni{=@fW08Q5^~37PS3h+cd$#%mvj{kWk0ZFeE$Dy3P}HGoV%
0Vbaq<2`&^>jfoDpxf~}?jOHJEs%4qq(Nx&G(ziC2aY}&ya4HsYZzxjva~`eQ;r87?Sf1NKWXHt7Z&2wf%bSb>zq7nPEHO`qoK!uj3hswoCpvPpa;+bNaX`$
CR9?7ra&y_vVG`pz2tXId7+fK>v481Q0m=CsqaF+jm*O#5jO`qIgQ58FdF3n>Rj|?#84d!tym$@Avui?=t<BP@vlP-nJZwX&ZViWkykooFpdPu)k1;VpP;7s
?H%sxk;lU==CkiiyfA$<1@yci@@egZ{0-yvLX3Zsj*KY0XCZgj-3S5FTm%C!ePI7%yQOvI@9}jjg!pzOZXfWDj&w=*j$COSO_A4MZ&a>aPe$6p^#K%E7gB)-
*#RN3eb767_%RGArMCgE!S|7ZpZh8;nmtNgr^@C#&usd{|E}-P3h2(#ncp4xRMuG6S*!#iUkFELY#I$z?SUM>9yNUbuP;CXhzZT$)h;}i!iqj;8B*|ST_<cM
Yv}@|`z{G@U|{SAU@XKhz@1+MMI^YFz=k*STri@((Uqn3omcVGK-sB%G}H&QQvIY6t<qzGlvZQt2{?mLl0Kjb%KrD|=^;W&ki*CHM$taqB9#0MP*3^A;O;RV
DtGT3sM)O-@RR=t;vlGCZY6BDJ!%Q-{o_O)`8*(4^k^Yn#gMLY;f@BKE=O()vg4&ZZ12j7y-X1%bvbYgn!s|=_xGr#DMHetxy1$KR6(N9s6JIabgDpqsycM4
KqH^cPF0VF{uBqTWr!}PwbC+82T`ZiCNrmKae`jrDa$A{`p{xHQuz*+v)ya%tR7QhvOa?!U!q?{pjrzq4Ic@&#7Qgj7Rh97*nAkT1bst)iKBf=yEG1u8XB4l
>SSE)Ar)v5`ej@=AEo^avi(f1km<nOKBs$d3Z8@-@fg+T>()x=5q-{k?x}DVQ?1hEyr<jVis9U^@O8)M{Mq{v)R53i;B$X37O>BW%pOR3dH=^s#R-42UOJ70
PQ~D90>@N~w0`r=+CbG&G$u(Z?`m2m9;d}fi=yzTDp-aB<rjS)UEno=@^0TpuY0HYqEJ=E*jBg+Q|ndC^Df-Xg|ZVm^8umisA@V+<-bkiuTX;%w3s5W|ETG@
d4x`*hcdETOxUoIZnp=Er4v!8?Mvx=%bpva0ricVBbXDZ1Yr^8Krl>t$CtDk<5t*+0ay(8WBD0AFO&*-8_>HV9~ahIK96jW>qiKm>I3SQfVv$+yFaAfKco)j
#$t_e$Y+$)g8_5$cYH&myHKC5{)Gi(E`IpVPucdYkRWwqbw8R40{7w_E+bw0i*PFxtFhZbyBc~VTcE@Oq;0)`lsaD>*y+FLsQ>pPcaE<Y-xnHPdo&R0Uj8}O
kJ&?jZX4Vj-TEd0`qcM?s$+`xz=v_I7epAk*Xg^^vehnF`a>PC4eg{%zQfwqFQrK?VtBTx13M7!xAY6qfgpB;771}oSg6sxd?Z)T-{bp&@wN!n$5P)@jZf|0
uWRq7hsEaSXgyksM}=e3*`lAu79s?pC^bVUUV~yM<vBd$wBuuM$1zZ2@5zOD@{Wx=fjYIl4*{dz8vgLhFuksGd`?@tWG{)dH?j2s9D79F16#liU^^JE`;im3
LQ6l`8`=d^+x%3BZ2NZHDTRBEj#OiP0|&JLi9|ssmg*pqh9fe78~HuQ==$@hh55c7jp{X|58Ov<`2rL`5fX>{1L2-yLIPdJ1G)zv26kaOrg^}7T8^l+_yX$J
1M2O99**=k)8YlSTqvi<0o-0;5xxg2!`G{rpNGP>_Jwm69SqK8(7DzN(gqLrXE5)VUkIO{O&vUNowDdpS)lqcP{~t1cmwJXR?+H^zv_fgrG@h8uR0m1I)Q7k
e<V)U@6-wW*Ee>;2YFc2Et=|GD06rpJXB4tkGS7gYXp@*@*XAxs>ZK?v8gI=I^6K<bUPl0+dO!(>Gq~Z?1r(l9%-Zpmo_Y+xIPAPr^e@+t<pZf%ny>`Y#<Iv
d6D-BouM7OkD<up5hAe--5(bDQ%t*V{x|Xf7`X)ZACz`L9e#fh<q^dNzVqs)2P5R*lV_+XEazS#oeS+EeYVn2SzUPQ8u@i_GM853^1dChEzp6#!YO#9PqrI$
c`br~>OFu2&qiRWgZ3fzp~=F23E0qbIK>U~pvI(lj6EOiT!&9WYw<~FddoWLDQS?;67qtWl5#$(Fx%euABI7x3c~{slzy)U3Kl#qi~YhH4V<CgACuQ2J-duo
(FyNkI@+Yy08?ONm7j+&KhOZJWB{$T{~3)(Jcv#KW|s=iDgI*h1eH5bV}Dq0f3aqQ0&F)R>6y`YL>xIcUN7bOs2Y%zSQvo}-=xUr#Y^Upo*i#x`$l4+F5vqB
Sd;y*-+l-y())RPAOC&-a(b%KM@R6Z7F05QjvL!={0S&?q(5!ac^D6LN?qHNxH7&E^DU4arE7bho?_eNU1;poB<l;uK<|i5%YPJ_4s~i|5cCZDxrTNy;|@td
h6u-_9VZ}esPvjBEY{x7d!t(9O-!0>f-`QHVmi_q3|%-!596{D!O#m(#73SNvu})LtHd%~I57dM;0Y2dhOO09w%Qx3D#&d$;cGTN+TUN@1M6?V*4msHtEkpJ
a=_nDpMO_EWvURWwW<}ly3V3_U8g%bU{)sDAQ5M>ec?PU*TMm4imDt=KW;5O`J}+fCnTNbCd8k<#ex+epGCK;(TkcU_t+~!Z~Y}N0k>n%yUf=5Y9e%E6<)Kh
^Pza?>N=aF18eo5jmQ_X=SHrVXYw6Z_<B-uzU0$j8azSax`bmGJ(1j~#){z`^c_s{pO~;pf`DQNWh6b{bdRf*D8x~<UKvyC$MoG~Y=nKb)>mW=KdaJpwxWvY
EbyYP^H<Su2cFcljvya8kO2q2d`17geX0K<^_e!=O}wIK+(Tz|o!fE3F=o1dRz(Pa)ECM$VAgahX789;4^y+W(lehtbL(DN?y#=YCwcy-(Xw@L0N|&y11SGo
!L1BG1s3H2->|}WfSU24cUWHI|AhV&38&QY0!ICW`5ETFv4gUAjp@Bp(i`%2ES|R3uCU$^j}|E&3XBH^Lf5%5dOR4@*}mX}I82L(!@wGUKSV+(PlkZ}ZD9Xr
GhiCXXSOfGpR1_UOBLHK<;fcVk#Js(>-Cw?(n4tY7}9mFgypp@I#787P3U*nbHWmB&JoaOi3XaRF{=-x<opfv>05KB{|E|`_eq>#WJ(Yo+~Ju+C{effd8dFe
P%V$O58fLRO0<yEt^1Lz+J9v1A!>Pf9)4XEC{5P76IzF{@4Jr7#g+~<jil}e#O-$g2YvsrXI(@}(e(@qY)2HL@u^L^uiiftrHVQVC1~Q)S}-Wieg?4EJ}b8`
%I$8s-6OYMa@#Gp2j%vN-1f`uF}Xb<w<qOxNN!KdZAfm<$nB`yo|W74a(hv3iCb#ba;u^3@GT<~>M0&GhEk+*js0ui0O4a;0rdr5O4%<%w-%650FqL0%|GAZ
%VA$%Ut3$_si|u+%w^N+91c=b<L2t^9-ed4Z;H7ZyVK?ZY#nzw{8g?}VkJ&ePrT696AmyH#6@g`CryBH17<BTlQL3B7-%`-A$Fj10(KFMB5xgxRFVxahFlC#
dZERMi{aA=eK)iY7?};U|2p|=C&|aJrDww@a#jKrOVWU+nc6gqj?99dG{(RvL(0K=LYBge9Nc+fCMzjYxS)?(+@wI98=w|ucaa9bO#$3w>1ki-UwDcqZvh+u
=m*FFfagSlFQDe&b3ee`tHg-83D$V9fT#i1!oHByGQQ@koOd~0O-_b$yIpR$uW7LI8{j4-bsjU@gTLyS?MazkKZluJpUN;PZjRq%b>zWK3?YT?dT#^g<e55G
gVip}U{cJ>$_f`RO&uTh*q!xWht+N8H!~>}ix<HdS+<FD+Z?VY#%*=hb79tHD=jM)mM&YBN-8&SjGOa#9Xw<AFucpfcp9t@2lVI<PPj%G1le32lTx+R9OfdV
(#2aHjKk&eFfJR+T<^5o?6p>BEytu(mM*KP0HSiMo3~$)s$8ZbWNlFaxf|edfG&VhfcRoKS%5uFbDOe^_`?_8-oP<7tKH#sbMs<IVO<?)=3!<xG8?QO#_3}0
4c2;Yu7|7T?Jg%_n3Z-n@3lIXdpY-J$_O^t!1&p9%=*nd=V7coV;z%1;}_;Bce{9y6Xt5N^Bb62R~^TsH_vWHx^OfbJ)F1B#n9hSSaDwb(GKsbbvYRDy9W`o
>(XM#SM#j5W9+tYVOrD>P?r*d#$d0@%cD1GK<6;L)m_i=;3*iI!)&&5jyk-7<YFL$ydbm@g)S;Cp2wstT3VILuo-ik?9L3sHQY7a6>-<Df9{HxTg8?YM6p$)
xJ9d0<L^=Q@*Xnuy7ZMYk$)zJzu!6uIDGF-3a4t?mFBo8<&Ky`z-NwCE~A~oSjvlE1n=$^#RX%uMR8GgBLN||18OVoSulPV9y-lh1zD_*QhG_Teu~n&RUfVN
HtSVNFJG)vc^jiuPb*^f15II1;o-vG!b8O%W?`(-c?t5iSk(Ol!07{`s3YUQ`8$L5MBtK$^y9&kfJ=<jahas!m3%Wt<~;~}Ka1pBxI=ZH+83p~Cq~u>7#2ys
z>|QnM-+b$Nq^T@&%=cGao~G9lCRLGQuZC{LFPH~&;5=A&2JQ8n#FNZMW{=eFG}^8VqBRk&y^(4RenembLhcMo@>3tmn{DbuMx&qN9tnssk|{%7jvxaXFP>H
3v@|W$*~l9&YuBoXQWKa4wX->d<MKIsa+I%MH$JmjKsr}@~oU@Vp;53Nq@{+{JBIr&^<Ouf4iiANvuQal*ZQ57Hw%p{eVYx6<fl3v;b{$r2L}$(3VDw0cvu!
_1670<_gn3^EGG_W!jyGC&dkN2y@2-a1_Q?DI&&-<viXSk;f2SjQ<9Ji@l=wx$@GyUm8KaFjn<~GU6Ue!c}wckvBxKBvMDEnFcRO&b@;$9v?Zr=<BW17lE%$
F)`*!YdGl2g;H-x?A7x0?3<#v@p9|EZro1H1GJ&!s3>ki+T{^*-XYC|zL+EbT=r?8+c_y8S4d=wVwEeys!@9UzK^^mil0oPcaPC;lX_ocy*&F?WG#Xkemh++
#j%UW*E_D4-9Wc+!rH`qzB`=GG=CgeZ-MSba+w?oL?pqI*pkRvgmXNLrRHr>ybpP|B5xVw=6$LXpL%0>621Ivvj^xhBKD%wSkD2sZEW5$n%Co@wT!J}J=ku1
M-;;+1gr=6)yX=*Js3GRU9XKXJ;jIRyfu&6ivGAAc=iELSLB?st<{uEvd$8#EJn+VrQ4ENDMuE4of=TuFN)C-dlc$g0=TJ>{$29*>Nx{^*H6e7iSO&wmxI6?
b?u1sjlSv{$NTAC>F*YrBXAD@t`cxZB5-ObY|jABxN#hp2spj_@^d5s{(Atq0Oc~xdT4oo2LPS{cnRPLzzKjq0Vq9?p8($lC<0gw@I!!|06~DK0Cod(dn9?s
q5Tx#EP#>+UVs#Uc>pB<D*@I4H~@HnZ2<QH1OXlg_yxf80DAyl12_UO0B{oEQ-Hq!T;!#>qQNKe-fzBbGox2<^~DaChr5m2Ouk3&+?<uiTTAmQQiB-!o?<0F
u_KDO5LdzR<Cy;;5>vU`Rm*uifccif%sDuoD|Xv?d#%+`A;0@DDlAT(b5BN-|57Y;b6lx?z1!;EOp26?INs81=Zjr+VWEW7BevA);VsgOsx5e5=Bo2LxP^8H
x76Ce!OVA$V@s^gItNz>UO^nnkzdU~oDfsNTiv|3ak10pT1D<sEq2=RosfOYC0f6!D&?%3E<uxbRHZI!ovby?voZ?YQsvx0=dH6e*K&<W2-<<o#1>WI;J8NO
kE(Qd7Rml2uS89JvjcliROI_1LJmc(vfBBDE_a39S?}PMt^XmCEhRNIjWsp3t_J*jD|{zP?`_guwRG21+fe6l!ilb?#>4S7*2cyfesd#?-z8zZ9?mVl?IXks
xTboJ#}|24cRhG%6JqS(7S0K4|3Ok?ZSd6Ba1a>CU{X^n^$dy{qyZBfNEY;6>tU@ZYg|q`{G`gd-sR@W^D6Kh{d=B0Dv9rq%GT(%J9!&9s<J`!3Hd-}YXTob
Z;HA>rq-z&xQ5zB@WUK6zNNFmQKUfa;oS}nB2bJyXKh0x;nbVL;>f+~rdkgj-+?`M?FKjbv9b&zZ>{HwT#&N=P&IiZ>Q&MqEdmP7D+|jPXBg<4a@<23|8;Pi
WyMlU>A38a#{U~=@NBAe^U|!jjS^H<SXPW{a_#yiU;69E-}meF1rxp(7)reM{ol3g+V#y{{P_3Rgxr$;o%Ffs+3CgUi_<I8SEtvcZ%N;g{z&@A={K@7*km@9
W!XH|%x++xV0W><X7{siutTiYFwJnYVWxpKlp0<#>@yrNyk$6UIBgg<{LOHEMtVkJMoC6R2A8oZ<DrbFGX6c|K*m6Z);P^L%a~$JGiDj{jpfE_qutnO+-&?0
<4eX@jE9XkW!{$Ap7}^-DD(5oFEXcQ-IO&eD=lkF)+1T(XN_i^&r)R1%FfHSX5XE?Bm24Rp6qwBN3#{CX{Luw`%LeeQgbqM?#QXh@#Y-Q`D4z^c~8zeHSe=|
sq-!K>*nvAzkB|h^H0qG!~FB}V{*TpJ3n_t?xx(Gxq;k=a-Yn7A@_H=7jxOXd3lTTD)Uz7HRU~*w?FT2-rIQ}<c;K|=V#@w$hYR#=Woy7ng4M9Px7D1e<}Y!
{-5)s7u>Mm)&+Mj7+!!cZ1MNib65jwVlC{Q>{fO=+rj>U{e=CD9cBN)sthTHV#8v?QiIRnH~hlzhT(+aoZ-5RX&KWq=4V(k$}?7G_%i$%`Nk6CQseDLtI=Wn
o$(LGPmG@%RhhcX>6y1?a+$77Z>BHv!OUM~zMQ!)^Kj;1=BJr|%$%L|gRIP~;;bcET$VG7&)SytaMsVW_GF#QnvxxtePj0bvoo_dXFr|&-`VH0wWe97@0kpy
d8Q)M64MIPYSVht4^3{<7Sndq{icUZPndpTdfxPs=~dGK(;KD%(}$+BCh0{4z8g@dC#EN*GwJx^8Q)Q>4H|>ipf|)Dax)4t%n<WZu!PXR^OorK68*L7|K0V!
t5acn
'''

try:
    main()
except Stop as e:
    okno("blad", str(e))
    sys.exit(1)
except Exception as e:
    okno("blad", "Coś poszło nie tak: " + type(e).__name__ + ": " + str(e))
    raise
