#!/usr/bin/env python3
# Instalator GTA 2: Definitive Retro Edition PL na SteamOS / Bazzite (GryPoPolsku.pl) - wersja probna 0.1
# Co robi: 1) bierze paczke, ktora masz juz pobrana, 2) rozpakowuje ja do ~/Games/GryPoPolsku/GTA2
#    (przy aktualizacji kopiuje zapisy i wlasna muzyke z poprzedniej wersji, zostawia jej jedna kopie, a starsze kopie usuwa),
# 3) dodaje gre do Steama razem z okladka i tlem. Pada nie trzeba wlaczac - gra obsluguje go sama.
#    Z internetu pobiera 4 obrazki (GryPoPolsku.pl), a gdy paczka jest w formacie RAR - takze oficjalny program 7-Zip
#    (github.com/ip7z/7zip, kasowany po rozpakowaniu). Gry nie pobiera i nie prosi o haslo.
import hashlib, io, lzma, os, re, shutil, struct, subprocess, sys, tarfile, time, urllib.request, zipfile, zlib
from pathlib import Path

TYTUL = "GTA 2 PL - instalator"
NAZWA = "GTA 2: Definitive Retro Edition PL"
WZOR = re.compile(r"^GTA2_(?:DRE_)?(\d[\d.]*)_PL.*\.(?:zip|rar)$", re.I)   # np. GTA2_1.37_PL.rar
ZNANE = {"1.37": "0eb43dddb0f527542048f459b007efdce07b151c02c389e0a1b081033fc53d2a"}
SIEDEM = ("https://github.com/ip7z/7zip/releases/download/26.06/7z2606-linux-x64.tar.xz",   # oficjalny 7-Zip dla Linuksa
          "2b539cf067b2ad48e1baa5093dbaa8818b73542d1222a0ffde9dc5f2922ea62e")
DOM = Path.home()
NASZE = "https://pliki.grypopolsku.pl/steam-deck/gta2/"
OBRAZKI = {"p.jpg": NASZE + "okladka.jpg", ".jpg": NASZE + "kafelek.jpg", "_hero.jpg": NASZE + "tlo.jpg", "_logo.png": NASZE + "logo.png"}
CEL = DOM / "Games" / "GryPoPolsku" / "GTA2"
PROGRAM = "GTA2_DRE_Starter.exe"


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
        raise Stop("Nie widzę paczki z grą.\n\nPobierz ją ze strony gry na GryPoPolsku.pl (nazwa pliku zaczyna się od GTA2), "
                   "zostaw ją w folderze Pobrane (Downloads) i uruchom instalator jeszcze raz.")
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
    tymcz = CEL.parent / ".GTA2-rozpakowywanie"
    shutil.rmtree(tymcz, ignore_errors=True)
    try:
        gra = tymcz / "gra"
        gra.mkdir(parents=True)
        if rar:
            rozpakuj_rar(plik, gra, tymcz)
        else:
            with zipfile.ZipFile(plik) as z:
                z.extractall(gra)
        # program lezy od razu w paczce (1.37) albo w jednym folderze
        exe = [p for p in list(gra.glob("*")) + list(gra.glob("*/*")) if p.is_file() and p.name.lower() == PROGRAM.lower()]
        if len(exe) != 1:
            raise Stop("W tej paczce nie ma pliku " + PROGRAM + " tam, gdzie powinien być. To chyba nie jest właściwy plik.")
        if CEL.exists():   # poprzednia instalacja (z zapisami) zostaje obok jako kopia
            CEL.rename(CEL.with_name("GTA2-poprzednia-" + time.strftime("%Y%m%d-%H%M%S")))
        exe[0].parent.rename(CEL)
        return CEL / exe[0].name
    except (zipfile.BadZipFile, zlib.error, OSError) as e:
        raise Stop("Nie udało się rozpakować paczki: " + str(e))
    finally:
        shutil.rmtree(tymcz, ignore_errors=True)


def kopie():
    """Foldery z poprzednimi wersjami, od najnowszego. Tylko te, ktore zrobil ten instalator."""
    return sorted((p for p in CEL.parent.glob("GTA2-poprzednia-*") if re.fullmatch(r"GTA2-poprzednia-\d{8}-\d{6}", p.name)
                   and p.is_dir() and not p.is_symlink()), reverse=True)


def pliki_zapisow(folder):
    """Zapisy (player) i wlasna muzyka gracza (User Music). Ustawien nie kopiujemy - tak zaleca autor paczki."""
    return [p.relative_to(folder) for n in ("player", "User Music") for p in (folder / n).rglob("*")
            if p.is_file() and p.name != ".dre-session"]


def przenies_zapisy():
    """Kopiuje zapisy z ostatniej wersji, ktora je ma. Oryginaly zostaja w starym folderze. Zwraca liczbe plikow."""
    for stara in kopie():
        zapisy = pliki_zapisow(stara)
        if zapisy:
            for p in zapisy:
                if p.parts[0] != "player" and (CEL / p).exists():   # muzyki z nowej paczki nie podmieniamy
                    continue
                (CEL / p).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(stara / p, CEL / p)
            return len(zapisy)
    return 0


def posprzataj():
    """Zostawia jedna kopie: najnowsza w innej wersji niz obecna (a gdy takiej nie ma - po prostu najnowsza).
    Kopii, w ktorej jest zapis nieobecny w grze, nie usuwa. Zwraca kopie, ktore zostaly."""
    try:
        wszystkie = kopie()
        gra = (CEL / PROGRAM).read_bytes()
        inne = [k for k in wszystkie if not (k / PROGRAM).is_file() or (k / PROGRAM).read_bytes() != gra]
        zostaje = (inne or wszystkie)[:1]
        for k in wszystkie:
            if k not in zostaje and all((CEL / p).is_file() for p in pliki_zapisow(k)):
                shutil.rmtree(k, ignore_errors=True)
    except OSError:
        pass
    return kopie()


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
        if not sa:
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
                   ". Kliknij " + PROGRAM + " prawym przyciskiem i wybierz „Add to Steam”.")
    lista = drzewo[0][2]
    sciezka = ('"' + str(exe) + '"').encode()
    for t, _, wpis in lista:
        for _, n, w in (wpis if t == 0 else []):
            if n.lower() == b"exe" and w == sciezka:
                return False, numer(wpis)   # skrot juz jest (ponowna instalacja) - ustawien gracza nie zmieniamy
    nazwa = NAZWA.encode()
    appid = zlib.crc32(sciezka + nazwa) | 0x80000000
    s = lambda n, w="": (1, n, w if isinstance(w, bytes) else w.encode())
    i = lambda n, w=0: (2, n, struct.pack("<I", w))
    nr = max([int(n) for t, n, _ in lista if n.isdigit()], default=-1) + 1
    lista.append((0, str(nr).encode(), [
        i(b"appid", appid), s(b"AppName", nazwa), s(b"Exe", sciezka), s(b"StartDir", '"' + str(exe.parent) + '/"'),
        s(b"icon"), s(b"ShortcutPath"), s(b"LaunchOptions"), i(b"IsHidden"), i(b"AllowDesktopConfig", 1),
        i(b"AllowOverlay", 1), i(b"OpenVR"), i(b"Devkit"), s(b"DevkitGameID"), i(b"DevkitOverrideAppID"),
        i(b"LastPlayTime"), s(b"FlatpakAppID"), (0, b"tags", [])]))
    if plik.exists():
        shutil.copy2(plik, plik.with_name("shortcuts.vdf.kopia-gpp-" + time.strftime("%Y%m%d-%H%M%S")))
    nowy = plik.with_name("shortcuts.vdf.gpp-nowy")
    nowy.write_bytes(zapisz_vdf(drzewo))
    os.replace(nowy, plik)
    return True, appid


def main():
    if os.getuid() == 0:
        raise Stop("Nie uruchamiaj instalatora jako administrator (sudo).")
    steam = folder_steama()
    kto = konto(steam)
    paczka = znajdz_paczke()
    if not okno("pytanie", "Zainstaluję GTA 2 PL z pliku:\n" + paczka.name + "\n\nFolder gry:\n" + str(CEL) +
                "\n\nNa chwilę zamknę Steama, żeby dodać do niego grę. Zaczynamy?"):
        return
    dymek("Sprawdzam i rozpakowuję paczkę. To może potrwać minutę lub dwie.")
    sprawdz_paczke(paczka)
    cel_exe = rozpakuj(paczka)
    try:
        zapisy = przenies_zapisy()
    except OSError:
        zapisy = -1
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
         ("\n\nTwoje zapisy gry są już w nowej wersji. Ustawienia (grafika, dźwięk, sterowanie) wybierz od nowa." if zapisy > 0 else
          "\n\nNie udało się skopiować zapisów gry. Są nadal w starym folderze." if zapisy < 0 else "") +
         ("\n\nKopia poprzedniej wersji została w folderze:\n" + "\n".join(map(str, stare)) if stare else "") +
         "\n\nPada nie trzeba ustawiać, gra obsługuje go od razu.")


try:
    main()
except Stop as e:
    okno("blad", str(e))
    sys.exit(1)
except Exception as e:
    okno("blad", "Coś poszło nie tak: " + type(e).__name__ + ": " + str(e))
    raise
