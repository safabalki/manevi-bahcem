<?php
// Hesap: ben | kayit | giris | cikis | ayar
declare(strict_types=1);
require_once __DIR__ . '/_ortak.php';

$islem = $_GET['islem'] ?? '';

if ($islem === 'ben') {
    $k = mb_kullanici();
    mb_json([
        'kullanici' => $k ? mb_disari($k) : null,
        'google' => !empty(mb_ayar()['google_id']),
        'vapid' => (string) (mb_ayar()['vapid_acik'] ?? ''),
    ]);
}

$g = mb_govde();

if ($islem === 'kayit') {
    $eposta = mb_strtolower(trim((string) ($g['eposta'] ?? '')));
    $sifre = (string) ($g['sifre'] ?? '');
    $ad = trim((string) ($g['ad'] ?? ''));
    if (!filter_var($eposta, FILTER_VALIDATE_EMAIL) || strlen($eposta) > 190) mb_hata('Geçerli bir e-posta yazın');
    if (mb_strlen($sifre) < 8) mb_hata('Şifre en az 8 karakter olmalı');
    if ($ad === '' || mb_strlen($ad) > 60) mb_hata('Adınızı yazın');
    $db = mb_db();
    $s = $db->prepare('SELECT id FROM kullanicilar WHERE eposta = ?');
    $s->execute([$eposta]);
    if ($s->fetch()) mb_hata('Bu e-postayla zaten bir hesap var. Giriş yapmayı deneyin.');
    $db->prepare('INSERT INTO kullanicilar (eposta, sifre, ad, ayar, olusturma) VALUES (?, ?, ?, ?, ?)')
       ->execute([$eposta, password_hash($sifre, PASSWORD_DEFAULT), $ad, '{}', mb_simdi()]);
    mb_oturum_ac((int) $db->lastInsertId());
    mb_json(['tamam' => true]);
}

if ($islem === 'giris') {
    $eposta = mb_strtolower(trim((string) ($g['eposta'] ?? '')));
    $sifre = (string) ($g['sifre'] ?? '');
    $s = mb_db()->prepare('SELECT id, sifre FROM kullanicilar WHERE eposta = ?');
    $s->execute([$eposta]);
    $r = $s->fetch();
    if (!$r || !$r['sifre'] || !password_verify($sifre, $r['sifre'])) {
        usleep(700000);
        mb_hata('E-posta ya da şifre hatalı');
    }
    mb_oturum_ac((int) $r['id']);
    mb_json(['tamam' => true]);
}

if ($islem === 'cikis') {
    mb_oturum_kapat();
    mb_json(['tamam' => true]);
}

if ($islem === 'ayar') {
    $k = mb_kullanici_gerekli();
    $ayar = $g['ayar'] ?? null;
    if (!is_array($ayar)) mb_hata('Ayar bekleniyor');
    $json = json_encode($ayar, JSON_UNESCAPED_UNICODE);
    if (strlen($json) > 8000) mb_hata('Ayar çok büyük');
    mb_db()->prepare('UPDATE kullanicilar SET ayar = ? WHERE id = ?')->execute([$json, $k['id']]);
    mb_json(['tamam' => true]);
}

mb_hata('Bilinmeyen işlem', 404);
