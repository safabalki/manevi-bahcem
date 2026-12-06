<?php
// Namaz vakitleri (Diyanet yöntemi, aladhan.com method=13), sunucuda önbellekli. GET ?enlem=&boylam=&tarih=&tz=
declare(strict_types=1);
require_once __DIR__ . '/_ortak.php';

function mb_vakitler(float $enlem, float $boylam, string $tarih, string $tz): ?array
{
    $anahtar = sprintf('%.2f,%.2f|%s|%s', $enlem, $boylam, $tarih, $tz);
    $db = mb_db();
    $s = $db->prepare('SELECT veri FROM vakit_onbellek WHERE anahtar = ?');
    $s->execute([$anahtar]);
    $v = $s->fetchColumn();
    if ($v) return json_decode($v, true);
    [$y, $m, $d] = explode('-', $tarih);
    [$kod, $cevap] = mb_http(sprintf(
        'https://api.aladhan.com/v1/timings/%s-%s-%s?latitude=%.4f&longitude=%.4f&method=13&timezonestring=%s',
        $d, $m, $y, $enlem, $boylam, rawurlencode($tz)
    ));
    $j = json_decode($cevap, true);
    $t = $j['data']['timings'] ?? null;
    if ($kod !== 200 || !$t) return null;
    $sonuc = [];
    foreach (mb_gorevler()['vakitler'] as $vk) $sonuc[$vk['id']] = substr((string) $t[$vk['api']], 0, 5);
    $sonuc['gunes'] = substr((string) $t['Sunrise'], 0, 5);
    $db->prepare('INSERT IGNORE INTO vakit_onbellek (anahtar, veri, zaman) VALUES (?, ?, ?)')
       ->execute([$anahtar, json_encode($sonuc), mb_simdi()]);
    if (random_int(1, 100) === 1) {
        $db->prepare('DELETE FROM vakit_onbellek WHERE zaman < ?')->execute([gmdate('Y-m-d H:i:s', time() - 3 * 86400)]);
    }
    return $sonuc;
}

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'vakit.php') {
    $enlem = (float) ($_GET['enlem'] ?? 0);
    $boylam = (float) ($_GET['boylam'] ?? 0);
    $tarih = (string) ($_GET['tarih'] ?? '');
    $tz = (string) ($_GET['tz'] ?? 'Europe/Istanbul');
    if (!in_array($tz, timezone_identifiers_list(), true)) $tz = 'Europe/Istanbul';
    if (!mb_tarih_gecerli($tarih) || abs($enlem) > 90 || abs($boylam) > 180 || ($enlem == 0 && $boylam == 0)) mb_hata('Konum ya da tarih geçersiz');
    $v = mb_vakitler($enlem, $boylam, $tarih, $tz);
    if (!$v) mb_hata('Vakitler alınamadı', 502);
    header('Cache-Control: public, max-age=3600');
    mb_json(['vakitler' => $v, 'yontem' => 'Diyanet İşleri Başkanlığı hesap yöntemi (aladhan.com, method 13)']);
}
