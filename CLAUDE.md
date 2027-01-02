# Manevi Bahçem — Kur'an Shorts otomasyonu

YouTube kanalı **Manevi Bahçem** (@manevibahcem, kanal id `UCjPVcmgjAKGRXcTq7EfMhrg`, marka hesabı) için her gün
seçme ayetlerden dikey Shorts üretip yükleyen sistem. Kullanıcının hedefi: çok izlenmek. Kullanıcıyla **Türkçe** konuş.

## Değişmez içerik kuralları

- **Kur'an metnini, meali veya hadisi asla yapay zekâyla üretme ya da elle yazma.** Arapça kelimeler, tilavet ve kelime
  zamanlamaları api.quran.com'dan (recitation 7 = Alafasy), meal api.alquran.cloud'dan (`tr.yazir`, Elmalılı — telif
  serbest; Diyanet meali telifli) gelir. Kendi tefsir/yorumunu ekleme.
- Peygamber, melek, sahabe tasviri yok. Arka planlar yalnızca insansız doğa/mimari görüntüler.
- Arka plan klipleri yalnızca kullanıcının onayladığı `arkaplanlar.json` kütüphanesinden seçilir; otomatik aramadan
  gelen klip doğrudan yayına girmez (uygunsuz görüntü riski).
- Ayet listesi (`ayetler.json`) — başlık ve kanca cümlesi dahil — kullanıcı onayından geçer. Kancalar saygılı olur,
  "izlemeyen pişman olur" tarzı tık tuzağı yok.
- İleride: "Günün Hadisi" yalnızca derecesi belirtilmiş kaynaktan (HadeethEnc), kaynak gösterilerek; "Dinin Temelleri"
  tam otomatik değil, metni kullanıcı/hoca onaylar.

## Kullanıcının verdiği kararlar

- Tek kanal, birden fazla seri (Günün Ayeti şimdi; hadis, dinin temelleri, dualar sonra).
- Türkçe seslendirme denenecekse **kadın sesi yok** (2026-10-25). Ses örnekleri dalı: `claude/ses-ornekleri`.
- **Telif:** Alafasy tilavetinde Content ID hak talebi var (Alfan Music / I-Media Production). YouTube hak talepli
  **1 dakikadan uzun** Shorts'u dünya genelinde engelliyor (Haşr 22-24, Nur 35 — kullanıcı sildi). `gunluk.py`
  58 sn üstünü yüklemez, `yayinlananlar.json`'a `atlandi` yazar. Kullanıcı telif uyarısı gelen videoyu siler, TikTok'a da koymaz.
- Format: dikey Shorts, 15–45 sn, kelime kelime karaoke vurgusu, sinematik doğa arka planı, kanca yazısı yalnızca ilk 3 sn.
- **Türkçe seslendirme istemedi** (TTS denendi, "soyut kaldı") — yalnızca Arapça tilavet.
- Tam animasyon/AI video yok.
- Zamanlama: GitHub Actions (gizli depo), her gece.
- Pexels yeni API anahtarı vermiyor → Pixabay kullanılıyor.

## Dosyalar

| Dosya | Görev |
|---|---|
| `shorts.py` | `python shorts.py [ayet-id]` → `out/<id>.mp4` + `out/<id>.json` (başlık/açıklama/etiket) |
| `gunluk.py` | Sıradaki (yüklenmemiş) ayeti üretir + yükler, `yayinlananlar.json`'a yazar; `--adet`, `--id`, `--sadece-uret` |
| `.github/workflows/gunluk.yml` | Her saat çalışır; `sira.py` bugün TR 07/13/19 yayınlarından eksik varsa 1 video üretir (GitHub cron'u gecikip atlayabiliyor); Actions sekmesinden elle de (adet/id/gizlilik) çalışır |
| `yayinlananlar.json` | Yüklenenler: `id, video, baslik, gizlilik, tarih` (Actions depoya geri yazar) |
| `yukle.py` | `python yukle.py --giris` izin alır/kanalı gösterir; `python yukle.py out/x.mp4 [--gizlilik private]` yükler |
| `tiktok.py` | TikTok Content Posting API: `--bagla KOD`, `--bilgi`, `out/x.mp4`; token şifreli `tiktok-token.enc` (anahtar = SHA256(`TIKTOK_CLIENT_SECRET`)), her yenilemede güncellenir |
| `.github/workflows/tiktok-bagla.yml` | Elle: tiktok.html'in verdiği kodla hesabı bağlar, isterse gizli deneme videosu yükler |
| `instagram.py` | Instagram Reels (Graph API, Facebook Login yolu → dosya rupload.facebook.com'a yüklenir): `--bagla KISA_TOKEN`, `--bilgi`, `out/x.mp4`; süresiz Sayfa token'ı şifreli `instagram-token.enc` (anahtar = SHA256(`INSTAGRAM_APP_SECRET`)) |
| `.github/workflows/instagram-bagla.yml` | Elle: Graph API Explorer'daki kısa ömürlü token'la hesabı bağlar, isterse deneme Reels'i paylaşır |
| `facebook.py` | Facebook Sayfası "Manevi Bahçem"e Reels (video_reels API); instagram.py'nin Sayfa token'ını kullanır, bağlarken `pages_manage_posts` verildiyse token'da `facebook: true` olur ve `gunluk.py` paylaşır |
| `platform_detay.py` | Facebook/Instagram Reels video bazında beğeni/yorum (izlenme izni yok); "Analiz" workflow'u Summary'ye yazar |
| `analiz.py` | Rapor: süreç (başlangıç, geçen gün, platform başına video sayısı), YouTube/Instagram/Facebook hesap istatistikleri, tema/dilim ortalamaları; TikTok'ta istatistik izni yok (yalnızca taslak sayısı). "Analiz" workflow'u Summary'ye yazar |
| `instagram_gecmis.py` | Instagram/Facebook'a gitmemiş eski videoları paylaşır: önce `ONCELIK`'teki kısa tam sureler, sonra en çok izlenen. Otomatik: `gunluk.yml` → `ek-isler` işi, `gecmis_sira.py` akşam TR 20-23'te günde 2 video. **GitHub ayrı workflow'lardaki yeni cron'ları hiç tetiklemedi** (iki kez/gün ve saatlik denendi) → zamanlanmış her şey gunluk.yml içinde. "Instagram-Facebook Geçmiş" yalnızca elle |
| `rapor/` | Haftalık analiz (`analiz.py --kaydet`): `rapor/analiz.md` (son) + `rapor/<tarih>.md`; `ek-isler` pazar TR 21:00 sonrası yazar (`analiz_sira.py`). Zamanlanmış Claude görevi buradan okur |
| `rapor/icerik-fikirleri.md` | Farklı içerik türleri (seri fikirleri, kaynak, risk); haftalık değerlendirmede güncellenir |
| `web/` | İstatistik sitesi kaynağı (**https://manevibahcem.safabalki.com.tr**, cPanel hesabı `ofosof`, Ofosoft MCP ile yüklenir): `index.html` (veri.json + gecmis.json'u okur), `yukle.php` (PHP 5.6; GitHub Actions OIDC belgesini doğrular, yalnızca bu depo/main yazabilir; paylaşılan şifre yok), `.htaccess`, `logo.webp`; PWA: `manifest.webmanifest`, `sw.js` (veri ağdan, yoksa önbellekten), `ikon-180/192/512.png`. Sunucuya ikili dosya yüklerken base64'ü elle aktarma (bozuluyor) — tek kullanımlık, kendini silen PHP yükleyici + curl kullan |
| `site_veri.py` | Siteye herkese açık özet (takipçi/izlenme, en çok izlenenler, son videolar, temalar) üretip OIDC ile gönderir; `gunluk.yml` → `ek-isler` her çalışmada, "Site Güncelle" elle |
| `marka/` | Facebook kapak (1640x624, `templates/fb-kapak.html`) ve profil resmi |
| `pixabay.py` | `python pixabay.py "sorgu" [adet]` → `cache/pixabay-adaylar.json`'a aday ekler; `indir()` klibi önbelleğe alır |
| `marka.py` | Logo (800x800) ve kapak (2560x1440) → `out/marka/` |
| `ayetler.json` | Seçme ayetler: `id, sure, bas, son, baslik, kanca, tema, arkaplan(klip id)` |
| `arkaplanlar.json` | Onaylı Pixabay klipleri: `id, url, sayfa, etiketler, temalar` |
| `templates/` | HTML şablonları; Edge/Chrome headless ile PNG'ye çevrilir (Arapça harekeler için tarayıcı şart) |
| `site/` | safabalki.github.io'daki ana sayfa + gizlilik politikası (OAuth için gerekli; ayrı public depoda yayında) |

Teknik notlar: ffmpeg `imageio-ffmpeg` paketinden gelir (sisteme kurulu değil). Tarayıcı yolu `TARAYICI` ortam
değişkeniyle verilebilir; yoksa Edge → Chrome → google-chrome aranır. Yazılar YouTube arayüzünün kapladığı alanlardan
(üst ~220px, alt ~480px, sağ ~150px) uzak tutulur.

## Gizli bilgiler (depoda YOK, .gitignore'da)

- `.env` → `PIXABAY_KEY=...` (yalnızca yeni klip adayı aramak için; video üretimi klibi CDN adresinden anahtarsız indirir)
- `client_secret.json` → Google Cloud projesi `manevi-bahcem`, OAuth "Desktop app" istemcisi
- `token.json` → yükleme izni (refresh token). GitHub Actions'ta `YOUTUBE_TOKEN` secret'ı olarak verilir; ya da
  (telefondan OAuth Playground ile alınmışsa) `YOUTUBE_REFRESH_TOKEN` + `YOUTUBE_CLIENT_ID` + `YOUTUBE_CLIENT_SECRET`.

Google OAuth uygulaması "In production" ama doğrulanmamış; izin ekranında logo yok (logo eklemek marka doğrulaması
gerektirir, ekleme). Doğrulanmamış projelerde videolar normalde gizli kilitlenir, ama 2026-10-24'te kullanıcı API ile
yüklenenleri Studio'dan herkese açık yapabildi → Actions artık `public` yüklüyor. Audit başvurusu yine de yapılacak.

## Durum

- [x] Örnek video (İnşirah 5-8), karaoke + Pixabay arka plan
- [x] Kanal logosu/kapak, YouTube API bağlantısı, ilk gizli yükleme (2026-10-23)
- [~] Onay sayfası **MB-R1** yayında: https://claude.ai/artifact/Pa6GN6Bwb2dbrFn9r2C8or — 66 ayet + 63 klip
  (reviewbot kiti; kaynak `review/`: `hazirla.py` → `review.json`, `refs.json` numaraları tutar). Kullanıcı "bitti"
  deyince: ArtifactData `list` (collection `answers`, `out_dir`) + reviewbot `answers.py`; onaylananlar →
  `ayetler.json` (ayetlere tema uyan klip `arkaplan` olarak atanır) ve `arkaplanlar.json`.
  - 2026-10-23: kullanıcı sohbette **66 ayetin ve 63 klibin hepsini** onayladı → `ayetler.json`, `arkaplanlar.json`.
    Klipler temaya göre, en az kullanılan önce olacak şekilde dağıtıldı (yayınlanmış ayetin klibi değişmez). MB-R1 tamam.
- [x] GitHub Actions çalışıyor (secret'lar: `YOUTUBE_REFRESH_TOKEN/CLIENT_ID/CLIENT_SECRET`, Web istemcisi + OAuth
  Playground). İlk otomatik yükleme 2026-10-23 (İnşirah 5-8). API kotası 10.000/gün, yükleme 1.600 → en çok 6 video/gün. Claude bulut oturumunun ağı api.quran.com'u engelliyor — videolar burada değil Actions'ta üretilir.
- [x] YouTube API uyumluluk incelemesi **tamamlandı** (2026-11-23 civarı e-posta: "completed your review and don't
  require any further actions"). Kullanıcı ekran kaydını "YouTube Demo" workflow'uyla aldı. YouTube ileride yeniden
  inceleyebilir; aynı workflow kullanılır. Kurallar: yalnızca kendi kanalı, başkasının verisi yok, gizlilik politikası
  (safabalki.github.io/gizlilik.html) yayında kalmalı.
- [~] TikTok (@manevibahcem): geliştirici uygulaması açıldı, secret'lar `TIKTOK_CLIENT_KEY/SECRET` girildi. Site:
  `kosullar.html`, `tiktok.html` (Client Key girilir → TikTok izni → kod). `gunluk.py` YouTube'dan sonra TikTok'a da
  yükler (token varsa; hata YouTube'u durdurmaz). Sandbox bağlandı 2026-10-24; denetimsiz uygulama herkese açık
  hesaba Direct Post yapamıyor (`unaudited_client_can_only_post_to_private_accounts`) → video **taslak** olarak TikTok
  gelen kutusuna gider, kullanıcı uygulamadan paylaşır (açıklamayı kendisi yazar). Production başvurusu yalnızca `user.info.basic` + `video.upload`
  (taslak) ile; Direct Post (`video.publish`) sonra ayrı audit. Onaylanınca secret'lar production key/secret'a çevrilip
  tiktok.html'den yeniden bağlanılır. Claude oturumundan open.tiktokapis.com engelli; test Actions'ta.
- [~] TikTok production onaylandı ve canlı anahtarla bağlandı (2026-11-08; deneme taslağı gitti). Yalnızca
  `user.info.basic` + `video.upload` → hâlâ açıklamasız taslak.
  Canlı key/secret girilince eski `tiktok-token.enc` çözülemez (anahtar secret'tan türetiliyor) → tiktok.html'den
  canlı Client Key ile yeniden bağlanmalı. Açıklamalı otomatik paylaşım `video.publish` + Direct Post audit ister;
  TikTok kişisel/iç kullanım uygulamalarını genelde onaylamıyor. Kod hazır: token'da `video.publish` varsa Direct Post dener.
- [x] Instagram **@manevibahcem.tr** bağlandı 2026-11-08 (Facebook Sayfası "Manevi Bahçem"; Meta uygulaması
  "Manevi Bahçem", App ID 1387169926593385, "Instagram'da içerik yönetimi" → API setup with Facebook login; secret'lar
  `INSTAGRAM_APP_ID/SECRET`). `gunluk.py` yalnızca `public` yüklemelerde paylaşır; hata YouTube'u durdurmaz.
  **Dikkat:** kullanıcı başka işletmelerin Sayfalarını da yönetiyor (RMZ Mobilya, RMZ Door…). İlk bağlantıda kod ilk
  Sayfayı seçti, deneme Reels'i @rmz.mobilya'ya gitti (kullanıcı sildi; API silmeye izin vermedi). Artık `--kullanici`
  birebir eşleşmeli. Yeniden bağlama: Graph API Explorer (`instagram_basic, instagram_content_publish,
  pages_show_list, pages_read_engagement, business_management`) → "Instagram Bağla" (deneme kapalı).
- 2026-11-08 analiz (44 video, 14.7K izlenme, 1.657 beğeni, 15 yorum): en iyi İhlas (1.6K), Nas, Bakara 152/186,
  Duha, Mü'min 60 → bilinen sureler ve dua ayetleri. Zayıf: tevekkül, şükür, aile. Akşam dilimi en iyi. Yorum çok az.
  Kullanıcı sonraki seri olarak **Namaz Sureleri**'ni seçti ve 10 sureyi onayladı (2026-11-08): Fil, Kureyş, Mâûn,
  Kâfirûn, Tekâsür, Hümeze, Tebbet, İnşirah (tamamı), Kâria, Âdiyât. Kuyruk sırası: namaz sureleri önde (bekleyen
  Kevser/Kadr/Nasr dahil), her 2 surede bir diğer ayet; zayıf temalar sonda. `gunluk.py` ayetler.json sırasıyla seçer.
  Analiz her pazar Actions'ta çalışır (+ YouTube abone, Instagram takipçi).
  **Başlangıç (2026-11-08 22:54 TR):** YouTube 114 abone, kanal 14.460 izlenme, 45 video; Instagram @manevibahcem.tr
  2 takipçi, 1 gönderi. Haftalık değerlendirme: Claude zamanlanmış görevi her pazartesi 11:13 TR (analizi okur,
  yayınlanmamış kuyruğun sırasını düzenler, CLAUDE.md'ye not düşer, onay gerektirenleri önerir). Görev, depo erişimi
  olan ilk sohbete bağlı (session_01SexfwdCP1zGFvnXN9vs9ka); kendi başına açılan oturumlarda depo/GitHub yoktu.
- [x] Facebook Reels bağlandı 2026-11-08 (`pages_manage_posts`; log "Facebook Reels: açık"). Instagram'ın "Profiller
  arası paylaşım" ayarı yalnızca kişisel profili (Safa Balkı) hedefliyor → kullanılmaz. Eski videolar her akşam
  Instagram'la birlikte Facebook'a da gider. Sayfa görselleri `marka/`.
- **2026-11-09 analiz (ilk günden sonra):** YouTube 114 → **130 abone** (+16), kanal 14.460 → 15.558 izlenme
  (+1.098), 47 video, medyan 269. Instagram 2 → 4 takipçi, 3 Reels 63 beğeni. Namaz sureleri tuttu: **Kevser 716
  izlenme / 12 saat** (akşam), Zilzal 609 / 1 gün; Kâfirûn (sabah) 137 / 14 saat. Dilim: akşam ort. 409, sabah 281,
  öğle 247. Yorum hâlâ yok (15). Karar: kuyruk sırası korunuyor (namaz sureleri önde). Düzeltilenler: geçmiş paylaşımı
  hiç çalışmamıştı (cron tetiklenmedi) → saatlik; Facebook durum sorgusu ilk dakikalarda "does not exist" verebiliyor →
  hata sayılmıyor (Kevser kaydı yayında olarak düzeltildi). Öneri (onay bekliyor): öğle yayınını 13:00'ten akşama
  yakın bir saate (ör. 16:00 ya da 21:00) almak.
- **2026-11-15:** Kullanıcı "Bilinen sure başları/sonları" serisinden **16 pasajı onayladı** (Yâsîn 1-5, 82-83, Rahmân 1-4,
  Bakara 285, Fetih 1-3, Sâffât 180-182, Gâşiye 17-20, Nebe 1-5, Haşr 21, Haşr 22, Ahzab 70-71, İsra 80-81, Şems 1-10,
  Hadîd 1-3, Hucurât 10, Kehf 1-2; Alafasy süreleri api.quran.com segmentlerinden ölçüldü, hepsi < 45 sn). Başlıklar
  Elmalılı meal ifadelerinden. Kuyruk: 2 yeni pasaj, 1 eski. Sonraki: Günün Hadisi (HadeethEnc, yalnızca "Sahih",
  derece + kaynak videoda; ses = telifsiz doğa sesi, müzik yok — kullanıcı onayı; örnek video bekleniyor).
- **2026-11-16 haftalık analiz:** YouTube 130 → **158 abone** (+28), kanal 15.558 → **21.332** izlenme (+5.8 bin),
  59 video, 2.393 beğeni, 20 yorum. Instagram 4 → **9 takipçi**, 14 gönderi (Yâsîn 1-5 128 beğeni). Bilinen sureler
  açık ara önde: Kevser 1.034, Kadir 1.029, Nasr 706, **Yâsîn 1-5 467 / 14 saat**. Zayıf: tevekkül, aile; **Fil 10
  izlenme** (anormal, kullanıcıdan Studio kontrolü istendi). Akşam dilimi yine en iyi (ort. 418). Karar: kuyruk sırası
  korunuyor (bilinen pasajlar önde, tevekkül/aile sonda). Sorunlar: GitHub saatlik cron günde 4-5 çalışıyor (16 Kasım
  sabah videosu çıkmadı, elle tetiklendi); pazar raporu 21:00 eşiğini kaçırdı → pencere pazar 18:00 + pazartesi;
  Instagram'da Kadir/İnşirah/Nasr işlenemiyor (zaman aşımı) → 2 denemeden sonra atlanıyor, sebep loglanıyor.
  Yâsîn 2-3 mealindeki parantezsiz "Ey Muhammed!" (kaynak baskıda öyle) için izleyici yorumu geldi; kullanıcıya
  cevap ve "açıklamaya meal notu" önerisi sunuldu (onay bekliyor).
- **2026-11-23 haftalık analiz** (rapor/2026-11-22.md): YouTube 158 → **196 abone** (+38), kanal 21.332 → **27.928**
  izlenme (+6.6 bin), 74 video, 3.268 beğeni, 27 yorum. Instagram 9 → **27 takipçi**, 29 gönderi, 1.476 beğeni.
  Bilinen pasajlar serisi tuttu: Tebbet 1.014 (3 gün), Rahmân 1-4 996, Fetih 1-3 954, Bakara 285 939, Sâffât 888,
  Nebe 878. Dilim: **öğle artık en iyi** (ort. 490; akşam 437, sabah 327) → öğle saatini değiştirme önerisi geri
  alındı. Zayıf: tevekkül, aile; Fil (11) ve **Hud 114 (16)** anormal düşük. Günde hâlâ çoğunlukla 2 video (GitHub
  cron). Akşam geçmiş paylaşımı artık çalışıyor (Bakara 152, Nas, Zilzal, Bakara 285 gitti). Instagram'da bazı
  videolar 20 dk sonra hâlâ "Media is still being processed" (Yâsîn 82-83, Hümeze). Karar: kuyruk sırası korunuyor.
  Kuyrukta 16 ayet (~8 gün) → yeni seri onayı yakında gerekli.
- **2026-11-23 kullanıcı kararları:** Analize Facebook, TikTok ve süreç bilgisi eklendi. Mealde parantezsiz hitap
  ("Ey Muhammed") geçen videoların açıklamasına otomatik not düşülür (`shorts.py` → `MEAL_NOTU`). YouTube API
  uyumluluk e-postası kullanıcı tarafından gönderildi (cevap bekleniyor; demo: "YouTube Demo" workflow'u).
  Bilinen pasajlardan 15-20 yeni aday istendi; farklı içerik fikirleri raporu `rapor/icerik-fikirleri.md`.
- **2026-11-23:** Kullanıcı bilinen pasajlardan **20 yeni adayı onayladı** (Alak 1-5, A'lâ 1-5, Haşr 23, Haşr 24,
  Neml 62, Rûm 21, Ra'd 11, İsra 82, Mü'minûn 1-3, Şuarâ 78-82, Kasas 77, Ankebût 45, Mü'min 44, Necm 39-41, Yûnus 62,
  İbrahim 24-25, Âl-i İmrân 26, Âl-i İmrân 200, Tevbe 128, Kehf 10; süreler 16-43 sn, mealde parantezsiz hitap yok).
  Kuyruk: 2 yeni, 1 eski dönüşümlü; zayıf temalılar (Rûm 21 aile, Mü'min 44 tevekkül) en sonda. Kuyrukta 36 ayet.
- **2026-11-23:** Kullanıcı istatistik sitesi istedi (tüm platformların takipçi/izlenme sayıları tek yerde). Geçici adres
  **manevibahcem.safabalki.com.tr** (alt alan açıldı, AutoSSL başlatıldı). İleride **manevibahcem.com** alınıp dini
  alışkanlık takibi yapılan bir web/mobil uygulamaya ("manevi bahçe büyütme") dönüşecek. GitHub secret eklemeye
  izin verilmediği için kimlik doğrulama OIDC ile yapıldı.
- **2026-11-30 haftalık analiz** (rapor/2026-11-29.md): YouTube 196 → **260 abone** (+64), kanal 27.928 → **41.951**
  izlenme (+14 bin, önceki haftanın 2 katı), 92 video, 4.624 beğeni, 36 yorum. Instagram 27 → **53 takipçi**, 51 gönderi,
  3.406 beğeni; Facebook **657 takipçi** (son 50 Reels 6.923 beğeni). Yeni 20 pasaj güçlü başladı: Alak 1-5 1.088
  (6 gün), A'lâ 1-5 984, Haşr 22/23/24, Neml 62 806, Şems 1-10 959 (3 gün), Hadîd 1-3 913 (2 gün). Tema: iman/zikir
  en iyi; tevekkül, aile en zayıf. Dilim: öğle yine en iyi (ort. 576, günlük 145). Anormal düşük: **İsra 82 (12 / 3 gün)**,
  Fil 11, Hud 114 16, Felak 46, Tevbe 129 45 → kullanıcıdan Studio'da kısıtlama kontrolü istendi. Instagram'da Ra'd 11
  ve Kasas 77 işlenemedi (zaman aşımı), diğer platformlarda hata yok; geçmiş paylaşımı çalışıyor (IG 29 → 50 Reels).
  Karar: kuyruk bilinen pasajlar önde olacak şekilde düzenlendi (Kehf 1-2, Tevbe 128, İbrahim 24-25…; Rûm 21, Mü'min
  44 sonda). Kuyrukta 17 ayet (~6-7 gün) → yeni seri adayları önerildi (onay bekliyor). Aynı gün PWA, mobil kart
  düzeni ve kitle bölümü main'e alındı; kitle verisi için kullanıcının YouTube Analytics API'yi açıp
  `yt-analytics.readonly` dahil yeni refresh token girmesi bekleniyor (`kitle.py`).
- **2026-12-05:** Kullanıcı bilinen sure başları/sonlarından **18 yeni pasajı onayladı** (Bakara 1-4, Tekvîr 1-14, Kalem 1-4,
  Cuma 9-10, Kehf 110, Beyyine 7-8, Furkan 1-2, İnşikâk 1-6, Mü'minûn 116-118, Cuma 1-2, İnfitâr 1-5, Kıyâmet 1-4,
  Müzzemmil 1-5, Müddessir 1-7, Leyl 1-7, Târık 1-4, İnsan 1-3, Lokman 34; Alafasy 21-44 sn). Elenenler: Zilzal 1-6
  (tr.yazir'de 4. ve 5. ayet meali aynı metin), Vâkıa 1-6 (meal cümlesi yarım), Bakara 1-5 / Kehf 109-110 / Duhâ tamamı
  (uzun). Onay geldiğinde kuyrukta 4 ayet kalmıştı → 18 yeni önde, eski 4 (Hicr 97-99, Teğâbün 11, Rûm 21, Mü'min 44)
  sonda. `MEAL_NOTU` artık parantezsiz "Resulüm" hitabını da yakalıyor (Mü'minûn 118). Bu seri bitince
  Esmâü'l-Hüsnâ / Peygamberlerin duaları serisine geçilecek (kullanıcı kararı).
- **2026-12-05 platform analizi** (`platform_detay.py`, "Analiz" workflow'u Summary + `detay` artifact): Facebook'ta
  **Asr ~200 bin izlenme / 4.048 beğeni** (29 Kasım'da geçmiş paylaşımıyla gitti), ardından Nasr 963, Hümeze 832, Nas 710
  → Facebook'ta açık ara **kısa, tam sureler** tutuyor. Instagram'da Hadîd 1-3 333, Nasr 315, Hucurât 10 274. 8-13 Kasım'da
  (Sayfa'nın takipçisi yokken) giden tam sureler neredeyse hiç görülmedi: İhlas 5-22, Kevser 3, Fil 7, Kureyş 8, İnşirah 9,
  Kadir 16, Âyetel Kürsî 26. Fatiha ve Felak hiç gitmemişti. Karar: geçmiş paylaşımında tam sureler önce (`ONCELIK`
  listesi, `instagram_gecmis.py`) → sırada Fatiha, Felak. Facebook/Instagram izlenme sayısı API'den alınamıyor
  (read_insights / instagram_manage_insights izni yok) → beğeni kullanılıyor. Tîn tamamı 58,8 sn (sınır üstü); Duhâ
  tamamı 54 sn (sınır altı, onay bekliyor). Erken giden zayıf tam surelerin yeniden paylaşımı önerildi → **kullanıcı istemedi** (aynı video sayfada iki kez görünmesin; aynı videoyu bir platformda tekrar paylaşma).
- **2026-12-05:** Kullanıcı **Duhâ tamamını** (93:1-11, 54,3 sn, 58 sn sınırının altında) onayladı → kuyruğun en önüne
  eklendi. "Farklı görünüm" denemesi: `templates/ayet2.html` (çerçeveli mushaf havası, `stil: "cerceve"`), örnek
  İhlas videosu kullanıcı onayı bekliyor; beğenilirse erken zayıf kalan tam sureler yeni görünümle FB/IG'ye gidecek.
- **2026-12-07 haftalık analiz** (rapor/2026-12-06.md): YouTube 260 → **295 abone** (+35), kanal 41.951 → **53.917**
  izlenme (+12 bin), 109 video, 5.608 beğeni, 45 yorum, medyan 433. Instagram 53 → **87 takipçi**, 69 Reels; Facebook
  657 → **1.939 takipçi** (+1.282, Asr etkisi sürüyor; son 50 Reels 13.138 beğeni). Güçlü yeniler: Al-i İmrân 200 1.060
  (3 gün), Tîn 4-6 995 (2 gün), Kehf 10 926, Fussilet 34 820, Bakara 1-4 817 ve Tekvîr 1-14 809 (yarım günde), Duhâ
  tamamı 801 (1 gün). Tema: zikir/iman/tefekkür en iyi; tevekkül (119), aile (194), tövbe, koruma en zayıf. Dilim: öğle
  yine en iyi (ort. 612, günlük 147), akşam 497, sabah 379. Anormal düşük: **Fecr 27-30 12 izlenme / 1,4 gün** (aynı
  video Instagram'da 210 beğeni) → Studio kontrolü istendi; Kalem 1-4 henüz yarım günlük. Instagram'da son 4 video
  (Duhâ, Bakara 1-4, Tekvîr, Kalem) 20 dakikada işlenmedi → geçmiş paylaşımı yeniden dener (2 deneme). Facebook ve
  TikTok'ta hata yok. Geçmiş paylaşımı çalışıyor (Fatiha, Felak, Asr, Bakara 153, Âl-i İmrân 139… gitti). Karar: kuyruk
  sırası korunuyor (bilinen sure başları önde, Rûm 21 / Mü'min 44 sonda); kuyrukta 19 ayet (~7 gün) → Esmâü'l-Hüsnâ /
  Peygamberlerin duaları adayları gelecek hafta onaya sunulmalı (not: Enbiya 87, 83-84, A'raf 23 gibi dua ayetleri
  YouTube'da zayıf kaldı, 250-300).
- **2026-12-14 haftalık analiz** (rapor/2026-12-14.md): YouTube 295 → **327 abone** (+32), kanal 53.917 → **66.697**
  izlenme (+12,8 bin), 122 video, medyan 510 (önceki 433). Instagram 87 → **114 takipçi** (100'ü geçti), 83 Reels;
  Facebook 1.939 → **2.331 takipçi** (Felak geçmiş paylaşımıyla 1.702 beğeni, Duhâ 686). Bilinen sure başları serisi
  çok iyi: Müzzemmil 1-5 1.046 (2 gün), İnşikâk 1-6 1.018, Kalem 1-4 995 (geçen hafta yarım günde 10'du, düzeldi),
  Furkan 1-2 910, Leyl 1-7 905 (1 gün), Kıyâmet 1-4 857, Beyyine 7-8 847, Târık 1-4 810 (17 saat), Müddessir 1-7 772;
  zayıf: İnfitâr 1-5 349, Kehf 110 580, Cuma 9-10 570. Tema: iman/zikir önde, tefekkür/ibadet yükseldi; tevekkül, aile,
  tövbe, koruma en zayıf. Dilim: öğle ort. 647, akşam 549, sabah 426. Anormal: **Fecr 27-30 hâlâ 22 izlenme / 8,6 gün**
  → muhtemel kısıtlama, Studio kontrolü yeniden istendi. Instagram: Kehf 110 da işlenemedi (2 deneme); Duhâ, Bakara 1-4,
  Tekvîr, Kalem'in hatası yeniden denenmemiş görünüyor (kayıtta `deneme` yok). Facebook/TikTok hata yok. Geçmiş
  paylaşımı çalışıyor ama seyrek (Furkan 1-2, Bakara 155-157, Nahl 97). Kuyruk sırası korunuyor; **kuyrukta 6 ayet**
  (~2-3 gün) → Esmâü'l-Hüsnâ + bilinen sure başlarından 17 aday önerildi (süreler ölçüldü, onay bekliyor): A'râf 180
  (21 sn), Tâhâ 8 (10), Bakara 163 (12), Âl-i İmrân 18 (23), Şûrâ 11 (25), Mü'min 1-3 (27), Hadîd 4 (34), Bürûc 12-16
  (29), En'âm 103 (10), Zümer 62-63 (29), Furkan 58 (13), Teğâbün 1 (15), Ra'd 9 (8), Bakara 284 (31), Beled 1-4 (20),
  Fecr 1-5 (13), Mutaffifîn 1-6 (42). Elenen: İsra 110-111 (47 sn), Hac 62 (meal parantezle başlıyor).
- **2026-12-14:** Kullanıcı 17 adayın hepsini onayladı → kuyruğa eklendi (Esmâ ayetleri arasına Beled 1-4, Fecr 1-5,
  Mutaffifîn 1-6 serpiştirildi; klipler temaya göre en az kullanılandan). Eski 4 (Hicr 97-99, Teğâbün 11, Rûm 21,
  Mü'min 44) yine sonda. Kuyrukta 21 ayet (~8 gün).
- **2026-12-21 haftalık analiz** (rapor/2026-12-20.md): YouTube 327 → **380 abone** (+53, en iyi hafta), kanal 66.697 →
  **79.659** izlenme (+13 bin), 139 video, medyan 572 (önceki 510). Instagram 114 → **186 takipçi** (+72); Facebook
  2.331 → **2.471**. Esmâ serisi YouTube'da çok iyi başladı: A'râf 180 1.027, Mü'min 1-3 1.023 (3 gün), Bürûc 12-16 1.023
  (2 gün), Fecr 1-5 1.009, Mutaffifîn 948, Bakara 163 946, Hadîd 4 915 (1,4 gün), Zümer 62-63 865 ve En'âm 103 837 (1 gün).
  Instagram'da dua ayetleri tuttu: **Hz. Eyyub'un duası 1.137 beğeni** (geçmiş paylaşımı), İnsan 1-3 599, Bürûc 581.
  Tema: iman/zikir/tefekkür/umut önde; tevekkül, aile, koruma en zayıf. Dilim: öğle ort. 680, akşam 548, sabah 479.
  **Anormal düşük:** Şûrâ 11 (4 izlenme / 3,9 gün), Âl-i İmrân 18 (14 / 2 gün), Tâhâ 8 (197 / 4 gün), Fecr 27-30 hâlâ 27
  → Studio'da kısıtlama kontrolü istendi. Instagram'da yalnızca Hadîd 4 işlenemedi; Facebook/TikTok hatasız. Geçmiş
  paylaşımı günde ~2 video düzenli (Ra'd 28, Enbiya 87, 83-84, Furkan 63, Hucurât 13, Bakara 201, İbrahim 40-41, Mülk
  1-2, A'râf 23). Kuyruk sırası korunuyor; **kuyrukta 5 ayet** → 18 yeni aday önerildi (Esmâ/tefekkür + sure başları,
  süreler ölçüldü, onay bekliyor). Elenen: Tahrîm 8 (74 sn), Rûm 1-5 (56 sn), Tûr 1-8 (mealde tekrar eden satır), Kâf
  1-2 (meal yarım), Mülk 14 / Zâriyât 58 (çok kısa), İbrahim 34 (Nahl 18 ile aynı anlam).
- **2026-12-26:** Kuyruk 22 Aralık'ta bitmişti (4 gün yayın yok; sesli asistan yanlışlıkla "eklendi" demişti). Kullanıcı
  21 Aralık'taki **18 adayı onayladı** → kuyrukta (sure başları ile Esmâ/tefekkür dönüşümlü). Açık soru: kullanıcı
  izleyici isteğiyle besmele sordu; seçenekler (yazılı besmele / sure başlarında sesli besmele / ikisi) sunuldu, karar bekleniyor.
- **2026-12-26/27:** Besmele: kullanıcı **yazılı besmele**yi (ses yok, kancayla ilk 3 sn) seçti; 2026-12-27'de yayına
  alındı (`shorts.py` + `templates/kanca.html`; Tevbe 1 ve Fatiha 1 hariç; Bakara 115 ve öncesi besmelesiz). Kullanıcı insanları sünnet namazlara teşvik eden hadis videosu istedi → `hadis_hikaye.py`
  (sahneli, kelime kelime açılan yeni görünüm; `templates/hadis-hikaye.html`, `hadis_kareler.js` playwright ister), örnek
  `ogle-sunneti` (HadeethEnc 11249 + 11251, ikisi de sahih). Yayına bağlı değil, onay bekliyor. Bu seride
  ücretsiz **erkek seslendirme** isteniyor (yapay zekâ gibi durmasın): kullanıcı **2-samimi** sesini seçti (2026-12-27; VoxCPM2,
  Apache-2.0, kaynak `sesler/hadis/ses-kaynak.mp3`). Akış: `hadis_seslendir.py` (ses) → `hadis_ses.py` (kelime zamanı) →
  `hadis_hikaye.py` (video). Sesli örnek (48,5 sn) gönderildi; kullanıcı daha doğal
  ses istedi → A/B/C (Trendyol-TTS, VoxCPM2 üstüne Türkçe LoRA; MIT etiketli ama 'araştırma amaçlı') ve D (Chatterbox, MIT) örnekleri
  gönderildi, kendi sesi de önerildi; seçim bekleniyor. Yalnızca hadis serisinde; tilavete dokunulmaz.
  Klip **34260**'ın alt köşesinde
  uzakta iki kişi var → yeni ayetlere verme (4 yayınlanmış ayette kullanılmıştı).
- **2026-12-28 haftalık analiz** (rapor/2026-12-27.md): YouTube 380 → **420 abone** (+40), kanal 79.659 → **87.918** izlenme
  (+8,3 bin; 22-26 Aralık'ta kuyruk boş kaldığı için önceki haftalardan az), 148 video, medyan 634 (önceki 572). Instagram
  186 → **196 takipçi**, Hz. Eyyub'un duası 1.276 beğeni; Facebook 2.471 → **2.647**. Güçlü yeniler: Furkan 58 1.047, Mü'min 44
  1.038, Hicr 97-99 966, Teğâbün 11 ve Rûm 21 937, Bakara 284 908; yani zayıf sanılıp sona bırakılan **tevekkül ve aile artık iyi**
  (eski düşüklük kanalın küçük olduğu günlerden). Necm 1-4 (ilk besmeleli) 556 / yarım gün. En zayıf temalar: koruma, aile (eskiler),
  tövbe. Dilim: öğle ort. 720, akşam 554, sabah 482. **Anormal düşük:** Şûrâ 11 (7), Âl-i İmrân 18 (21), Fecr 27-30 (34);
  yeni: Bakara 115 (5 / 17 saat, gece 02:04'te çıktı) ve Hûd 6 (3 / yarım gün) → Studio kontrolü istendi. Facebook/TikTok'ta
  yeni hata yok; Instagram'da bu hafta yeni hata yok (toplam 16 takılan, hepsi 'still being processed'; dosya veri hızı ölçüldü,
  takılan/geçen farkı **yok**, sebep bilinmiyor). Geçmiş paylaşımı çalışıyor (9 video, günde 1-2). 22-26 Aralık'taki başarısız
  Actions çalışmaları yalnızca boş kuyruktandı. Kuyruk: Rahmân 13 ve Yâsîn 38-40 (bilinen sureler) öne alındı, uzun ikisi
  (Ankebût 1-3, Lokman 1-5) sonda. **Kuyrukta 15 ayet (~5-6 gün)** → gelecek pazartesiden önce bitebilir, yeni seri onayı erken istendi.
- **2027-01-02:** Kuyruk 1 Ocak akşamı bitmişti. Kullanıcı **30 yeni adayın hepsini onayladı** (sure başları, peygamber duaları,
  Esmâ/tefekkür; ~10 gün, hepsi 58 sn altında) → kuyrukta. İsrâ 1, Miraç Kandili'ne (4 Ocak Pazartesi) denk gelsin diye 7. sırada.
  Elenen: Yûsuf 101 (tr.yazir'de meale tefsir metni karışmış), Duhân 1-6 (mealde tekrar eden satır), Sebe 1-2 (mealde yazım
  hatası), Hicr 49-50 (meal yarım), Enfâl 2-4 (59 sn).
- [ ] Sonra: Günün Hadisi serisi
