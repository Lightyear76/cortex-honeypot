# Installation

[English version](INSTALL.en.md)

## Voraussetzungen
- Linux-Server (VPS oder VM) mit öffentlicher IP, ca. 1 GB freiem RAM
- Docker mit Compose-Plugin, Git, curl
- Zwei Subdomains mit TLS, z. B. `portal.example.de` (Köder) und `status.example.de` (Dashboard)
- Reverse Proxy (nginx oder Plesk)
- Optional für Mails: ein funktionierendes `/usr/sbin/sendmail`

Der Honeypot sollte nicht auf einem Server mit sensiblen Daten laufen.

## 1. Herunterladen und starten
    sudo git clone https://github.com/Lightyear76/cortex-honeypot.git /opt/cortex-honeypot
    cd /opt/cortex-honeypot
    sudo cp .env.example .env && sudo chmod 600 .env
    sudo nano .env                      # mindestens IMPRINT_URL, PRIVACY_URL, HOME_LAT/LON
    ss -ltn | grep -E ':808[12] '       # keine Ausgabe = Ports frei
    sudo docker compose build
    sudo docker compose run --rm trap node scripts/geoip.js
    sudo docker compose up -d

Beide Dienste lauschen nur auf 127.0.0.1 und sind erst über den Reverse Proxy erreichbar.

## 2a. Reverse Proxy mit Plesk
Je Subdomain: Zertifikat ausstellen, HTTPS-Umleitung aktivieren, **Proxy mode** ausschalten und unter
"Additional nginx directives" eintragen (Köder: Port 8081, Dashboard: Port 8082):

    location ~ ^/ {
        proxy_pass http://127.0.0.1:8081;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_buffering off;
    }

## 2b. Reverse Proxy mit nginx ohne Plesk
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

Für das Dashboard denselben Block mit dessen Namen und Port 8082.

**Wichtig:** `X-Real-IP` muss immer vom Proxy gesetzt werden, sonst lassen sich Absenderadressen fälschen.
Auf der Köder-Domain eine Web Application Firewall abschalten, sonst erreichen die Bots den Köder nicht.

## 3. Testen
    curl -N https://portal.example.de/.env     # tropft ca. 20 Sekunden
Nach spätestens 30 Sekunden steht der Zugriff im Dashboard.

## 4. Wartung und Mails einrichten
    sudo ./ops.sh testmail      # prüft den Mailversand (REPORT_TO in .env)
    sudo ./ops.sh install       # Cron: Prüfung, Backup, Berichte, Blockliste, GeoIP

Backups liegen unter `/var/backups/cortex-honeypot`.

## 5. Bestehende Websites als zusätzliche Köder (optional)
Auf dem Webserver nur Pfade weiterleiten, die die Website **nicht** benutzt:

    location ~* (/\.env|/\.git/|/\.aws/) {
        proxy_pass https://portal.example.de;
        proxy_set_header Host portal.example.de;
        proxy_ssl_server_name on;
        proxy_ssl_name portal.example.de;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_buffering off;
    }

Auf der Köder-Domain **oberhalb** ihrer `location` die IP dieses Webservers als vertrauenswürdig eintragen:

    set_real_ip_from 192.0.2.10;
    real_ip_header X-Forwarded-For;

## Aktualisieren
    cd /opt/cortex-honeypot && sudo git pull && sudo docker compose up -d --build

## Entfernen
    sudo rm -f /etc/cron.d/cortex-honeypot
    sudo docker compose down -v      # löscht auch die gesammelten Daten

## Vor dem Livegang: Recht und Datenschutz
- `DATENSCHUTZ.md` ist nur ein Entwurf. Prüfen, ergänzen und veröffentlichen.
- Impressum und Datenschutzhinweis verlinken, Verfahren ins Verarbeitungsverzeichnis aufnehmen.
- Webserver-Logs speichern volle IP-Adressen: Aufbewahrung begrenzen.
- AbuseIPDB und die Weitergabe von Blocklisten erst nach Prüfung aktivieren.
