"""Hadis kıssası: birbirini tamamlayan sahih hadisleri sahne sahne anlatan dikey Shorts (yayına bağlı DEĞİL, örnek).

Hadis metni, tercüme, derece ve kaynak yalnızca HadeethEnc API'sinden gelir ve değiştirilmez; burada yazılı olanlar
yalnızca kanca ve kapanış cümlesidir (kullanıcı onayından geçer). Sahih olmayan hadis reddedilir (hadis.hadis_getir).
Ses: telifsiz doğa sesi. Yazı kareleri playwright ile çizilir (hadis_kareler.js).

Kullanım:  python hadis_hikaye.py ogle-sunneti   → out/hadis-ogle-sunneti.mp4 + .json
"""
import json
import shutil
import subprocess
import sys

import hadis
from shorts import CACHE, CIKTI, FFMPEG, FPS, KANAL, KOK, arkaplan_videosu

ALTIN = "#f3dc9c"
GECIS = 0.8
# Klibin yalnızca üstten bu oranı kullanılır. 34260'ın alt köşesinde uzakta iki kişi var; kadraj dışında kalsın.
UST_ORAN = {34260: 0.82}

HIKAYELER = {
    "ogle-sunneti": {
        "kanca": "Peygamberimizin asla terk etmediği namazlar",
        "kanca_vurgu": "asla terk etmediği",
        "kanca_klip": 34260,
        "hadisler": [
            {"id": 11249, "klip": 88560, "vurgu": "asla terk etmezdi."},
            {"id": 11251, "klip": 25780, "vurgu": "Allah ona Cehennem ateşini haram kılar.»", "arapca": True},
        ],
        "kapanis": "Bugün öğle namazında sen de başla",
        "kapanis_vurgu": "sen de başla",
        "kapanis_klip": 382582,
        "baslik": "Peygamberimizin asla terk etmediği namazlar | Günün Hadisi",
    },
}


def bol(metin):
    """Râvi cümlesi / asıl söz. «...» yoksa ilk ': ' yerinden ayrılır; metin değişmez."""
    ravi, soz = hadis.bol(metin)
    if not ravi and ": " in metin:
        i = metin.index(": ") + 1
        ravi, soz = metin[:i].strip(), metin[i:].strip()
    return ravi, soz


def sahneler_kur(h):
    """Sahne listesi (sn cinsinden bas/son) ve her sahnenin arka plan klibi."""
    sahneler, t = [], 0.0

    def ekle(sure, klip, ogeler, kal=False):
        nonlocal t
        sahneler.append({"bas": round(t, 3), "son": round(t + sure, 3), "klip": klip, "ogeler": ogeler, "kal": kal})
        t += sure

    # İlk kare boş kalmasın (Shorts'ta ilk saniye belirleyici): kanca hemen görünür.
    ekle(3.4, h["kanca_klip"], [
        {"tur": "kanca", "metin": h["kanca"], "vurgu": h["kanca_vurgu"], "kelime": True, "bas": -0.35, "adim": 0.13},
        {"tur": "cizgi", "bas": 0.5}])
    veriler = []
    for x in h["hadisler"]:
        d = hadis.hadis_getir(x["id"])
        veriler.append(d)
        ravi, soz = bol(d["hadeeth"])
        if x["vurgu"] not in soz:
            raise SystemExit(f"Vurgu metinde yok: {x['vurgu']}")
        ogeler, b = [{"tur": "ravi", "metin": ravi, "bas": 0.2}], 0.9 + len(ravi.split()) / 7
        if x.get("arapca"):
            ogeler.append({"tur": "arapca", "metin": hadis.bol(d["hadeeth_ar"])[1], "bas": 0.7})
        ogeler += [
            {"tur": "cizgi", "bas": b - 0.4},
            {"tur": "metin", "metin": soz, "vurgu": x["vurgu"], "kelime": True, "bas": b, "adim": 0.27}]
        son = b + len(soz.split()) * 0.27
        ogeler.append({"tur": "kaynak", "metin": f"{d['grade']} · {d['attribution']}",
                       "alt": f"Kaynak: HadeethEnc.com · #{x['id']}", "bas": son})
        ekle(son + 2.8, x["klip"], ogeler)
    ekle(4.0, h["kapanis_klip"], [
        {"tur": "kanca", "metin": h["kapanis"], "vurgu": h["kapanis_vurgu"], "kelime": True, "bas": 0.2, "adim": 0.16},
        {"tur": "cizgi", "bas": 1.0},
        {"tur": "kanal", "metin": KANAL, "bas": 1.3}], kal=True)
    return sahneler, veriler, t


def video_uret(ad):
    h = HIKAYELER[ad]
    sahneler, veriler, toplam = sahneler_kur(h)
    kare = round(toplam * FPS)
    is_klasoru = CACHE / "is" / f"hikaye-{ad}"
    CIKTI.mkdir(exist_ok=True)

    sayfa, kareler = is_klasoru / "sayfa.html", is_klasoru / "kare"
    yazi = [{k: v for k, v in s.items() if k != "klip"} for s in sahneler]
    html = ((KOK / "templates" / "hadis-hikaye.html").read_text(encoding="utf-8")
            .replace("/*DATA*/", json.dumps({"altin": ALTIN, "sahneler": yazi}, ensure_ascii=False))
            .replace("/*FONTS*/", (KOK / "fonts").as_uri() + "/"))
    # Yazılar değişmediyse (yalnızca klip değiştiyse) kareler yeniden çizilmez.
    if not (sayfa.exists() and sayfa.read_text(encoding="utf-8") == html and len(list(kareler.glob("*.png"))) == kare):
        shutil.rmtree(is_klasoru, ignore_errors=True)
        kareler.mkdir(parents=True)
        sayfa.write_text(html, encoding="utf-8")
        subprocess.run(["node", str(KOK / "hadis_kareler.js"), str(sayfa), str(kareler), str(kare), str(FPS)],
                       check=True)

    girdiler, f = [], []
    for i, s in enumerate(sahneler):
        # Her klip bir sonraki sahneye GECIS kadar taşar; xfade ile yumuşak geçilir.
        sure = s["son"] - s["bas"] + (GECIS if i < len(sahneler) - 1 else 0)
        girdiler += ["-stream_loop", "-1", "-t", f"{sure:.3f}", "-i", str(arkaplan_videosu(s["klip"]))]
        oran = UST_ORAN.get(s["klip"], 1)
        yakin = f"crop=iw*{oran}:ih*{oran}:(iw-ow)/2:0,scale=1080:1920," if oran < 1 else ""
        f.append(f"[{i}:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,{yakin}setsar=1,fps={FPS},"
                 f"trim=duration={sure:.3f},setpts=PTS-STARTPTS,settb=1/{FPS},format=yuv420p[k{i}]")
    onceki = "k0"
    for i in range(1, len(sahneler)):
        f.append(f"[{onceki}][k{i}]xfade=transition=fade:duration={GECIS}:offset={sahneler[i]['bas']:.3f}[x{i}]")
        onceki = f"x{i}"
    n = len(sahneler)
    girdiler += ["-framerate", str(FPS), "-i", str(is_klasoru / "kare" / "%05d.png"),
                 "-stream_loop", "-1", "-i", str(hadis.SES)]
    f.append(f"[{onceki}][{n}:v]overlay=eof_action=repeat,format=yuv420p[v]")
    f.append(f"[{n + 1}:a]volume=2.0,afade=t=in:st=0:d=1.0,afade=t=out:st={toplam - 1.5:.3f}:d=1.5[a]")

    mp4 = CIKTI / f"hadis-{ad}.mp4"
    subprocess.run([
        FFMPEG, "-y", "-loglevel", "error", *girdiler, "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]",
        "-t", f"{toplam:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(mp4)], check=True)

    satirlar = []
    for d in veriler:
        satirlar += [d["hadeeth"], f"📚 {d['grade']} · {d['attribution']}", f"🔗 {hadis.SAYFA.format(d['id'])}", ""]
    bilgi = {"baslik": h["baslik"], "aciklama": "\n".join(satirlar + ["#shorts #hadis #sünnet #namaz #islam"]),
             "etiketler": ["hadis", "günün hadisi", "sahih hadis", "sünnet namazlar", "namaz", "islam", "shorts"],
             "sure_sn": round(toplam, 2)}
    (CIKTI / f"hadis-{ad}.json").write_text(json.dumps(bilgi, ensure_ascii=False, indent=2), encoding="utf-8")
    return mp4, bilgi


if __name__ == "__main__":
    mp4, bilgi = video_uret(sys.argv[1])
    print(mp4, json.dumps(bilgi, ensure_ascii=False, indent=2), sep="\n")
