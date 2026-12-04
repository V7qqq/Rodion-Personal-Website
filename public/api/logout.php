<?php
// POST {} → 200. Raises token_version, so this token and every other token of the account stop working at once.
declare(strict_types=1);
require __DIR__ . '/_inc/bootstrap.php';

rt_json();
$u = rt_user();
if ($u) rt_db()->prepare('UPDATE users SET token_version = token_version + 1 WHERE id = ?')->execute([$u['id']]);
rt_clear_cookie();
rt_send(200, ['ok' => true]);
