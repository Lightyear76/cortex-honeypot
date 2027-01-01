# CORTEX Honeypot

[Deutsche Version](README.md)

Decoy pages with a tarpit and a live dashboard that shows who is knocking on your server.
Node.js 24, SQLite, Docker Compose. Developed by dynamIT.

![Dashboard with globe, 24-hour radar and terminal view](docs/screenshot.png)

*Dashboard with sample data.*

## Features

- Decoy paths that keep bots waiting (tarpit)
- Live dashboard in German and English: globe, terminal view, 24-hour radar, timelines
- Categories, known research scanners, path-to-CVE mapping
- Reports, weekly mail, CSV export and an internal blocklist
- Privacy by design: the dashboard shows shortened networks only, full IP addresses are deleted after 30 days, submitted data and query strings are not stored

## Quick start

You need a Linux server with a public IP, Docker Compose, two subdomains with TLS and a reverse proxy.
Copy `.env.example` to `.env`, adjust it and run:

    docker compose up -d --build

The decoy listens on `127.0.0.1:8081`, the dashboard on `127.0.0.1:8082`.
The reverse proxy must always set `X-Real-IP`. Full instructions: [INSTALL.en.md](INSTALL.en.md)

## Disclaimer

Use at your own risk, without warranty, and only on systems you own or are authorised to operate.
Check the legal requirements for logging IP addresses in your country.

## License and brand

Copyright (C) 2026-2027 dynamIT. Code licensed under the [GNU AGPL v3](LICENSE).
If you run a modified version as a network service, you must offer its source code to its users.
The name "CORTEX by dynamIT" and the logo are **not** part of the license.
Unmodified installations may display them; modified versions must replace both.
