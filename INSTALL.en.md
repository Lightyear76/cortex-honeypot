# Installation

[Deutsche Version](INSTALL.md)

## Requirements
- Linux server (VPS or VM) with a public IP and about 1 GB of free RAM
- Docker with the Compose plugin, Git, curl
- Two subdomains with TLS, e.g. `portal.example.de` (decoy) and `status.example.de` (dashboard)
- Reverse proxy (nginx or Plesk)
- Optional for mail: a working `/usr/sbin/sendmail`

Do not run the honeypot on a server that holds sensitive data.

## 1. Download and start
    sudo git clone https://github.com/Lightyear76/cortex-honeypot.git /opt/cortex-honeypot
    cd /opt/cortex-honeypot
    sudo cp .env.example .env && sudo chmod 600 .env
    sudo nano .env                      # at least IMPRINT_URL, PRIVACY_URL, HOME_LAT/LON
    ss -ltn | grep -E ':808[12] '       # no output = ports are free
    sudo docker compose build
    sudo docker compose run --rm trap node scripts/geoip.js
    sudo docker compose up -d

Both services listen on 127.0.0.1 only and are reachable through the reverse proxy.

The comments in `.env.example` are German. The main settings:

| Setting | Meaning |
|---|---|
| `TARPIT_SECONDS` | how long a bot is kept waiting |
| `RETENTION_DAYS` | days until full IP addresses are deleted |
| `HOME_LAT`, `HOME_LON` | target of the lines on the globe (keep it imprecise) |
| `IMPRINT_URL`, `PRIVACY_URL` | footer links to your legal notice and privacy policy |
| `SOURCE_URL` | source code of your version (AGPL), empty = original project |
| `REPORT_TO`, `REPORT_FROM` | mail addresses for reports and alerts |
| `ABUSEIPDB_ENABLED`, `ABUSEIPDB_KEY` | optional reporting to AbuseIPDB (sends IP addresses to the USA) |
| `ABUSEIPDB_EXCLUDE` | your own IPs, never reported or blocked (comma separated) |
| `BLOCK_MIN` | hits needed before an IP goes on the blocklist |
| `CANARY_AWS_ID`, `CANARY_AWS_SECRET` | optional canary keys for the decoy files |

## 2a. Reverse proxy with Plesk
For each subdomain: issue a certificate, enable the HTTPS redirect, turn **Proxy mode** off and add this under
"Additional nginx directives" (decoy: port 8081, dashboard: port 8082):

    location ~ ^/ {
        proxy_pass http://127.0.0.1:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_buffering off;
    }

## 2b. Reverse proxy with nginx without Plesk
    server {
        listen 443 ssl;
        server_name portal.example.de;
        ssl_certificate     /etc/letsencrypt/live/portal.example.de/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/portal.example.de/privkey.pem;
        location / {
            proxy_pass http://127.0.0.1:8081;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_buffering off;
        }
    }

Use the same block for the dashboard with its own name and port 8082.

**Important:** the proxy must always set `X-Real-IP`, otherwise sender addresses can be forged.
Turn off any web application firewall on the decoy domain, or the bots never reach the decoy.

## 3. Test
    curl -N https://portal.example.de/.env     # drips for about 20 seconds

The hit shows up in the dashboard within 30 seconds.

## 4. Maintenance and mail
    sudo ./ops.sh testmail      # checks mail delivery (REPORT_TO in .env)
    sudo ./ops.sh install       # cron: health check, backup, reports, blocklist, GeoIP

Backups are stored in `/var/backups/cortex-honeypot`. Command names and mails are German
(`woche` = weekly report, `kunden` = customer IP check, `blockliste` = blocklist).

## 5. Existing websites as additional decoys (optional)
On the web server, forward only paths that the website does **not** use:

    location ~* (/\.env|/\.git/|/\.aws/) {
        proxy_pass https://portal.example.de;
        proxy_set_header Host portal.example.de;
        proxy_ssl_server_name on;
        proxy_ssl_name portal.example.de;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_buffering off;
    }

On the decoy domain, trust the IP of that web server **above** its `location` block:

    set_real_ip_from 192.0.2.10;
    real_ip_header X-Forwarded-For;

## Update
    cd /opt/cortex-honeypot && sudo git pull && sudo docker compose up -d --build

## Remove
    sudo rm -f /etc/cron.d/cortex-honeypot
    sudo docker compose down -v      # also deletes the collected data

## Before going live: legal and privacy
- `DATENSCHUTZ.md` is only a German draft of a privacy notice. Review, complete and publish your own.
- Link your legal notice and privacy notice, and add the processing to your records of processing activities.
- Web server logs store full IP addresses: limit how long you keep them.
- Enable AbuseIPDB and sharing of blocklists only after a legal review.
