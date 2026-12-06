"""HadeethEnc'den (Türkçe) hadisleri birebir çeker -> site/icerik/hadisler.json

Dini metin elle yazılmaz: başlık, metin, derece ve kaynak HadeethEnc API'sinden gelir.
Kullanım: python uygulama/araclar/hadis_cek.py
"""
import json
import pathlib
import subprocess

KOK = pathlib.Path(__file__).resolve().parent.parent
HEDEF = KOK / "site" / "icerik" / "hadisler.json"
GOREVLER = KOK / "site" / "icerik" / "gorevler.json"
EK = [3711, 4202, 4540, 6255, 11261, 4560, 4555, 65088, 3449, 5354, 5845, 6337, 3365, 3591, 3366, 5435]
IZINLI = {"Sahih Hadis", "Hasen hadis", "Hasen Hadis"}


def cek(hid):
    # urllib 403 alıyor; curl çalışıyor
    url = f"https://hadeethenc.com/api/v1/hadeeths/one/?language=tr&id={hid}"
    out = subprocess.run(["curl", "-s", "-m", "30", url], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def main():
    gorevler = json.loads(GOREVLER.read_text(encoding="utf-8"))
    ids = set(EK)
    for g in gorevler["gorevler"]:
        ids.update(g.get("hadisler", []))
    for b in gorevler["bildirimler"].values():
        ids.update(b.get("hadisler", []))
    sonuc = {}
    for hid in sorted(ids):
        d = cek(hid)
        if d.get("grade") not in IZINLI:
            raise SystemExit(f"{hid}: derece kabul edilmiyor ({d.get('grade')})")
        sonuc[str(hid)] = {
            "id": hid,
            "baslik": d["title"].strip(),
            "metin": d["hadeeth"].strip(),
            "derece": d["grade"].strip(),
            "kaynak": d["attribution"].strip(),
            "link": f"https://hadeethenc.com/tr/browse/hadith/{hid}",
        }
        print(hid, d["grade"], "|", d["title"][:70])
    HEDEF.write_text(json.dumps(sonuc, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(sonuc), "hadis ->", HEDEF)


if __name__ == "__main__":
    main()
