<?php
declare(strict_types=1);

const RT_SHIRT_RE = '/^[A-Za-z0-9][A-Za-z0-9_.-]{0,80}\.(webp|jpe?g|png|avif)$/i';

/** The photos of the collection: [{file, path, title}], in the order of shirts.json, else by file name. */
function rt_shirts(): array
{
    $dir = realpath(rt_config()['shirts_dir']);
    if ($dir === false || !is_dir($dir)) return [];
    $manifest = $dir . DIRECTORY_SEPARATOR . 'shirts.json';
    $list = [];
    if (is_file($manifest)) {
        $m = json_decode((string) file_get_contents($manifest), true);
        foreach ((is_array($m) && is_array($m['items'] ?? null)) ? $m['items'] : [] as $it) {
            if (!is_array($it) || !is_string($it['file'] ?? null)) continue;
            $title = is_array($it['title'] ?? null) ? array_filter($it['title'], 'is_string') : [];
            $list[] = ['file' => $it['file'], 'title' => $title ?: null];
        }
    } else {
        $files = scandir($dir) ?: [];
        sort($files, SORT_NATURAL | SORT_FLAG_CASE);
        foreach ($files as $f) $list[] = ['file' => $f, 'title' => null];
    }
    $out = [];
    foreach ($list as $it) {
        // a plain file name inside the folder: no paths, no "..", only image types
        if (!preg_match(RT_SHIRT_RE, $it['file']) || strpos($it['file'], '..') !== false) continue;
        $path = $dir . DIRECTORY_SEPARATOR . $it['file'];
        if (!is_file($path)) continue;
        $out[] = ['file' => $it['file'], 'path' => $path, 'title' => $it['title']];
    }
    return $out;
}
