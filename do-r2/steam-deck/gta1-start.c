/* GTA1-start.exe (GryPoPolsku.pl) - mały program pomocniczy do GTA 1 na SteamOS / Bazzite.
   Gra przy starcie czyta z rejestru język i 10 klawiszy. Gdy ich nie ma, pokazuje błąd 257.426 "Please run 'Settings' first".
   Program dopisuje brakujące wartości (istniejących nie zmienia), a potem uruchamia GTA1.exe z tego samego folderu.
   Kompilacja: i686-w64-mingw32-gcc -Os -s -mwindows -municode -o GTA1-start.exe start.c -ladvapi32 */
#include <windows.h>
#include <wchar.h>

static void dopisz(const wchar_t *klucz, const wchar_t *nazwa, DWORD wartosc)
{
    HKEY k;
    DWORD typ, stara, ile = sizeof stara;
    if (RegCreateKeyExW(HKEY_CURRENT_USER, klucz, 0, NULL, 0, KEY_READ | KEY_WRITE, NULL, &k, NULL) != ERROR_SUCCESS)
        return;
    if (RegQueryValueExW(k, nazwa, NULL, &typ, (BYTE *)&stara, &ile) != ERROR_SUCCESS || typ != REG_DWORD)
        RegSetValueExW(k, nazwa, 0, REG_DWORD, (const BYTE *)&wartosc, sizeof wartosc);
    RegCloseKey(k);
}

int WINAPI wWinMain(HINSTANCE a, HINSTANCE b, PWSTR c, int d)
{
    /* lewo, prawo, przód, tył, hamulec/skok (spacja), strzał (Ctrl), wejście (Enter), poprzednia broń (Z), specjalny (Tab), następna broń (X) */
    static const DWORD klawisze[10] = {0xCB, 0xCD, 0xC8, 0xD0, 0x39, 0x1D, 0x1C, 0x2C, 0x0F, 0x2D};
    wchar_t folder[MAX_PATH], exe[MAX_PATH + 16], linia[MAX_PATH + 20], nazwa[16], *koniec;
    STARTUPINFOW si = {sizeof si};
    PROCESS_INFORMATION pi;
    DWORD kod = 1, n = GetModuleFileNameW(NULL, folder, MAX_PATH);
    int i;

    dopisz(L"Software\\DMA Design\\Grand Theft Auto", L"Language", 0);
    for (i = 0; i < 10; i++) {
        wsprintfW(nazwa, L"Control %d", i);
        dopisz(L"Software\\DMA Design\\Grand Theft Auto\\Controls", nazwa, klawisze[i]);
    }

    if (!n || n >= MAX_PATH || !(koniec = wcsrchr(folder, L'\\')))
        return 1;
    *koniec = 0;
    wsprintfW(exe, L"%s\\GTA1.exe", folder);
    wsprintfW(linia, L"\"%s\"", exe);
    if (!CreateProcessW(exe, linia, NULL, NULL, FALSE, 0, NULL, folder, &si, &pi)) {
        MessageBoxW(NULL, L"Nie udało się uruchomić GTA1.exe.", L"GTA 1 PL", MB_ICONERROR);
        return 1;
    }
    WaitForSingleObject(pi.hProcess, INFINITE);
    GetExitCodeProcess(pi.hProcess, &kod);
    return (int)kod;
}
