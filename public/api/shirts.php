<?php
// GET → 200 {items: [{src, w, h, title}]} for signed-in users only (401 otherwise). FR-19.
// The photos live in _private/shirts/ (closed to the web, not in git, uploaded by FTP). Optional shirts.json there:
//   {"items": [{"file": "01.webp", "title": {"ru": "…", "en": "…"}}]} sets the order and the captions;
// without it every image in the folder is listed by file name.
declare(strict_types=1);
require __DIR__ . '/_inc/bootstrap.php';
require __DIR__ . '/_inc/shirts.php';

rt_method('GET');
rt_require_user();
$items = [];
foreach (rt_shirts() as $s) {
    $size = @getimagesize($s['path']);
    $items[] = [
        'src' => '/api/shirt-photo.php?f=' . rawurlencode($s['file']) . '&v=' . filemtime($s['path']),
        'w' => $size ? $size[0] : null,
        'h' => $size ? $size[1] : null,
        'title' => $s['title'],
    ];
}
rt_send(200, ['items' => $items]);
