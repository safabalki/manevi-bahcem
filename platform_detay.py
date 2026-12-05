"""Facebook ve Instagram'da video bazında performans: hangi ayet hangi platformda tuttu.

Facebook Reels: beğeni, yorum, paylaşım ve (izin verirse) oynatma sayısı. Instagram Reels: beğeni, yorum ve (izin
verirse) izlenme. İzlenme metrikleri read_insights / instagram_manage_insights ister; yoksa beğeniye göre sıralanır.
Ayet kimliği açıklamanın ilk satırındaki "| Sure x-y" başlığından eşleştirilir.

Kullanım: python platform_detay.py [--json cikti.json]   (Actions'ta Summary'ye de yazar)
"""
import argparse
import json
import os
from pathlib import Path

import instagram

KOK = Path(__file__).resolve().parent


def _hepsi(yol, **p):
    veri, sonraki = [], None
    for _ in range(10):
        if sonraki:
            p["after"] = sonraki
        c = instagram._get(yol, **p)
        veri += c.get("data", [])
        sonraki = c.get("paging", {}).get("cursors", {}).get("after")
        if not c.get("paging", {}).get("next"):
            break
    return veri


def facebook(t):
    reels = _hepsi(f"/{t['sayfa_id']}/video_reels", access_token=t["token"], limit=100,
                   fields="id,description,created_time,likes.summary(true).limit(0),comments.summary(true).limit(0)")
    notlar = []
    satirlar = []
    for r in reels:
        s = {"id": r["id"], "baslik": (r.get("description") or "").split("\n")[0][:80],
             "tarih": r.get("created_time", "")[:10],
             "begeni": r.get("likes", {}).get("summary", {}).get("total_count", 0),
             "yorum": r.get("comments", {}).get("summary", {}).get("total_count", 0), "izlenme": None}
        satirlar.append(s)
    # İzlenme: önce tek videoda dene, izin yoksa hepsinde boşuna istek atma.
    if satirlar:
        for metrik in ("blue_reels_play_count", "fb_reels_total_plays", "post_video_views"):
            try:
                v = instagram._get(f"/{satirlar[0]['id']}/video_insights", access_token=t["token"], metric=metrik)
                if v.get("data"):
                    for s in satirlar:
                        try:
                            d = instagram._get(f"/{s['id']}/video_insights", access_token=t["token"], metric=metrik)["data"]
                            s["izlenme"] = d[0]["values"][0]["value"] if d else None
                        except Exception:
                            pass
                    notlar.append(f"Facebook izlenme metriği: {metrik}")
                    break
            except Exception as hata:
                notlar.append(f"Facebook {metrik}: {str(hata)[:120]}")
    return satirlar, notlar


def instagram_reels(t):
    medya = _hepsi(f"/{t['ig_id']}/media", access_token=t["token"], limit=100,
                   fields="id,caption,timestamp,like_count,comments_count,permalink")
    notlar, satirlar = [], []
    for m in medya:
        satirlar.append({"id": m["id"], "baslik": (m.get("caption") or "").split("\n")[0][:80],
                         "tarih": m.get("timestamp", "")[:10], "begeni": m.get("like_count", 0),
                         "yorum": m.get("comments_count", 0), "izlenme": None, "url": m.get("permalink")})
    if satirlar:
        for metrik in ("views", "plays"):
            try:
                instagram._get(f"/{satirlar[0]['id']}/insights", access_token=t["token"], metric=metrik)
                for s in satirlar:
                    try:
                        d = instagram._get(f"/{s['id']}/insights", access_token=t["token"], metric=metrik)["data"]
                        s["izlenme"] = d[0]["values"][0]["value"] if d else None
                    except Exception:
                        pass
                notlar.append(f"Instagram izlenme metriği: {metrik}")
                break
            except Exception as hata:
                notlar.append(f"Instagram {metrik}: {str(hata)[:120]}")
    return satirlar, notlar


def tablo(ad, satirlar, notlar, adet=25):
    anahtar = (lambda s: -(s["izlenme"] or 0)) if any(s["izlenme"] for s in satirlar) else (lambda s: -s["begeni"])
    c = [f"## {ad} ({len(satirlar)} Reels)\n"] + [f"> {n}" for n in notlar] + [""]
    c += ["| # | Video | Tarih | İzlenme | Beğeni | Yorum |", "|---|---|---|---|---|---|"]
    for i, s in enumerate(sorted(satirlar, key=anahtar)[:adet], 1):
        iz = f"{s['izlenme']:,}" if s["izlenme"] is not None else "—"
        c.append(f"| {i} | {s['baslik']} | {s['tarih']} | {iz} | {s['begeni']:,} | {s['yorum']} |")
    return "\n".join(c) + "\n\n"


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--json")
    args = a.parse_args()
    t = instagram.erisim()
    fb, fbn = facebook(t)
    ig, ign = instagram_reels(t)
    metin = tablo("Facebook", fb, fbn) + tablo("Instagram", ig, ign)
    print(metin)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(metin)
    if args.json:
        Path(args.json).write_text(json.dumps({"facebook": fb, "instagram": ig}, ensure_ascii=False, indent=1),
                                   encoding="utf-8")
