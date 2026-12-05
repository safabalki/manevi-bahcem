<?php
// Google ile giriş: yönlendirme ve dönüş (OAuth 2.0, yetkilendirme kodu akışı)
declare(strict_types=1);
require_once __DIR__ . '/_ortak.php';

$a = mb_ayar();
$id = (string) ($a['google_id'] ?? '');
$gizli = (string) ($a['google_gizli'] ?? '');
$donusAdresi = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'manevibahcem.com') . '/api/google.php';

function mb_geri(string $hata = ''): never
{
    header('Location: /' . ($hata !== '' ? '#hata=' . rawurlencode($hata) : ''));
    exit;
}

if ($id === '' || $gizli === '') mb_geri('Google ile giriş şu an kapalı');

if (isset($_GET['error'])) mb_geri('Google ile giriş iptal edildi');

if (!isset($_GET['code'])) {
    $state = bin2hex(random_bytes(16));
    mb_cerez('mb_gstate', $state, 600);
    header('Location: https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
        'client_id' => $id,
        'redirect_uri' => $donusAdresi,
        'response_type' => 'code',
        'scope' => 'openid email profile',
        'state' => $state,
        'prompt' => 'select_account',
    ]));
    exit;
}

$state = (string) ($_GET['state'] ?? '');
$kayitli = (string) ($_COOKIE['mb_gstate'] ?? '');
mb_cerez('mb_gstate', '', -3600);
if ($state === '' || $kayitli === '' || !hash_equals($kayitli, $state)) mb_geri('Güvenlik doğrulaması başarısız, tekrar deneyin');

[$kod, $cevap] = mb_http('https://oauth2.googleapis.com/token', 'POST', http_build_query([
    'code' => (string) $_GET['code'],
    'client_id' => $id,
    'client_secret' => $gizli,
    'redirect_uri' => $donusAdresi,
    'grant_type' => 'authorization_code',
]), ['Content-Type: application/x-www-form-urlencoded']);
$t = json_decode($cevap, true);
if ($kod !== 200 || empty($t['id_token'])) mb_geri('Google ile giriş tamamlanamadı');

// id_token doğrudan Google'dan TLS ile alındı; yine de alıcı ve yayıncıyı denetle
$parca = explode('.', $t['id_token']);
$bilgi = json_decode((string) base64_decode(strtr($parca[1] ?? '', '-_', '+/')), true);
if (!is_array($bilgi) || ($bilgi['aud'] ?? '') !== $id
    || !in_array($bilgi['iss'] ?? '', ['https://accounts.google.com', 'accounts.google.com'], true)
    || ($bilgi['exp'] ?? 0) < time() || empty($bilgi['sub'])) {
    mb_geri('Google kimliği doğrulanamadı');
}

$gid = (string) $bilgi['sub'];
$eposta = !empty($bilgi['email_verified']) ? mb_strtolower((string) ($bilgi['email'] ?? '')) : '';
$ad = trim((string) ($bilgi['given_name'] ?? $bilgi['name'] ?? '')) ?: 'Kardeşim';

$db = mb_db();
$s = $db->prepare('SELECT id FROM kullanicilar WHERE google_id = ?');
$s->execute([$gid]);
$r = $s->fetch();
if (!$r && $eposta !== '') {
    $s = $db->prepare('SELECT id FROM kullanicilar WHERE eposta = ?');
    $s->execute([$eposta]);
    $r = $s->fetch();
    if ($r) $db->prepare('UPDATE kullanicilar SET google_id = ? WHERE id = ?')->execute([$gid, $r['id']]);
}
if (!$r) {
    $db->prepare('INSERT INTO kullanicilar (eposta, ad, google_id, ayar, olusturma) VALUES (?, ?, ?, ?, ?)')
       ->execute([$eposta !== '' ? $eposta : null, mb_substr($ad, 0, 60), $gid, '{}', mb_simdi()]);
    $r = ['id' => $db->lastInsertId()];
}
mb_oturum_ac((int) $r['id']);
header('Location: /#giris=tamam');
