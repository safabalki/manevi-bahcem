<?php
// Web Push (yük taşımayan bildirim + VAPID). Servis çalışanı mesajı /api/push.php?islem=mesaj ile çeker,
// böylece şifreli yük (aes128gcm) gerekmez.
declare(strict_types=1);

function mb_der_ham(string $der): string
{
    // ECDSA DER imzasını (r,s) 64 baytlık ham biçime çevirir
    $p = 2;
    if (ord($der[1]) & 0x80) $p += ord($der[1]) & 0x7f;
    $parca = [];
    for ($i = 0; $i < 2; $i++) {
        $p++; // 0x02
        $uz = ord($der[$p++]);
        $v = substr($der, $p, $uz);
        $p += $uz;
        $parca[] = str_pad(ltrim($v, "\x00"), 32, "\x00", STR_PAD_LEFT);
    }
    return $parca[0] . $parca[1];
}

function mb_vapid_jwt(string $endpoint): string
{
    $a = mb_ayar();
    $u = parse_url($endpoint);
    $baslik = mb_b64url(json_encode(['typ' => 'JWT', 'alg' => 'ES256']));
    $yuk = mb_b64url(json_encode([
        'aud' => $u['scheme'] . '://' . $u['host'],
        'exp' => time() + 12 * 3600,
        'sub' => $a['vapid_konu'] ?? 'mailto:bilgi@manevibahcem.com',
    ]));
    $imza = '';
    openssl_sign("$baslik.$yuk", $imza, $a['vapid_ozel'], OPENSSL_ALGO_SHA256);
    return "$baslik.$yuk." . mb_b64url(mb_der_ham($imza));
}

/** Bildirimi gönderir; dönüş HTTP kodu (404/410 = abonelik geçersiz) */
function mb_push_gonder(string $endpoint): int
{
    $a = mb_ayar();
    [$kod] = mb_http($endpoint, 'POST', '', [
        'Authorization: vapid t=' . mb_vapid_jwt($endpoint) . ', k=' . $a['vapid_acik'],
        'TTL: 1800',
        'Urgency: high',
        'Content-Length: 0',
    ], 10);
    return $kod;
}
