<?php
// Router for `php -S` (local runs and tests only): serves /api/*.php like Apache with public/.htaccess does and
// closes /api/_inc and /api/_private, which the built-in server would otherwise hand out.
// Run: RT_API_DEV=1 php -S localhost:8787 -t public scripts/php-dev-router.php
$path = (string) parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
if (preg_match('#^/api/[a-z-]+\.php$#', $path)) return false;
http_response_code(404);
header('Content-Type: text/plain');
echo 'Not found';
