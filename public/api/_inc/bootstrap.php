<?php
/*
 * Shared code of the accounts API (FR-16…FR-19, DEC-41). Plain PHP 7.4+ with PDO, because InfinityFree runs
 * Apache + PHP + MySQL and nothing else (no Node, no outbound connections to Neon on port 5432).
 *
 * - JWT: HS256, written here with hash_hmac + hash_equals (no library); only "HS256" is accepted, iss/iat/exp checked.
 * - The token travels in an httpOnly, SameSite=Strict cookie limited to /api (JavaScript never sees it);
 *   "Authorization: Bearer" is accepted too, for API clients and tests.
 * - Revocation: the token carries the user's token_version; logout raises it, so every older token stops working.
 * - Passwords: password_hash / password_verify (bcrypt). Failed logins and sign-ups are rate-limited; IPs and
 *   user names in that table are stored only as HMAC hashes and purged after a day.
 * - Errors never leak details: the client gets a short code ("bad_credentials", "too_many"…) and translates it.
 *
 * This folder is closed to the web by its .htaccess; the endpoints in /api/*.php include this file.
 */

declare(strict_types=1);

const RT_ISS = 'rodion-site';
const RT_TOKEN_TTL = 604800; // 7 days
const RT_COOKIE = 'rt_jwt';
const RT_USER_RE = '/^[A-Za-z0-9_.-]{3,24}$/';
const RT_PASS_MIN = 8;
const RT_PASS_MAX = 72; // bcrypt reads at most 72 bytes
// rate limits: [max events, window in seconds]
const RT_LIMITS = [
    'login_ip' => [10, 900],
    'login_user' => [5, 900],
    'register_ip' => [5, 3600],
    // the whole site: on InfinityFree REMOTE_ADDR is taken from X-Forwarded-For, which the client writes, so the per-IP
    // limits there can be dodged (checked on the live host, agentic review AR-04, log 021)
    'register_all' => [20, 3600],
];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');

set_exception_handler(static function (Throwable $e): void {
    error_log('[api] ' . get_class($e) . ': ' . $e->getMessage());
    rt_fail(500, 'server_error');
});

/** Ends the request with a JSON body. */
function rt_send(int $status, array $body): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function rt_fail(int $status, string $code, array $headers = []): void
{
    foreach ($headers as $h) header($h);
    rt_send($status, ['error' => $code]);
}

/** Local development only: `php -S` with RT_API_DEV=1 uses SQLite and a throw-away secret. Never true on Apache. */
function rt_dev(): bool
{
    return PHP_SAPI === 'cli-server' && getenv('RT_API_DEV') === '1';
}

function rt_config(): array
{
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $file = __DIR__ . '/config.php';
    $cfg = is_file($file) ? (array) require $file : [];
    if (rt_dev()) {
        $db = getenv('RT_API_DB') ?: sys_get_temp_dir() . '/rt-api-dev.sqlite';
        $cfg = [
            'db_dsn' => 'sqlite:' . $db,
            'db_user' => null,
            'db_pass' => null,
            'jwt_secret' => getenv('RT_API_SECRET') ?: str_repeat('dev-only-secret-', 4),
            'shirts_dir' => getenv('RT_API_SHIRTS') ?: __DIR__ . '/../_private/shirts',
            'cookie_secure' => false,
            // tests run many sign-ups from one address
            'limits' => json_decode((string) getenv('RT_API_LIMITS'), true) ?: [],
        ];
    }
    $secret = (string) ($cfg['jwt_secret'] ?? '');
    if (($cfg['db_dsn'] ?? '') === '' || strlen($secret) < 32 || $secret === 'CHANGE_ME') {
        rt_fail(503, 'not_configured');
    }
    $cfg += ['shirts_dir' => __DIR__ . '/../_private/shirts', 'cookie_secure' => true, 'limits' => []];
    $cfg['limits'] = array_merge(RT_LIMITS, array_intersect_key((array) $cfg['limits'], RT_LIMITS));
    return $cfg;
}

function rt_db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = rt_config();
    $pdo = new PDO($c['db_dsn'], $c['db_user'] ?? null, $c['db_pass'] ?? null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    if ($pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite') {
        // the same tables as schema.mysql.sql, created on the fly for local runs and tests
        $pdo->exec('PRAGMA journal_mode = WAL');
        $pdo->exec('PRAGMA busy_timeout = 3000');
        $pdo->exec('CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username VARCHAR(24) NOT NULL,
            username_key VARCHAR(24) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            token_version INTEGER NOT NULL DEFAULT 0,
            created_at INTEGER NOT NULL)');
        $pdo->exec('CREATE TABLE IF NOT EXISTS attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kind VARCHAR(16) NOT NULL,
            key_hash CHAR(64) NOT NULL,
            at INTEGER NOT NULL)');
        $pdo->exec('CREATE INDEX IF NOT EXISTS attempts_kind_key_at ON attempts (kind, key_hash, at)');
    }
    return $pdo;
}

/* ---------- requests ---------- */

function rt_method(string $m): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $m) rt_fail(405, 'bad_request', ['Allow: ' . $m]);
}

/**
 * Body of a POST: JSON only (a cross-site <form> cannot send it), at most 4 KB, and when the browser says where the
 * request comes from it must be this site. Together with SameSite=Strict this closes CSRF.
 */
function rt_json(): array
{
    rt_method('POST');
    $type = strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? ''));
    if (strpos($type, 'application/json') !== 0) rt_fail(415, 'bad_request');
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== rt_host()) rt_fail(403, 'bad_request');
    $raw = file_get_contents('php://input', false, null, 0, 4097);
    if ($raw === false || strlen($raw) > 4096) rt_fail(413, 'bad_request');
    $data = json_decode($raw, true);
    if (!is_array($data)) rt_fail(400, 'bad_request');
    return $data;
}

function rt_host(): string
{
    $h = (string) ($_SERVER['HTTP_HOST'] ?? '');
    return strtolower((string) preg_replace('/:\d+$/', '', $h));
}

function rt_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strtolower((string) ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

/** A string field of the JSON body, or "" (arrays, numbers and nulls count as missing). */
function rt_str(array $d, string $k): string
{
    return isset($d[$k]) && is_string($d[$k]) ? $d[$k] : '';
}

/* ---------- JWT (RFC 7519, HS256 only) ---------- */

function rt_b64e(string $s): string
{
    return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
}

function rt_b64d(string $s): ?string
{
    if (!preg_match('/^[A-Za-z0-9_-]*$/', $s)) return null;
    $r = base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4), true);
    return $r === false ? null : $r;
}

function rt_jwt_encode(array $claims, string $secret): string
{
    $h = rt_b64e((string) json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
    $p = rt_b64e((string) json_encode($claims, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    return "$h.$p." . rt_b64e(hash_hmac('sha256', "$h.$p", $secret, true));
}

/** The claims of a valid token, or null: wrong shape, any alg but HS256, bad signature, wrong issuer, expired. */
function rt_jwt_decode(string $jwt, string $secret, ?int $now = null): ?array
{
    $now = $now ?? time();
    $parts = explode('.', $jwt);
    if (count($parts) !== 3 || strlen($jwt) > 2048) return null;
    [$h, $p, $s] = $parts;
    $head = json_decode((string) rt_b64d($h), true);
    if (!is_array($head) || ($head['alg'] ?? null) !== 'HS256') return null;
    $expected = rt_b64e(hash_hmac('sha256', "$h.$p", $secret, true));
    if (!hash_equals($expected, $s)) return null;
    $c = json_decode((string) rt_b64d($p), true);
    if (!is_array($c)) return null;
    if (($c['iss'] ?? null) !== RT_ISS) return null;
    if (!is_int($c['sub'] ?? null) || !is_int($c['tv'] ?? null)) return null;
    if (!is_int($c['exp'] ?? null) || $c['exp'] <= $now) return null;
    if (!is_int($c['iat'] ?? null) || $c['iat'] > $now + 60) return null;
    return $c;
}

/* ---------- session ---------- */

function rt_issue(array $user): void
{
    $now = time();
    $exp = $now + RT_TOKEN_TTL;
    $jwt = rt_jwt_encode([
        'iss' => RT_ISS,
        'sub' => (int) $user['id'],
        'name' => $user['username'],
        'tv' => (int) $user['token_version'],
        'iat' => $now,
        'exp' => $exp,
        'jti' => bin2hex(random_bytes(8)),
    ], rt_config()['jwt_secret']);
    rt_cookie($jwt, $exp);
}

function rt_cookie(string $value, int $exp): void
{
    $secure = rt_config()['cookie_secure'] || rt_https();
    setcookie(RT_COOKIE, $value, [
        'expires' => $exp,
        'path' => '/api',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
}

function rt_clear_cookie(): void
{
    rt_cookie('', time() - 3600);
}

function rt_token(): string
{
    $auth = (string) ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (stripos($auth, 'Bearer ') === 0) return trim(substr($auth, 7));
    return isset($_COOKIE[RT_COOKIE]) && is_string($_COOKIE[RT_COOKIE]) ? $_COOKIE[RT_COOKIE] : '';
}

/** The signed-in user (id, username, token_version, password_hash) or null. */
function rt_user(): ?array
{
    $jwt = rt_token();
    if ($jwt === '') return null;
    $c = rt_jwt_decode($jwt, rt_config()['jwt_secret']);
    if (!$c) return null;
    $st = rt_db()->prepare('SELECT id, username, password_hash, token_version FROM users WHERE id = ?');
    $st->execute([$c['sub']]);
    $u = $st->fetch();
    // a deleted account or a token from before the last logout
    if (!$u || (int) $u['token_version'] !== $c['tv']) return null;
    return $u;
}

function rt_require_user(): array
{
    $u = rt_user();
    if (!$u) rt_fail(401, 'unauthorized');
    return $u;
}

function rt_public(array $u): array
{
    return ['name' => $u['username']];
}

/* ---------- rate limits ---------- */

function rt_key(string $s): string
{
    return hash_hmac('sha256', $s, rt_config()['jwt_secret']);
}

function rt_ip_key(): string
{
    // REMOTE_ADDR only: X-Forwarded-For is written by the client and would let anyone dodge the limit. InfinityFree's
    // front server copies the client's X-Forwarded-For into REMOTE_ADDR all the same (AR-04), so there this key is a
    // speed bump, not a wall; register_all and the per-name limits hold
    return rt_key('ip:' . ($_SERVER['REMOTE_ADDR'] ?? ''));
}

function rt_user_key(string $name): string
{
    return rt_key('user:' . strtolower($name));
}

/** Seconds until a new try is allowed (0 = allowed now). */
function rt_blocked(string $kind, string $key): int
{
    [$max, $window] = array_map('intval', rt_config()['limits'][$kind]);
    $st = rt_db()->prepare('SELECT at FROM attempts WHERE kind = ? AND key_hash = ? AND at > ? ORDER BY at DESC');
    $st->execute([$kind, $key, time() - $window]);
    $rows = $st->fetchAll(PDO::FETCH_COLUMN);
    if (count($rows) < $max) return 0;
    $oldest = (int) $rows[$max - 1];
    return max(1, $oldest + $window - time());
}

function rt_note(string $kind, string $key): void
{
    $db = rt_db();
    $db->prepare('INSERT INTO attempts (kind, key_hash, at) VALUES (?, ?, ?)')->execute([$kind, $key, time()]);
    // keep the table small: nothing older than a day is needed
    if (random_int(1, 20) === 1) $db->prepare('DELETE FROM attempts WHERE at < ?')->execute([time() - 86400]);
}

function rt_too_many(int $wait): void
{
    rt_fail(429, 'too_many', ['Retry-After: ' . $wait]);
}

/** Same work for an unknown user name as for a wrong password, so timing does not tell which names exist. */
function rt_dummy_verify(string $password): void
{
    password_verify($password, '$2y$10$QM95Sstz1T0iPlN3IyXqYOPTb832fTP3sBeVWpmSAzNDLx5VDbNaC');
}
