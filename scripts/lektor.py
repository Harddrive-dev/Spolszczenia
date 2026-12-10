# Lektor do newsa przez Gemini API (11.12.2026) – używa workflow lektor.yml.
# Użycie: python3 scripts/lektor.py <plik_z_tekstem> <wyjscie.wav>
# Zmienne: GEMINI_API_KEY (sekret), GLOS (voice_… = „Newsy GryPoPolsku 2”), STYL (pole Style z AI Studio), MODEL.
import os, sys, struct, re
from google import genai
from google.genai import types

tekst = open(sys.argv[1], encoding="utf-8").read().strip()
wyj = sys.argv[2]
client = genai.Client(api_key=os.environ["GEMINI_API_KEY"], http_options=types.HttpOptions(api_version="v1beta"))
cfg = types.GenerateContentConfig(
    temperature=1,
    response_modalities=["audio"],
    speech_config=types.SpeechConfig(voice_config=types.VoiceConfig(voice=os.environ["GLOS"])),
)
tresc = [types.Content(role="user", parts=[types.Part(
    text="## Transcript:\n" + tekst,
    speech_metadata=types.SpeechMetadata(style=os.environ.get("STYL", "")),
)])]
dane, mime = bytearray(), ""
for ch in client.models.generate_content_stream(model=os.environ.get("MODEL", "gemini-3.8-flash-tts"), contents=tresc, config=cfg):
    if ch.parts and ch.parts[0].inline_data and ch.parts[0].inline_data.data:
        dane.extend(ch.parts[0].inline_data.data); mime = ch.parts[0].inline_data.mime_type
if not dane:
    sys.exit("Brak dźwięku w odpowiedzi Gemini")
# surowe PCM (audio/L16;rate=24000) → WAV
rate = int((re.search(r"rate=(\d+)", mime or "") or [0, 24000])[1]); bits = 16
m = re.search(r"L(\d+)", mime or "")
if m: bits = int(m.group(1))
blok = bits // 8
nag = struct.pack("<4sI4s4sIHHIIHH4sI", b"RIFF", 36 + len(dane), b"WAVE", b"fmt ", 16, 1, 1, rate, rate * blok, blok, bits, b"data", len(dane))
open(wyj, "wb").write(nag + bytes(dane))
print(f"OK {mime} {len(dane)/(rate*blok):.1f} s")
