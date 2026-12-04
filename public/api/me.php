<?php
// GET → 200 {user: {name}} when signed in, 200 {user: null} otherwise (a visitor is not an error).
declare(strict_types=1);
require __DIR__ . '/_inc/bootstrap.php';

rt_method('GET');
$u = rt_user();
if (!$u && rt_token() !== '') rt_clear_cookie(); // an expired or revoked token is dropped
rt_send(200, ['user' => $u ? rt_public($u) : null]);
