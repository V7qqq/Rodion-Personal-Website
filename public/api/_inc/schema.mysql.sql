-- Tables of the accounts API (DEC-41). Import once in InfinityFree → phpMyAdmin → your database → Import.
-- This folder is closed to the web. The same tables are created on the fly in SQLite for local runs and tests (api/_inc/bootstrap.php).
-- Nothing else about a person is stored: a user name and a bcrypt hash of the password.
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(24) NOT NULL,
  username_key VARCHAR(24) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  token_version INT UNSIGNED NOT NULL DEFAULT 0,
  created_at INT UNSIGNED NOT NULL,
  UNIQUE KEY users_username_key (username_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- failed logins and sign-ups for rate limiting; keys are HMAC hashes of the IP or user name, rows live one day
CREATE TABLE IF NOT EXISTS attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(16) NOT NULL,
  key_hash CHAR(64) NOT NULL,
  at INT UNSIGNED NOT NULL,
  KEY attempts_kind_key_at (kind, key_hash, at)
) ENGINE=InnoDB DEFAULT CHARSET=ascii;
