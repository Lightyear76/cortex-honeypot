// Pfad -> Produkt und bekannte Luecken. Ein Aufruf zeigt Interesse am Produkt, nicht dass die Luecke genutzt wurde.
const RULES = [
  [/^\/(owa|ecp|autodiscover)(\/|$)/, 'Microsoft Exchange', ['CVE-2021-26855', 'CVE-2021-34473']],
  [/^\/remote\/(login|logincheck|fgt_lang)/, 'Fortinet SSL-VPN', ['CVE-2018-13379', 'CVE-2023-27997']],
  [/^\/global-protect\//, 'Palo Alto GlobalProtect', ['CVE-2024-3400']],
  [/^\/(vpns?\/|logon\/logonpoint)/, 'Citrix NetScaler', ['CVE-2019-19781', 'CVE-2023-4966']],
  [/eval-stdin\.php$/, 'PHPUnit', ['CVE-2017-9841']],
  [/^\/_ignition\//, 'Laravel Ignition', ['CVE-2021-3129']],
  [/^\/actuator\/gateway/, 'Spring Cloud Gateway', ['CVE-2022-22947']],
  [/^\/cgi-bin\/luci\/;stok=/, 'TP-Link Archer', ['CVE-2023-1389']],
  [/^\/cgi-bin\/\.(%2e|\.)\//, 'Apache HTTP Server 2.4.49', ['CVE-2021-41773']],
  [/^\/console\/(css|images)\/%252e/, 'Oracle WebLogic', ['CVE-2020-14882']],
];
// rows: [{path, n}] -> je Produkt Treffer und Beispielpfad
export function cveHits(rows) {
  const found = new Map();
  for (const { path, n } of rows) {
    const rule = RULES.find(([re]) => re.test(String(path).toLowerCase()));
    if (!rule) continue;
    const e = found.get(rule[1]) ?? found.set(rule[1], { product: rule[1], cves: rule[2], n: 0, path }).get(rule[1]);
    e.n += n;
  }
  return [...found.values()].sort((a, b) => b.n - a.n);
}
