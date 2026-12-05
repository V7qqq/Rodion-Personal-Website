<?php
// POST {username, password} → 201 {user} and the session cookie. Open sign-up (decided by Rodion, DEC-41).
declare(strict_types=1);
require __DIR__ . '/_inc/bootstrap.php';

$d = rt_json();
$ip = rt_ip_key();
$all = rt_key('all'); // one counter for the whole site (AR-04)
$wait = max(rt_blocked('register_ip', $ip), rt_blocked('register_all', $all));
if ($wait) rt_too_many($wait);

$name = trim(rt_str($d, 'username'));
$pass = rt_str($d, 'password');
if (!preg_match(RT_USER_RE, $name)) rt_fail(422, 'invalid_username');
if (strlen($pass) < RT_PASS_MIN || strlen($pass) > RT_PASS_MAX || strcasecmp($pass, $name) === 0) {
    rt_fail(422, 'weak_password');
}
rt_note('register_ip', $ip);
rt_note('register_all', $all);

$db = rt_db();
$st = $db->prepare('SELECT 1 FROM users WHERE username_key = ?');
$st->execute([strtolower($name)]);
if ($st->fetch()) rt_fail(409, 'taken');

try {
    $db->prepare('INSERT INTO users (username, username_key, password_hash, token_version, created_at) VALUES (?, ?, ?, 0, ?)')
        ->execute([$name, strtolower($name), password_hash($pass, PASSWORD_DEFAULT), time()]);
} catch (PDOException $e) {
    // two sign-ups with the same name at the same moment: the unique key decides
    if ($e->getCode() === '23000') rt_fail(409, 'taken');
    throw $e;
}
$user = ['id' => (int) $db->lastInsertId(), 'username' => $name, 'token_version' => 0];
rt_issue($user);
rt_send(201, ['user' => rt_public($user)]);
