<?php
// POST {password} → 200: deletes the account (its name and password hash are all we keep). Privacy statement, NFR-11.
declare(strict_types=1);
require __DIR__ . '/_inc/bootstrap.php';

$d = rt_json();
$u = rt_require_user();
$uk = rt_user_key($u['username']);
$wait = rt_blocked('login_user', $uk);
if ($wait) rt_too_many($wait);
if (!password_verify(rt_str($d, 'password'), $u['password_hash'])) {
    rt_note('login_user', $uk);
    rt_fail(401, 'bad_credentials');
}
rt_db()->prepare('DELETE FROM users WHERE id = ?')->execute([$u['id']]);
rt_clear_cookie();
rt_send(200, ['ok' => true]);
