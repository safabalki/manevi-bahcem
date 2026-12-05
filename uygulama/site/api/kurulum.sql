-- Manevi Bahçem veritabanı şeması
CREATE TABLE IF NOT EXISTS kullanicilar (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  eposta VARCHAR(190) NULL UNIQUE,
  sifre VARCHAR(255) NULL,
  ad VARCHAR(100) NOT NULL DEFAULT '',
  google_id VARCHAR(64) NULL UNIQUE,
  ayar TEXT NULL,
  olusturma DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS oturumlar (
  token CHAR(64) PRIMARY KEY,
  kullanici_id INT UNSIGNED NOT NULL,
  olusturma DATETIME NOT NULL,
  son DATETIME NOT NULL,
  KEY (kullanici_id), KEY (son)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gunluk (
  kullanici_id INT UNSIGNED NOT NULL,
  tarih DATE NOT NULL,
  veri TEXT NOT NULL,
  guncelleme DATETIME NOT NULL,
  PRIMARY KEY (kullanici_id, tarih)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS push_abone (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  endpoint_hash CHAR(64) NOT NULL UNIQUE,
  endpoint TEXT NOT NULL,
  kullanici_id INT UNSIGNED NULL,
  enlem DECIMAL(7,3) NULL,
  boylam DECIMAL(7,3) NULL,
  tz VARCHAR(64) NOT NULL DEFAULT 'Europe/Istanbul',
  tercih TEXT NOT NULL,
  son_mesaj TEXT NULL,
  olusturma DATETIME NOT NULL,
  guncelleme DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS push_gonderim (
  abone_id INT UNSIGNED NOT NULL,
  anahtar VARCHAR(40) NOT NULL,
  zaman DATETIME NOT NULL,
  PRIMARY KEY (abone_id, anahtar), KEY (zaman)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vakit_onbellek (
  anahtar VARCHAR(80) PRIMARY KEY,
  veri TEXT NOT NULL,
  zaman DATETIME NOT NULL,
  KEY (zaman)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
