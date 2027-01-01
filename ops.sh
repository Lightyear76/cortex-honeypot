#!/bin/sh
# Aufruf: ./ops.sh daily|woche|check|backup|abuse|geoip|testmail|kunden|blockliste|install
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
cd "$(dirname "$0")" || exit 1
val() { sed -n "s/^$1=//p" .env | tail -n1; }
run() { docker compose exec -T "$@"; }
mail_out() { # Betreff, Text von stdin
  to=$(val REPORT_TO); [ -n "$to" ] || { echo "REPORT_TO fehlt in .env" >&2; return 1; }
  from=$(val REPORT_FROM)
  { echo "To: $to"; [ -n "$from" ] && echo "From: $from"; echo "Subject: [Honeypot] $1"
    echo "Content-Type: text/plain; charset=utf-8"; echo; cat; } | /usr/sbin/sendmail -t
}
STATE=/var/lib/cortex-honeypot; mkdir -p $STATE
kunden() { [ -f kunden.txt ] && tr -d '\r' < kunden.txt; }
# Eigene und Kunden-IPs werden nie gemeldet oder geblockt
ausnahmen() { echo "$(val ABUSEIPDB_EXCLUDE),$(kunden | grep -v '^#' | cut -s -d';' -f2 | tr -d ' ' | tr '\n' ',')"; }

case "$1" in
daily)
  body=$(run dash node src/report.js) || body="Bericht konnte nicht erstellt werden."
  echo "$body" | mail_out "Tagesbericht $(date +%d.%m.%Y)" ;;
woche)
  body=$(run dash node src/weekly.js) || body="Wochenmail konnte nicht erstellt werden."
  echo "$body" | mail_out "Wochenbericht $(date +%d.%m.%Y)" ;;
check)
  err=""
  for u in "http://127.0.0.1:$(val TRAP_PORT)/robots.txt" "http://127.0.0.1:$(val DASH_PORT)/api/stats" $(val CHECK_URLS); do
    curl -fsS -m 10 -o /dev/null "$u" 2>/dev/null || err="$err
$u"
  done
  # Mail nur, wenn sich der Zustand aendert
  if [ -n "$err" ] && [ ! -f $STATE/down ]; then
    echo "Nicht erreichbar:$err" | mail_out "AUSFALL" && touch $STATE/down
  elif [ -z "$err" ] && [ -f $STATE/down ]; then
    echo "Alle Dienste antworten wieder." | mail_out "wieder erreichbar" && rm $STATE/down
  fi
  n=$(run dash node src/report.js --hour 2>/dev/null); limit=$(val SPIKE_PER_HOUR)
  if [ -n "$n" ] && [ "$n" -ge "${limit:-500}" ] && [ -z "$(find $STATE/spike -mmin -360 2>/dev/null)" ]; then
    echo "$n Zugriffe in der letzten Stunde." | mail_out "Ungewöhnliche Spitze" && touch $STATE/spike
  fi ;;
backup)
  dir=/var/backups/cortex-honeypot; mkdir -p $dir; chmod 700 $dir
  run trap node src/backup.js && docker compose cp trap:/data/backup.db "$dir/hits-$(date +%F).db" \
    && find $dir -name 'hits-*.db' -mtime +14 -delete \
    || { echo "Backup fehlgeschlagen auf $(hostname)" | mail_out "Backup FEHLER"; exit 1; } ;;
abuse) run -e ABUSEIPDB_EXCLUDE="$(ausnahmen)" trap node src/abuse.js $2 ;;
kunden)
  [ -f kunden.txt ] || exit 0
  found=$(kunden | run trap node src/intel.js customers) || exit 1
  [ -z "$found" ] || { echo "$found"; echo "$found" | mail_out "KUNDEN-IP im Honeypot"; } ;;
blockliste)
  dir=/var/backups/cortex-honeypot; mkdir -p $dir; chmod 700 $dir
  kunden | run -e ABUSEIPDB_EXCLUDE="$(val ABUSEIPDB_EXCLUDE)" -e BLOCK_MIN="$(val BLOCK_MIN)" trap node src/intel.js blocklist > $dir/blocklist.tmp && mv $dir/blocklist.tmp $dir/blocklist.txt \
    && echo "$(wc -l < $dir/blocklist.txt) Adressen in $dir/blocklist.txt" ;;
geoip) docker compose run --rm trap node scripts/geoip.js ;;
testmail) echo "Testmail vom Honeypot." | mail_out "Test" && echo "versendet" ;;
install)
  d=$(pwd)
  cat > /etc/cron.d/cortex-honeypot <<CRON
*/5 * * * * root $d/ops.sh check >/dev/null
17 * * * * root $d/ops.sh abuse >/dev/null
27 * * * * root $d/ops.sh kunden >/dev/null
15 7 * * 1 root $d/ops.sh woche >/dev/null
45 2 * * * root $d/ops.sh blockliste >/dev/null
30 2 * * * root $d/ops.sh backup >/dev/null
0 7 * * * root $d/ops.sh daily >/dev/null
40 3 3 * * root $d/ops.sh geoip >/dev/null
CRON
  chmod 644 /etc/cron.d/cortex-honeypot; echo "Zeitplan eingerichtet" ;;
*) sed -n 2p "$0" ;;
esac
