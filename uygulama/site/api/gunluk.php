<?php
// Günlük kayıtlar: GET ?bas=&son=  |  POST {tarih, veri}  |  POST {toplu: {tarih: veri}}
declare(strict_types=1);
require_once __DIR__ . '/_ortak.php';

$k = mb_kullanici_gerekli();
$db = mb_db();

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') {
    $bas = (string) ($_GET['bas'] ?? '');
    $son = (string) ($_GET['son'] ?? '');
    if (!mb_tarih_gecerli($bas) || !mb_tarih_gecerli($son)) mb_hata('Tarih aralığı geçersiz');
    $s = $db->prepare('SELECT tarih, veri FROM gunluk WHERE kullanici_id = ? AND tarih BETWEEN ? AND ?');
    $s->execute([$k['id'], $bas, $son]);
    $gunler = [];
    foreach ($s as $r) $gunler[$r['tarih']] = json_decode($r['veri'], true) ?: new stdClass();
    mb_json(['gunler' => (object) $gunler]);
}

$g = mb_govde();

$kaydet = function (string $tarih, array $veri) use ($db, $k): void {
    $veri = mb_gun_temizle($veri);
    if (!$veri) {
        $db->prepare('DELETE FROM gunluk WHERE kullanici_id = ? AND tarih = ?')->execute([$k['id'], $tarih]);
        return;
    }
    $db->prepare('INSERT INTO gunluk (kullanici_id, tarih, veri, guncelleme) VALUES (?, ?, ?, ?)
                  ON DUPLICATE KEY UPDATE veri = VALUES(veri), guncelleme = VALUES(guncelleme)')
       ->execute([$k['id'], $tarih, json_encode($veri), mb_simdi()]);
};

if (isset($g['toplu']) && is_array($g['toplu'])) {
    if (count($g['toplu']) > MB_GUN_SINIRI) mb_hata('Çok fazla gün');
    $s = $db->prepare('SELECT veri FROM gunluk WHERE kullanici_id = ? AND tarih = ?');
    foreach ($g['toplu'] as $tarih => $veri) {
        if (!is_string($tarih) || !mb_tarih_gecerli($tarih) || !is_array($veri)) continue;
        $s->execute([$k['id'], $tarih]);
        $eski = $s->fetchColumn();
        $kaydet($tarih, $eski ? mb_gun_birlestir(json_decode($eski, true) ?: [], $veri) : $veri);
    }
    mb_json(['tamam' => true]);
}

$tarih = (string) ($g['tarih'] ?? '');
if (!mb_tarih_gecerli($tarih) || !is_array($g['veri'] ?? null)) mb_hata('Kayıt geçersiz');
$kaydet($tarih, $g['veri']);
mb_json(['tamam' => true]);
