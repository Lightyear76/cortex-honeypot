# CORTEX Honeypot

[English version](README.en.md)

Köderseiten mit Tarpit und ein Live-Dashboard mit Globus, Terminalansicht, Radar, Berichten und Blockliste.
Node.js 24, SQLite, Docker Compose. Entwickelt von dynamIT.

- [Installationsanleitung](INSTALL.md)
- [Datenschutz-Entwurf](DATENSCHUTZ.md)
- [Verwendete Komponenten](THIRD-PARTY.md)

> Betrieb auf eigene Verantwortung, ohne Gewähr. Nur auf eigenen Systemen einsetzen.

![Dashboard mit Globus, 24-Stunden-Radar und Terminal-Ansicht](docs/screenshot.png)

*Dashboard mit Beispieldaten.*

## Kunden-Abgleich, Blockliste, Bericht

- **Kunden-IPs:** `kunden.example.txt` nach `kunden.txt` kopieren (`Name;IP oder Netz`, `chmod 600`). `./ops.sh kunden` prüft die letzten 24 Stunden und mailt neue Treffer (je Kunde und IP höchstens einmal täglich). Die Datei bleibt außerhalb von Git und Image.
- **Blockliste (nur intern):** `./ops.sh blockliste` schreibt `/var/backups/cortex-honeypot/blocklist.txt`: IPs mit mindestens `BLOCK_MIN` (5) Köder-Zugriffen in den letzten 30 Tagen, ohne private, eigene (`ABUSEIPDB_EXCLUDE`) und Kunden-IPs. Vor dem Einspielen in Firewalls stichprobenartig prüfen.
- **Monatsbericht:** `https://<dashboard>/report`, „Als PDF speichern“ nutzt den Druckdialog des Browsers.
- **Kachel im Portal:** liefert `/api/summary` (nur Summen).
- Nach dem Update einmal `./ops.sh install` ausführen (neue Cron-Einträge).

## Weitere Ansichten

Neu heute (erstmals in 24 h gesehen), Kampagnen (mindestens zwei Netze mit denselben drei oder mehr Pfaden in gleicher Reihenfolge, 7 Tage), 24-h-Radar (Winkel = Uhrzeit, Ring = Ziel), Jahreskalender, Tarpit-Wartezimmer und ein Wochenbild (PNG, ohne Netze). Daten: `/api/insights`. Diese Karten folgen nicht dem Zeitraum- und Länderfilter.

## Scanner, Schwachstellen, Wochenmail, CSV

- Bekannte Scanner werden an Netzbetreiber oder User-Agent erkannt (gespeichert wird nur der Name, User-Agent-Erkennung erst ab diesem Stand).
- Die Pfad-zu-CVE-Zuordnung steht in `src/cves.js`.
- `./ops.sh woche` verschickt die Wochenmail; per Cron montags 07:15 (einmal `./ops.sh install` ausführen).
- `/export.csv`: Tageswerte.

## Lizenz und Marke

Copyright (C) 2026-2027 dynamIT. Der Code steht unter der [GNU AGPL v3](LICENSE).
Wer eine veränderte Version als Dienst im Netz betreibt, muss deren Quelltext den Nutzern anbieten.
Den Link "Quellcode" im Seitenfuß dafür über `SOURCE_URL` in `.env` auf die eigene Version setzen.

Der Name "CORTEX by dynamIT" und das Logo (`public/logo-mark.png`) sind **nicht** Teil der Lizenz.
Unveränderte Installationen dürfen sie anzeigen; veränderte Versionen müssen Namen und Logo ersetzen.
