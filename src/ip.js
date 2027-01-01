import { isIPv4, isIPv6 } from 'node:net';

export function cleanIp(ip = '') {
  ip = ip.trim();
  if (ip.startsWith('::ffff:') && isIPv4(ip.slice(7))) return ip.slice(7);
  return isIPv4(ip) || isIPv6(ip) ? ip : '';
}

export function maskIp(ip) {
  if (isIPv4(ip)) return ip.split('.').slice(0, 3).join('.') + '.***';
  if (!isIPv6(ip)) return 'unbekannt';
  const [head, tail = ''] = ip.split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const full = ip.includes('::') ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  return full.slice(0, 3).map(x => parseInt(x || '0', 16).toString(16)).join(':') + '::/48';
}
