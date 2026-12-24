#!/usr/bin/env python3
# Instalator GTA 1: Definitive Retro Edition PL na SteamOS / Bazzite (GryPoPolsku.pl) - wersja probna 0.1
# Co robi: 1) bierze paczke, ktora masz juz pobrana, 2) rozpakowuje ja do ~/Games/GryPoPolsku/GTA1,
# 3) dodaje GTA1.exe do Steama razem z ustawieniem grafiki. Niczego nie pobiera i nie prosi o haslo.
import hashlib, os, re, shutil, struct, subprocess, sys, time, zipfile, zlib
from pathlib import Path

TYTUL = "GTA 1 PL - instalator"
NAZWA = "GTA 1: Definitive Retro Edition PL"
OPCJE = 'WINEDLLOVERRIDES="ddraw=n,b" %command%'
WZOR = re.compile(r"^GTA1_DRE_[\d.]+_PL.*\.zip$", re.I)
ZNANE = {"GTA1_DRE_2.05_PL": "28476e303fafe7d6db6c641539e1dab20b7059b15fc93886e13dc019eafcafb1"}
DOM = Path.home()
CEL = DOM / "Games" / "GryPoPolsku" / "GTA1"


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
        raise Stop("Nie widzę paczki z grą.\n\nPobierz plik GTA1_DRE_…_PL.zip ze strony gry na GryPoPolsku.pl, "
                   "zostaw go w folderze Pobrane (Downloads) i uruchom instalator jeszcze raz.")
    return max(zipy, key=lambda f: f.stat().st_mtime)


def sprawdz_paczke(plik):
    h = hashlib.sha256()
    with open(plik, "rb") as f:
        for kawalek in iter(lambda: f.read(1 << 20), b""):
            h.update(kawalek)
    try:
        z = zipfile.ZipFile(plik)
    except zipfile.BadZipFile:
        raise Stop("Paczka jest uszkodzona albo pobrała się tylko w części. Pobierz ją jeszcze raz.")
    exe = [n for n in z.namelist() if n.count("/") == 1 and n.lower().endswith("/gta1.exe")]
    if len(exe) != 1:
        raise Stop("W tej paczce nie ma pliku GTA1.exe tam, gdzie powinien być. To chyba nie jest właściwy plik.")
    gora = exe[0].split("/")[0]
    if gora in ZNANE and h.hexdigest() != ZNANE[gora]:
        raise Stop("Ten plik różni się od paczki, którą sprawdziliśmy (" + gora + "). "
                   "Pobierz ją jeszcze raz ze strony gry.")
    if gora not in ZNANE and not okno("pytanie", "Ten instalator nie zna jeszcze wersji " + gora + ".\n\nInstalować mimo to?"):
        raise Stop("Przerwane. Nic nie zostało zmienione.")
    return z, gora, exe[0].split("/")[1]


def rozpakuj(z, gora, exe):
    pliki = [i for i in z.infolist() if i.filename.startswith(gora + "/")]
    potrzeba = sum(i.file_size for i in pliki) + 200 * 1024 * 1024
    CEL.parent.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(CEL.parent).free < potrzeba:
        raise Stop("Za mało wolnego miejsca na dysku. Potrzeba około " + str(potrzeba // 1048576) + " MB.")
    tymcz = CEL.parent / ".GTA1-rozpakowywanie"
    shutil.rmtree(tymcz, ignore_errors=True)
    try:
        for i in pliki:
            z.extract(i, tymcz)
    except (zipfile.BadZipFile, zlib.error, OSError) as e:
        shutil.rmtree(tymcz, ignore_errors=True)
        raise Stop("Nie udało się rozpakować paczki: " + str(e))
    stara = None
    if CEL.exists():   # poprzednia instalacja (z zapisami) zostaje obok, niczego nie kasujemy
        stara = CEL.with_name("GTA1-poprzednia-" + time.strftime("%Y%m%d-%H%M%S"))
        CEL.rename(stara)
    (tymcz / gora).rename(CEL)
    shutil.rmtree(tymcz, ignore_errors=True)
    return CEL / exe, stara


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


def dodaj_do_steama(plik, exe):
    stare = plik.read_bytes() if plik.exists() else b"\0shortcuts\0\x08\x08"
    try:
        drzewo = czytaj_vdf(stare)
        if zapisz_vdf(drzewo) != stare or len(drzewo) != 1 or drzewo[0][0] != 0:
            raise ValueError("inny format")
    except (ValueError, IndexError):
        raise Stop("Nie rozumiem listy gier Steama, więc jej nie ruszam. Gra jest rozpakowana w " + str(CEL) +
                   ". Kliknij GTA1.exe prawym przyciskiem i wybierz „Add to Steam”.")
    lista = drzewo[0][2]
    sciezka = ('"' + str(exe) + '"').encode()
    for t, _, wpis in lista:
        if t == 0 and any(n.lower() == b"exe" and w == sciezka for _, n, w in wpis):
            return False   # skrot juz jest (ponowna instalacja) - ustawien gracza nie zmieniamy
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
    return True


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
    z, gora, exe = sprawdz_paczke(paczka)
    with z:
        cel_exe, stara = rozpakuj(z, gora, exe)
    dymek("Dodaję grę do Steama.")
    dzialal = zamknij_steam()
    try:
        nowa = dodaj_do_steama(kto / "config/shortcuts.vdf", cel_exe)
    finally:
        if dzialal:
            subprocess.Popen(["steam"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    okno("info", "Gotowe! " + ("Gra jest w Steamie jako:\n" + NAZWA if nowa else "Gra była już w Steamie, więc wymieniłem tylko jej pliki.") +
         ("\n\nPoprzednia wersja razem z zapisami została w folderze:\n" + str(stara) if stara else "") +
         "\n\nUwaga: Bitdefender zgłasza alarm przy London 1961 i nie wiadomo jeszcze dlaczego. Tej części na razie nie uruchamiaj.")


try:
    main()
except Stop as e:
    okno("blad", str(e))
    sys.exit(1)
except Exception as e:
    okno("blad", "Coś poszło nie tak: " + type(e).__name__ + ": " + str(e))
    raise
