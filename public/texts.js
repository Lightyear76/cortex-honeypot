// Erklaertexte je Angriffsziel: [Was der Bot will, Schutz]
window.TEXTS = {
  de: {
    'Zugangsdaten': ['Der Bot sucht vergessene Konfigurationsdateien wie .env, in denen Passwörter und API-Schlüssel stehen.', 'Solche Dateien nie ins Web-Verzeichnis legen, den Zugriff auf Punkt-Dateien sperren und gefundene Schlüssel sofort erneuern.'],
    'Git-Repository': ['Der Bot sucht ein offen liegendes .git-Verzeichnis. Damit lässt sich oft der Quellcode samt Historie herunterladen.', 'Nur fertige Dateien veröffentlichen und den Zugriff auf .git im Webserver sperren.'],
    'phpMyAdmin': ['Der Bot sucht eine erreichbare Datenbankverwaltung, um Passwörter durchzuprobieren.', 'Nicht öffentlich anbieten, nur über VPN oder feste IPs, mit starken Kennwörtern.'],
    'WordPress': ['Der Bot sucht Login- und Installationsseiten von WordPress, um Passwörter zu raten oder eine halbfertige Installation zu übernehmen.', 'Updates einspielen, Zwei-Faktor-Anmeldung aktivieren, Anmeldeversuche begrenzen und alte Installationen entfernen.'],
    'Webmail, VPN, NAS': ['Der Bot sucht Anmeldeseiten für Fernzugriff, Mail oder Netzwerkspeicher. Ein Treffer öffnet oft den Weg ins Firmennetz.', 'Mehrfaktor-Anmeldung, zeitnahe Updates und nur das veröffentlichen, was wirklich von außen nötig ist.'],
    'Router & Geräte': ['Der Bot sucht Verwaltungsseiten von Routern und vernetzten Geräten, um sie zu übernehmen, oft für Botnetze.', 'Verwaltung nie aus dem Internet erreichbar machen, Standardkennwörter ändern und Firmware aktuell halten.'],
    'Server & Entwicklung': ['Der Bot sucht offen erreichbare Werkzeuge für Entwicklung und Betrieb, etwa Jenkins, Solr oder Debug-Seiten.', 'Solche Werkzeuge nicht öffentlich betreiben, Debug-Funktionen im Produktivbetrieb abschalten und Updates einspielen.'],
    'Backups & Dateien': ['Der Bot sucht liegen gebliebene Sicherungen, Datenbank-Abzüge und Konfigurationsdateien.', 'Sicherungen außerhalb des Web-Verzeichnisses speichern und Reste nach Wartungsarbeiten entfernen.'],
    'Startseite': ['Der Bot prüft nur, ob der Server antwortet und was darauf läuft. Meist folgt später eine gezielte Suche.', 'Unnötige Dienste abschalten und keine Versionsnummern preisgeben.'],
    'Sonstiges': ['Allgemeine Erkundung: Der Bot prüft, ob hier etwas antwortet und welche Software läuft.', 'Unnötige Dienste abschalten und möglichst wenig über die eingesetzte Software verraten.'],
  },
  en: {
    'Zugangsdaten': ['The bot looks for forgotten configuration files such as .env that hold passwords and API keys.', 'Never place such files in the web root, block access to dot files and rotate any exposed keys at once.'],
    'Git-Repository': ['The bot looks for an exposed .git folder, which often allows downloading the source code and its history.', 'Deploy only built files and block .git in the web server.'],
    'phpMyAdmin': ['The bot looks for a reachable database admin tool to try passwords.', 'Do not expose it publicly; allow VPN or fixed IPs only and use strong passwords.'],
    'WordPress': ['The bot looks for WordPress login and setup pages to guess passwords or take over an unfinished installation.', 'Install updates, enable two-factor login, limit login attempts and remove old installations.'],
    'Webmail, VPN, NAS': ['The bot looks for remote access, mail or storage logins. A success often opens the company network.', 'Use multi-factor authentication, patch quickly and publish only what is really needed.'],
    'Router & Geräte': ['The bot looks for admin pages of routers and connected devices to take them over, often for botnets.', 'Never expose device administration to the internet, change default passwords and keep firmware current.'],
    'Server & Entwicklung': ['The bot looks for exposed development and operations tools such as Jenkins, Solr or debug pages.', 'Do not run these publicly, disable debug features in production and install updates.'],
    'Backups & Dateien': ['The bot looks for forgotten backups, database dumps and configuration files.', 'Keep backups outside the web root and remove leftovers after maintenance.'],
    'Startseite': ['The bot only checks whether the server answers and what runs on it. A targeted search often follows.', 'Switch off unneeded services and do not reveal version numbers.'],
    'Sonstiges': ['General reconnaissance: the bot checks what answers here and which software is running.', 'Switch off unneeded services and reveal as little as possible about your software.'],
  },
};
