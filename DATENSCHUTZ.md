# Entwurf für den Datenschutzhinweis (bitte prüfen und ergänzen)

**Honeypot zur Erkennung von Angriffen.** Wir betreiben Köder-Adressen, die für reguläre Besucher nicht
bestimmt sind. Bei einem Zugriff speichern wir Zeitpunkt, IP-Adresse, daraus abgeleitet Land und Netzbetreiber,
HTTP-Methode und aufgerufenen Pfad. Eingegebene Daten, Query-Parameter und User-Agent speichern wir nicht.
Der User-Agent wird nur darauf geprüft, ob er zu einem bekannten Forschungsscanner gehört; gespeichert wird in diesem Fall allein dessen Name.
Zusätzlich wird aus dem User-Agent eine grobe Werkzeugklasse abgeleitet (etwa curl, Python, Go, Browser-Kennung)
und nur diese gespeichert.

**Zweck und Rechtsgrundlage:** IT-Sicherheit und Analyse von Angriffen, Art. 6 Abs. 1 lit. f DSGVO.

**Speicherdauer:** Die vollständige IP-Adresse wird nach 30 Tagen gelöscht. Danach bleibt das gekürzte Netz.

**Veröffentlichung:** Ein Dashboard zeigt Statistiken, gekürzte Netze, aufgerufene Pfade und die letzten Zugriffe mit Zeitpunkt.

**Empfänger (nur wenn aktiviert):** IP-Adressen mit wiederholten Angriffsmustern melden wir an AbuseIPDB
(Anbieter in den USA). [Grundlage der Drittlandübermittlung prüfen und ergänzen]

**Rechte:** [Verweis auf Verantwortlichen, Betroffenenrechte, Widerspruch, Aufsichtsbehörde]
Server-Logs des Webservers: [Speicherdauer eintragen]

**Interne Blockliste (nur wenn genutzt):** Aus den Köder-Zugriffen der letzten 30 Tage entsteht täglich eine Liste auffälliger IP-Adressen zum Sperren in Firewalls betreuter Kunden (Art. 6 Abs. 1 lit. f, Abwehr von Angriffen). Vor der Weitergabe die Empfänger im Verarbeitungsverzeichnis ergänzen und auf den Firewalls eine Ablauffrist für die Einträge setzen. Der Abgleich mit Kunden-IPs (`kunden.txt`) dient dem Erkennen kompromittierter Systeme beim Kunden.
