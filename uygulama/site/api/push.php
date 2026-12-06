<?php
// Bildirim aboneliği: POST abone | POST sil | GET mesaj (?e=endpoint)
declare(strict_types=1);
require_once __DIR__ . '/_ortak.php';

$islem = $_GET['islem'] ?? '';
$db = mb_db();

if ($islem === 'mesaj') {
    $e = (string) ($_GET['e'] ?? '');
    $s = $db->prepare('SELECT son_mesaj FROM push_abone WHERE endpoint_hash = ?');
    $s->execute([hash('sha256', $e)]);
    $m = $s->fetchColumn();
    mb_json($m ? json_decode($m, true) : ['baslik' => 'Manevi Bahçem', 'govde' => 'Bahçene bir göz at.', 'url' => '/']);
}

$g = mb_govde();
$sub = $g['abonelik'] ?? [];
$endpoint = (string) ($sub['endpoint'] ?? '');
if (!preg_match('#^https://[^\s]{10,800}$#', $endpoint)) mb_hata('Abonelik geçersiz');
$h = hash('sha256', $endpoint);

if ($islem === 'sil') {
    $db->prepare('DELETE FROM push_abone WHERE endpoint_hash = ?')->execute([$h]);
    mb_json(['tamam' => true]);
}

if ($islem === 'abone') {
    $enlem = isset($g['enlem']) ? round((float) $g['enlem'], 3) : null;
    $boylam = isset($g['boylam']) ? round((float) $g['boylam'], 3) : null;
    if ($enlem !== null && (abs($enlem) > 90 || abs($boylam) > 180)) mb_hata('Konum geçersiz');
    $tz = (string) ($g['tz'] ?? 'Europe/Istanbul');
    if (!in_array($tz, timezone_identifiers_list(), true)) $tz = 'Europe/Istanbul';
    $t = is_array($g['tercih'] ?? null) ? $g['tercih'] : [];
    $tercih = [
        'vakitler' => array_values(array_intersect((array) ($t['vakitler'] ?? []), ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'])),
        'cuma' => !empty($t['cuma']),
        'oruc' => !empty($t['oruc']),
        'kuran' => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) ($t['kuran'] ?? '')) ? $t['kuran'] : '',
    ];
    $k = mb_kullanici();
    $db->prepare('INSERT INTO push_abone (endpoint_hash, endpoint, kullanici_id, enlem, boylam, tz, tercih, olusturma, guncelleme)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                  ON DUPLICATE KEY UPDATE kullanici_id = VALUES(kullanici_id), enlem = VALUES(enlem), boylam = VALUES(boylam),
                  tz = VALUES(tz), tercih = VALUES(tercih), guncelleme = VALUES(guncelleme)')
       ->execute([$h, $endpoint, $k['id'] ?? null, $enlem, $boylam, $tz, json_encode($tercih), mb_simdi(), mb_simdi()]);
    mb_json(['tamam' => true]);
}

mb_hata('Bilinmeyen işlem', 404);
