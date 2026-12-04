<?php
// GET ?f=<file> → the photo, for signed-in users only (401 otherwise). Only files listed by rt_shirts() are served.
declare(strict_types=1);
require __DIR__ . '/_inc/bootstrap.php';
require __DIR__ . '/_inc/shirts.php';

rt_method('GET');
rt_require_user();
$f = isset($_GET['f']) && is_string($_GET['f']) ? $_GET['f'] : '';
$hit = null;
foreach (rt_shirts() as $s) {
    if ($s['file'] === $f) $hit = $s;
}
if (!$hit) rt_fail(404, 'not_found');

$types = ['webp' => 'image/webp', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'avif' => 'image/avif'];
$ext = strtolower(pathinfo($hit['file'], PATHINFO_EXTENSION));
header('Content-Type: ' . $types[$ext]);
header('Content-Length: ' . filesize($hit['path']));
// private: the browser may keep it for an hour, shared caches never
header('Cache-Control: private, max-age=3600');
header('Content-Disposition: inline');
readfile($hit['path']);
