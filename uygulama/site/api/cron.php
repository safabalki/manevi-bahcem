<?php
// Her 5 dakikada bir (cPanel cron): /opt/alt/php83/usr/bin/php -q ~/manevibahcem.com/api/cron.php
// ya da web üzerinden: https://manevibahcem.com/api/cron.php?anahtar=...
declare(strict_types=1);
require_once __DIR__ . '/_ortak.php';
require_once __DIR__ . '/_push.php';
require_once __DIR__ . '/vakit.php';

$cli = PHP_SAPI === 'cli';
if (!$cli && (!hash_equals((string) (mb_ayar()['cron_anahtar'] ?? ''), (string) ($_GET['anahtar'] ?? '')) || empty(mb_ayar()['cron_anahtar']))) {
    mb_hata('Yetkisiz', 403);
}
set_time_limit(240);

const MB_PENCERE = 20 * 60; // vakit girdikten sonra en geç 20 dk içinde gönder

$db = mb_db();
$hadis = mb_hadisler();
$bildirimler = mb_gorevler()['bildirimler'];
$vakitAd = array_column(mb_gorevler()['vakitler'], 'ad', 'id');

function mb_mesaj(array $hadis, array $bildirimler, string $tur, string $baslik, int $sira): array
{
    $ids = $bildirimler[$tur]['hadisler'];
    $h = $hadis[(string) $ids[$sira % count($ids)]];
    $govde = $h['baslik'];
    if (mb_strlen($govde) > 150) $govde = mb_substr($govde, 0, 147) . '…';
    return ['baslik' => $baslik, 'govde' => $govde . ' (' . $h['kaynak'] . ')', 'url' => '/?h=' . $h['id']];
}

$gonderilen = 0;
$silinen = 0;
$abone = $db->query('SELECT id, endpoint, enlem, boylam, tz, tercih FROM push_abone')->fetchAll();
$kayit = $db->prepare('INSERT IGNORE INTO push_gonderim (abone_id, anahtar, zaman) VALUES (?, ?, ?)');
$mesajYaz = $db->prepare('UPDATE push_abone SET son_mesaj = ? WHERE id = ?');

foreach ($abone as $a) {
    $t = json_decode($a['tercih'], true) ?: [];
    $tz = new DateTimeZone($a['tz'] ?: 'Europe/Istanbul');
    $simdi = new DateTimeImmutable('now', $tz);
    $bugun = $simdi->format('Y-m-d');
    $gun = (int) $simdi->format('N'); // 1=Pazartesi
    $adaylar = []; // [anahtar, zaman(DateTime), mesaj]

    $v = null;
    if ($a['enlem'] !== null) $v = mb_vakitler((float) $a['enlem'], (float) $a['boylam'], $bugun, $tz->getName());
    if ($v) {
        foreach ((array) ($t['vakitler'] ?? []) as $vid) {
            if (empty($v[$vid])) continue;
            $adaylar[] = ["$bugun|$vid", new DateTimeImmutable("$bugun {$v[$vid]}", $tz),
                mb_mesaj($hadis, $bildirimler, $vid, $vakitAd[$vid] . ' vakti girdi', (int) $simdi->format('z'))];
        }
        if (!empty($t['cuma']) && $gun === 4 && !empty($v['aksam'])) {
            $adaylar[] = ["$bugun|cuma", (new DateTimeImmutable("$bugun {$v['aksam']}", $tz))->modify('+40 minutes'),
                mb_mesaj($hadis, $bildirimler, 'cuma', 'Cuma gecesi', 0)];
        }
    }
    if (!empty($t['oruc']) && ($gun === 7 || $gun === 3)) {
        $adaylar[] = ["$bugun|oruc", new DateTimeImmutable("$bugun 21:00", $tz),
            mb_mesaj($hadis, $bildirimler, 'oruc', 'Yarın ' . ($gun === 7 ? 'Pazartesi' : 'Perşembe'), 0)];
    }
    if (!empty($t['kuran'])) {
        $adaylar[] = ["$bugun|kuran", new DateTimeImmutable("$bugun {$t['kuran']}", $tz),
            mb_mesaj($hadis, $bildirimler, 'kuran', "Bugünkü Kur'an sayfan", (int) $simdi->format('z'))];
    }

    foreach ($adaylar as [$anahtar, $zaman, $mesaj]) {
        $fark = $simdi->getTimestamp() - $zaman->getTimestamp();
        if ($fark < 0 || $fark > MB_PENCERE) continue;
        $kayit->execute([$a['id'], $anahtar, mb_simdi()]);
        if ($kayit->rowCount() === 0) continue; // zaten gönderildi
        $mesajYaz->execute([json_encode($mesaj, JSON_UNESCAPED_UNICODE), $a['id']]);
        $kod = mb_push_gonder($a['endpoint']);
        if ($kod === 404 || $kod === 410) {
            $db->prepare('DELETE FROM push_abone WHERE id = ?')->execute([$a['id']]);
            $db->prepare('DELETE FROM push_gonderim WHERE abone_id = ?')->execute([$a['id']]);
            $silinen++;
            break;
        }
        $gonderilen++;
        break; // bir çalışmada abone başına en çok bir bildirim
    }
}
if (random_int(1, 50) === 1) {
    $db->prepare('DELETE FROM push_gonderim WHERE zaman < ?')->execute([gmdate('Y-m-d H:i:s', time() - 3 * 86400)]);
}
$ozet = ['zaman' => gmdate('c'), 'abone' => count($abone), 'gonderilen' => $gonderilen, 'silinen' => $silinen];
if ($cli) {
    file_put_contents(dirname(__DIR__, 2) . '/manevibahcem-cron.log', json_encode($ozet) . "\n");
    exit;
}
mb_json($ozet);
