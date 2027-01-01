// Nur diese Pfade erscheinen im Klartext im oeffentlichen Dashboard.
export const BAIT = [
  '/owa/auth/logon.aspx', '/owa/', '/ecp/', '/remote/login', '/vpn/index.html', '/global-protect/login.esp', '/webman/index.cgi',
  '/wp-login.php', '/wp-admin/install.php', '/wp-admin/setup-config.php', '/xmlrpc.php',
  '/.env', '/.env.local', '/.env.production', '/.env.bak', '/.env.development', '/.env.backup', '/.env.staging',
  '/.git/config', '/.git/HEAD', '/phpmyadmin', '/phpinfo.php', '/config.php', '/backup.zip', '/.aws/credentials',
];
export const isBait = p => BAIT.includes(p);
