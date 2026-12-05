<?php
// Manevi Bahçem API ortak dosyası (PHP 8.3)
declare(strict_types=1);

const MB_GUN_SINIRI = 400;          // en fazla kaç gün geriye kayıt
const MB_OTURUM_GUN = 60;           // oturum süresi (gün)

function mb_ayar(): array
{
    static $a = null;
    if ($a === null) {
        // Gizli ayarlar web kökünün dışında: ~/manevibahcem-ayar.php
        $yol = getenv('MB_AYAR') ?: dirname(__DIR__, 2) . '/manevibahcem-ayar.php';
        $a = is_file($yol) ? require $yol : [];
    }
    return $a;
}

function mb_db(): PDO
{
    static $db = null;
    if ($db === null) {
        $a = mb_ayar();
        $dsn = $a['db_dsn'] ?? ('mysql:host=localhost;dbname=' . ($a['db_ad'] ?? '') . ';charset=utf8mb4');
        $db = new PDO($dsn, $a['db_kul'] ?? null, $a['db_sifre'] ?? null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $db;
}

function mb_simdi(): string
{
    return gmdate('Y-m-d H:i:s');
}

function mb_json($veri, int $kod = 200): never
{
    http_response_code($kod);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($veri, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function mb_hata(string $mesaj, int $kod = 400): never
{
    mb_json(['hata' => $mesaj], $kod);
}

/** POST gövdesini (JSON) okur; yalnızca uygulamanın kendi isteklerini kabul eder (CSRF koruması). */
function mb_govde(): array
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') mb_hata('POST bekleniyor', 405);
    if (($_SERVER['HTTP_X_MB'] ?? '') !== '1') mb_hata('Geçersiz istek', 403);
    $g = json_decode((string) file_get_contents('php://input'), true);
    return is_array($g) ? $g : [];
}

function mb_cerez(string $ad, string $deger, int $sure): void
{
    setcookie($ad, $deger, [
        'expires' => $sure ? time() + $sure : 0,
        'path' => '/',
        'secure' => (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off'),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function mb_oturum_ac(int $kullaniciId): void
{
    $token = bin2hex(random_bytes(32));
    $db = mb_db();
    $db->prepare('INSERT INTO oturumlar (token, kullanici_id, olusturma, son) VALUES (?, ?, ?, ?)')
       ->execute([hash('sha256', $token), $kullaniciId, mb_simdi(), mb_simdi()]);
    mb_cerez('mb_oturum', $token, MB_OTURUM_GUN * 86400);
    // Eski oturumları ara sıra temizle
    if (random_int(1, 50) === 1) {
        $db->prepare('DELETE FROM oturumlar WHERE son < ?')
           ->execute([gmdate('Y-m-d H:i:s', time() - MB_OTURUM_GUN * 86400)]);
    }
}

function mb_oturum_kapat(): void
{
    $t = $_COOKIE['mb_oturum'] ?? '';
    if ($t !== '') {
        mb_db()->prepare('DELETE FROM oturumlar WHERE token = ?')->execute([hash('sha256', $t)]);
    }
    mb_cerez('mb_oturum', '', -3600);
}

/** Oturumdaki kullanıcı ya da null */
function mb_kullanici(): ?array
{
    static $k = false;
    if ($k !== false) return $k;
    $k = null;
    $t = $_COOKIE['mb_oturum'] ?? '';
    if (!preg_match('/^[a-f0-9]{64}$/', $t)) return null;
    $db = mb_db();
    $s = $db->prepare('SELECT k.id, k.eposta, k.ad, k.google_id, k.ayar, o.son FROM oturumlar o
                       JOIN kullanicilar k ON k.id = o.kullanici_id WHERE o.token = ?');
    $s->execute([hash('sha256', $t)]);
    $r = $s->fetch();
    if (!$r) return null;
    if (strtotime($r['son'] . ' UTC') < time() - MB_OTURUM_GUN * 86400) return null;
    if (strtotime($r['son'] . ' UTC') < time() - 3600) {
        $db->prepare('UPDATE oturumlar SET son = ? WHERE token = ?')->execute([mb_simdi(), hash('sha256', $t)]);
    }
    $r['ayar'] = json_decode((string) $r['ayar'], true) ?: new stdClass();
    unset($r['son']);
    $k = $r;
    return $k;
}

function mb_kullanici_gerekli(): array
{
    $k = mb_kullanici();
    if (!$k) mb_hata('Oturum açmanız gerekiyor', 401);
    return $k;
}

function mb_disari(array $k): array
{
    return [
        'id' => (int) $k['id'],
        'ad' => (string) $k['ad'],
        'eposta' => (string) ($k['eposta'] ?? ''),
        'google' => !empty($k['google_id']),
        'ayar' => $k['ayar'],
    ];
}

function mb_gorevler(): array
{
    static $g = null;
    if ($g === null) {
        $g = json_decode((string) file_get_contents(dirname(__DIR__) . '/icerik/gorevler.json'), true);
    }
    return $g;
}

function mb_hadisler(): array
{
    static $h = null;
    if ($h === null) {
        $h = json_decode((string) file_get_contents(dirname(__DIR__) . '/icerik/hadisler.json'), true);
    }
    return $h;
}

/** Bir günün verisini görev tanımlarına göre temizler. */
function mb_gun_temizle(array $veri): array
{
    $temiz = [];
    foreach (mb_gorevler()['gorevler'] as $g) {
        $id = $g['id'];
        if (!array_key_exists($id, $veri)) continue;
        $d = $veri[$id];
        if ($g['tur'] === 'vakit') {
            if (in_array($d, ['kildim', 'kaza'], true)) $temiz[$id] = $d;
        } elseif ($g['tur'] === 'tik') {
            if ($d) $temiz[$id] = 1;
        } else {
            $n = max(0, min((int) $d, (int) $g['en_cok']));
            if ($n > 0) $temiz[$id] = $n;
        }
    }
    if (!empty($veri['ozel'])) $temiz['ozel'] = 1;
    return $temiz;
}

/** İki gün kaydını birleştirir (misafir verisini hesaba aktarırken). */
function mb_gun_birlestir(array $a, array $b): array
{
    $sonuc = $a;
    foreach ($b as $k => $v) {
        if (!isset($sonuc[$k])) { $sonuc[$k] = $v; continue; }
        if (is_int($v) && is_int($sonuc[$k])) $sonuc[$k] = max($v, $sonuc[$k]);
        elseif ($v === 'kildim') $sonuc[$k] = 'kildim';
    }
    return mb_gun_temizle($sonuc);
}

function mb_tarih_gecerli(string $t): bool
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $t)) return false;
    [$y, $m, $d] = array_map('intval', explode('-', $t));
    if (!checkdate($m, $d, $y)) return false;
    $ts = strtotime($t . ' UTC');
    return $ts <= time() + 2 * 86400 && $ts >= time() - MB_GUN_SINIRI * 86400;
}

function mb_b64url(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

/** Basit HTTP isteği (curl) */
function mb_http(string $url, string $yontem = 'GET', $govde = null, array $basliklar = [], int $sure = 15): array
{
    $c = curl_init($url);
    curl_setopt_array($c, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => $sure,
        CURLOPT_CUSTOMREQUEST => $yontem,
        CURLOPT_HTTPHEADER => $basliklar,
        CURLOPT_USERAGENT => 'ManeviBahcem/1.0',
    ]);
    if ($govde !== null) curl_setopt($c, CURLOPT_POSTFIELDS, $govde);
    $cevap = curl_exec($c);
    $kod = (int) curl_getinfo($c, CURLINFO_RESPONSE_CODE);
    curl_close($c);
    return [$kod, $cevap === false ? '' : (string) $cevap];
}
