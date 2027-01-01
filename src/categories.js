// Wird zur Abfragezeit berechnet, gilt also auch fuer alte Eintraege. Reihenfolge zaehlt.
const like = (...p) => p.map(x => `lower(path) LIKE '${x}'`).join(' OR ');
const RULES = [
  ['Zugangsdaten', like('%.env%', '%.aws%', '%credentials%', '%/.ssh%', '%id_rsa%')],
  ['Git-Repository', like('%/.git%')],
  ['phpMyAdmin', like('%phpmyadmin%', '%/pma%')],
  ['WordPress', like('%wp-%', '%wordpress%', '%xmlrpc%')],
  ['Webmail, VPN, NAS', like('/owa%', '/ecp%', '/autodiscover%', '/remote/%', '/vpn%', '/sslvpn%', '/global-protect%', '/dana-na%', '/+cscoe+%', '/logon/logonpoint%', '/rdweb%', '/webman%')],
  ['Router & Geräte', like('/boaform%', '/hnap1%', '/gponform%', '/goform%', '%cgi-bin/luci%')],
  ['Server & Entwicklung', like('%phpunit%', '%/_ignition%', '%/_profiler%', '%/telescope%', '%/actuator%', '/solr%', '/jenkins%', '%/manager/html%', '/geoserver%', '/druid%', '/console%', '/api%', '%swagger%', '%cgi-bin%', '%server-status%', '%phpinfo%')],
  ['Backups & Dateien', like('%backup%', '%.sql', '%.zip', '%.tar%', '%.bak', '%config.%', '%/.svn%', '%/.vscode%', '%/.ds_store%')],
  ['Startseite', `path = '/' OR ` + like('/index.%', '/robots.txt', '/sitemap%', '/.well-known%')],
];
export const CATEGORIES = [...RULES.map(r => r[0]), 'Sonstiges'];
export const CATEGORY = `CASE
${RULES.map(([name, cond]) => `  WHEN ${cond} THEN '${name}'`).join('\n')}
  ELSE 'Sonstiges' END`;
