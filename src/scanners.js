// Forschungs- und Suchdienste, die das Internet dauernd abscannen.
// Vom User-Agent wird nur der erkannte Name gespeichert. Ein User-Agent laesst sich faelschen.
const UA = [
  [/censysinspect/i, 'Censys'], [/expanse|palo ?alto networks/i, 'Palo Alto Expanse'], [/internet-?measurement/i, 'Internet Measurement'],
  [/shadowserver/i, 'Shadowserver'], [/leakix|l9explore|l9tcpid/i, 'LeakIX'], [/onyphe/i, 'ONYPHE'], [/shodan/i, 'Shodan'],
];
export const uaScanner = ua => UA.find(([re]) => re.test(String(ua ?? '')))?.[1] ?? null;

// Womit der Zugriff gemacht wurde. Auch hier wird nur die Einordnung gespeichert, nie der User-Agent selbst.
const TOOLS = [
  [/zgrab/i, 'zgrab'], [/masscan/i, 'masscan'], [/nmap/i, 'Nmap'], [/nuclei/i, 'Nuclei'], [/curl\//i, 'curl'], [/wget/i, 'Wget'],
  [/python|aiohttp|urllib|httpx/i, 'Python'], [/go-http-client|fasthttp/i, 'Go'], [/java\/|okhttp|apache-httpclient/i, 'Java'],
  [/libwww|perl/i, 'Perl'], [/powershell/i, 'PowerShell'], [/^mozilla\//i, 'Browser-Kennung'],
];
export const uaTool = ua => (ua ? TOOLS.find(([re]) => re.test(String(ua).slice(0, 300)))?.[1] ?? 'sonstiges Programm' : 'ohne Kennung');

// Zusaetzlich der Netzbetreiber, das greift auch fuer alte Eintraege
export const SCANNER = `COALESCE(scanner, CASE
  WHEN lower(org) LIKE '%censys%' THEN 'Censys'
  WHEN lower(org) LIKE '%shodan%' THEN 'Shodan'
  WHEN lower(org) LIKE '%onyphe%' THEN 'ONYPHE'
  WHEN lower(org) LIKE '%shadowserver%' THEN 'Shadowserver'
  WHEN lower(org) LIKE '%binaryedge%' THEN 'BinaryEdge'
  WHEN lower(org) LIKE '%internet-measurement%' OR lower(org) LIKE '%driftnet%' THEN 'Internet Measurement'
END)`;
