# Manevi Bahçem uygulaması (manevibahcem.com)

Web + PWA. Kullanıcının manevi bahçesi ibadetleriyle büyür: önce 5 vakit farz namaz (ağaçlar), sonra sünnetler
(çiçekler), vitir/gece/kuşluk (ay, yıldız, güneş), zikir (kuşlar, kelebekler, çeşme), Kur'an (dere), oruç (meyveler).
Bahçe sevap ölçmez; yalnızca devamlılığı gösterir.

## İçerik kuralı
- Dini metinler elle ya da yapay zekâyla yazılmaz. Hadisler `araclar/hadis_cek.py` ile HadeethEnc'den (Türkçe,
  yalnızca Sahih/Hasen) birebir çekilir → `site/icerik/hadisler.json`. Yeni görev ya da bildirim eklerken
  `site/icerik/gorevler.json`'a hadis id'sini yazıp betiği çalıştır.
- Namaz vakitleri: aladhan.com, method 13 (Diyanet), sunucuda önbellekli (`api/vakit.php`).

## Yapı
| Yol | Görev |
|---|---|
| `site/index.html`, `app.js`, `bahce.js`, `style.css` | Arayüz (çerçevesiz JS). Misafir modunda veriler localStorage'da, girişte hesaba aktarılır |
| `site/sw.js`, `manifest.webmanifest`, `ikon/` | PWA; push gelince mesajı `api/push.php?islem=mesaj`'dan çeker (yük şifrelemesi gerekmez) |
| `site/api/hesap.php` | ben / kayit / giris / cikis / ayar (oturum: `mb_oturum` çerezi, `oturumlar` tablosu) |
| `site/api/google.php` | Google ile giriş (OAuth kod akışı). Yönlendirme adresi: `https://manevibahcem.com/api/google.php` |
| `site/api/gunluk.php` | Günlük kayıtlar (görev tanımına göre temizlenir) |
| `site/api/push.php`, `_push.php`, `cron.php` | Web Push (VAPID). cron 5 dk'da bir: vakit girince, Perşembe akşamı, Pazar/Çarşamba oruç, Kur'an saati |
| `site/api/kurulum.sql` | Veritabanı şeması |

## Sunucu
- cPanel `kursitenicom`, kök `~/manevibahcem.com`, PHP 8.3, veritabanı `kursitenicom_mb`.
- Gizli ayarlar `~/manevibahcem-ayar.php` (depoda yok): `db_*`, `google_id/google_gizli`, `vapid_acik/vapid_ozel`, `cron_anahtar`.
- Cron: `/opt/cpanel/ea-php83/root/usr/bin/php -q ~/manevibahcem.com/api/cron.php` (son çalışma `~/manevibahcem-cron.log`).
- SSL: hesapta AutoSSL yok; Let's Encrypt elle alındı (bitiş 2027-03-05).
- Yükleme: tek kullanımlık PHP yükleyici + `curl -F z=@site.zip` (site klasörünün zip'i).
