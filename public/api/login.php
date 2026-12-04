<?php
// POST {username, password} → 200 {user} and the session cookie; 401 bad_credentials; 429 too_many.
declare(strict_types=1);
require __DIR__ . '/_inc/bootstrap.php';

$d = rt_json();
$name = trim(rt_str($d, 'username'));
$pass = rt_str($d, 'password');
if ($name === '' || $pass === '' || strlen($name) > 64 || strlen($pass) > 256) rt_fail(400, 'bad_request');

$ip = rt_ip_key();
$uk = rt_user_key($name);
$wait = max(rt_blocked('login_ip', $ip), rt_blocked('login_user', $uk));
if ($wait) rt_too_many($wait);

$db = rt_db();
$st = $db->prepare('SELECT id, username, password_hash, token_version FROM users WHERE username_key = ?');
$st->execute([strtolower($name)]);
$u = $st->fetch();
if ($u) $ok = password_verify($pass, $u['password_hash']);
else {
    rt_dummy_verify($pass);
    $ok = false;
}
if (!$ok) {
    rt_note('login_ip', $ip);
    rt_note('login_user', $uk);
    rt_fail(401, 'bad_credentials');
}
if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT)) {
    $db->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($pass, PASSWORD_DEFAULT), $u['id']]);
}
rt_issue($u);
rt_send(200, ['user' => rt_public($u)]);
