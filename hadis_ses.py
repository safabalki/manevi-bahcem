"""Seslendirme kayıtlarını hadis_hikaye.py için hazırlar: ses düzeyini eşitler, kelime zamanlarını çıkarır.

Ses: VoxCPM2 (openbmb/VoxCPM2, Apache-2.0; yerelde çalışır), sabit erkek ses sesler/hadis/ses-kaynak.mp3
(kullanıcının seçtiği "2-samimi", 2026-12-27; gerçek bir kişinin sesi değil, tarifle üretildi).
Kelime zamanları faster-whisper ile bulunur; metin whisper'dan ALINMAZ, yalnızca zamanı kullanılır.

Kullanım:  python hadis_ses.py ogle-sunneti parcalar.json wav_klasoru     (parcalar.json: {ad: okunan metin})
"""
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from faster_whisper import WhisperModel

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def sade(k):
    k = k.replace("I", "ı").replace("İ", "i").lower().translate(str.maketrans("âîû", "aiu"))
    return re.sub(r"[^a-zçğıöşü0-9]", "", k)


def hizala(metin, duyulan):
    """Metnin her kelimesine başlangıç anı: eşleşenler whisper'dan, aradakiler doğrusal dağıtılır."""
    kelimeler = metin.split()
    an = [None] * len(kelimeler)
    a, b = [sade(k) for k in kelimeler], [sade(k) for k, _, _ in duyulan]
    for i, j, n in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for x in range(n):
            an[i + x] = duyulan[j + x][1]
    eslesen = sum(x is not None for x in an)
    noktalar = [(-1, 0.0)] + [(i, x) for i, x in enumerate(an) if x is not None] + [(len(an), duyulan[-1][2])]
    for (i, x), (j, y) in zip(noktalar, noktalar[1:]):
        for n in range(i + 1, j):
            an[n] = x + (y - x) * (n - i) / (j - i)
    return [round(x, 2) for x in an], eslesen


if __name__ == "__main__":
    ad, parcalar, kaynak = sys.argv[1], json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")), Path(sys.argv[3])
    hedef = Path(__file__).resolve().parent / "sesler" / "hadis" / ad
    hedef.mkdir(parents=True, exist_ok=True)
    model, sonuc = WhisperModel("small", device="cpu", compute_type="int8"), {}
    for p, metin in parcalar.items():
        mp3 = hedef / f"{p}.mp3"
        # Baştaki/sondaki sessizlik kırpılır, düzey eşitlenir.
        kirp = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05"
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(kaynak / f"{p}.wav"), "-af",
                        f"{kirp},areverse,{kirp},areverse,loudnorm=I=-16:TP=-1.5", "-ar", "48000", "-b:a", "160k",
                        str(mp3)], check=True)
        ham = subprocess.run([FFMPEG, "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                             capture_output=True, check=True).stdout
        dalga = np.frombuffer(ham, np.int16).astype(np.float32) / 32768
        bolumler, bilgi = model.transcribe(dalga, language="tr", word_timestamps=True)
        duyulan = [(w.word, w.start, w.end) for s in bolumler for w in s.words]
        an, eslesen = hizala(metin, duyulan)
        sonuc[p] = {"sure": round(bilgi.duration, 2), "kelimeler": an}
        print(p, sonuc[p]["sure"], "sn · eşleşen", f"{eslesen}/{len(an)}", "·", "".join(k for k, _, _ in duyulan))
    (hedef / "zaman.json").write_text(json.dumps(sonuc, ensure_ascii=False, indent=1), encoding="utf-8")
