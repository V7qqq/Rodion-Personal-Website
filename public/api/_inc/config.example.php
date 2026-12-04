<?php
/*
 * Copy this file to config.php in the same folder ON THE SERVER (htdocs/api/_inc/config.php) and fill it in.
 * config.php is in .gitignore: the database password and the JWT secret never go to git.
 * The values come from the InfinityFree panel → MySQL Databases (host, database name, user = your account name,
 * password = your hosting account password shown in the panel).
 */
return [
    'db_dsn' => 'mysql:host=sqlXXX.infinityfree.com;dbname=if0_XXXXXXXX_site;charset=utf8mb4',
    'db_user' => 'if0_XXXXXXXX',
    'db_pass' => 'CHANGE_ME',
    // at least 32 random characters, for example the output of:
    //   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
    // changing it signs everybody out
    'jwt_secret' => 'CHANGE_ME',
    // the photos of the collection (upload them here by FTP; the folder is closed to the web)
    'shirts_dir' => __DIR__ . '/../_private/shirts',
];
