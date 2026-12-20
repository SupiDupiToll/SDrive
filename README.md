<p align="center">
  <img src="docs/sdrive.png" alt="SDrive – verschlüsselte Dateien teilen und speichern" width="100%">
</p>

<h1 align="center">SDrive</h1>

<p align="center">
  <strong>Dateien teilen. Verschlüsselt. Selbst gehostet.</strong><br>
  Eine datenschutzorientierte Alternative zu WeTransfer und Google Drive – mit persönlichem Cloud-Speicher und temporären Transfers.
</p>

<p align="center">
  <a href="https://drive.sdtoll.de"><img alt="Live" src="https://img.shields.io/badge/Live-drive.sdtoll.de-2563eb?style=flat-square"></a>
  <a href="https://github.com/SupiDupiToll/SDrive"><img alt="GitHub" src="https://img.shields.io/badge/GitHub-SupiDupiToll%2FSDrive-181717?style=flat-square&logo=github"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0b0d0e">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Prisma 6" src="https://img.shields.io/badge/Prisma-6-2D3748?style=flat-square&logo=prisma&logoColor=white">
  <img alt="Neon" src="https://img.shields.io/badge/Neon-PostgreSQL-00E599?style=flat-square&logo=neon&logoColor=0b0d0e">
  <img alt="License" src="https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey?style=flat-square">
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#verschluesselung">Verschlüsselung</a> ·
  <a href="#schnellstart">Schnellstart</a> ·
  <a href="#konfiguration">Konfiguration</a> ·
  <a href="#api">API</a> ·
  <a href="#sicherheit">Sicherheit</a>
</p>

---

> **Kurz gesagt:** SDrive kombiniert zwei Dinge, die sonst getrennte Dienste brauchen: einen **öffentlichen Transfer** für schnelles Teilen ohne Konto und einen **persönlichen Drive** mit Ordnern, Vorschauen und feingranularen Freigaben. Dateien werden bereits im Browser verschlüsselt.

**Live:** [drive.sdtoll.de](https://drive.sdtoll.de)

## Features

### Öffentliche Transfers – ohne Konto

- Verschlüsselter, temporärer Dateiversand
- Optional passwortgeschützt
- Cloudflare Turnstile als Bot-Schutz
- Ablaufdatum bis zu **7 Tagen**
- Kein Konto, keine Installation – Link teilen, fertig

### Persönlicher Drive – mit Konto

- Eigene Dateien und Ordner verwalten
- Vorschau für Bilder, Videos, Audio, PDFs, Text/RTF und Office-Dokumente (über den Microsoft Office Online Viewer)
- Feingranulare Freigaben: Benutzerberechtigungen (`VIEWER` / `EDITOR`) oder öffentliche Share-Links
- Speicher-, Datei- und Ordner-Limits pro Benutzer
- Admin-Panel zur Verwaltung von Benutzern und Limits

### Sicherheit & Datenschutz

- **AES-GCM mit 256 Bit** – Verschlüsselung im Browser vor dem Upload
- Große Dateien werden in **512-KB-Chunks** mit eigenem IV pro Chunk verarbeitet („SDC1“-Format)
- Der externe Storage-Anbieter erhält ausschließlich Chiffrate
- **Cloudflare Turnstile** gegen Bot-Missbrauch
- **HMAC-signierte Cookies** für Transfer-Zugriff
- **Zod**-Validierung auf allen API-Endpunkten
- CSRF-Schutz durch `rejectCrossOrigin`-Middleware

## Verschlüsselung

SDrive verschlüsselt Dateien clientseitig, bevor sie den Browser verlassen:

```text
Browser                         SDrive Server                 Storage
  │                                  │                          │
  │  Datei auswählen                 │                          │
  │  AES-256-GCM verschlüsseln       │                          │
  │  in 512-KB-Chunks (SDC1)         │                          │
  ├──────── Chiffrat + Metadaten ───▶│                          │
  │                                  ├──── nur Chiffrat ──────▶│
  │                                  │                          │
  │  autorisierter Download          │                          │
  │◀──────── Chiffrat ───────────────┤◀─────────────────────────┤
  │  im Browser entschlüsseln        │                          │
```

- Jede Datei bekommt einen eigenen Schlüssel und eigene IVs pro Chunk.
- Der Storage-Anbieter (Streamshare) sieht nur verschlüsselte Bytes.
- Die Schlüssel liegen in der SDrive-Datenbank und werden nur für autorisierte Downloads verwendet. Das schützt vor allem den externen Speicher – nicht davor, dass ein kompromittierter SDrive-Server an Schlüssel gelangt.

> **Wichtig:** Die Verschlüsselung schützt Daten auf dem Storage und auf dem Transportweg. Sie ist kein Ersatz für eine gehärtete Server-Instanz, Backups und saubere Zugriffskontrolle.

## Technologie-Stack

| Technologie | Zweck |
| --- | --- |
| [Next.js 16](https://nextjs.org/) (App Router) | Full-Stack-React-Framework |
| [React 19](https://react.dev/) | UI-Bibliothek |
| [TypeScript](https://www.typescriptlang.org/) | Sprache |
| [Prisma 6](https://www.prisma.io/) + [Neon](https://neon.tech/) | ORM & Serverless-PostgreSQL |
| [Stack Auth](https://stack-auth.com/) | Passwortlose Authentifizierung (Passkeys) |
| [Zod 4](https://zod.dev/) | Schema-Validierung |
| [Streamshare](https://streamshare.wireway.ch) | Externer Dateispeicher (WebSocket) |
| [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) | Bot-Schutz |
| [pnpm](https://pnpm.io/) | Package-Manager |

## Voraussetzungen

- [Node.js](https://nodejs.org/) (>= 18)
- [pnpm](https://pnpm.io/installation)
- Eine [Neon](https://neon.tech/)-PostgreSQL-Datenbank
- Ein [Stack Auth](https://stack-auth.com/)-Projekt (kostenlos)
- Optional: Cloudflare-Turnstile-Keys für öffentliche Transfers
- Optional: Streamshare-Zugang für den externen Dateispeicher

## Schnellstart

```bash
# 1. Repository klonen
git clone https://github.com/SupiDupiToll/SDrive.git
cd SDrive

# 2. Abhängigkeiten installieren
pnpm install

# 3. Prisma-Client generieren
pnpm prisma:generate

# 4. Datenbank-Migrationen ausführen
pnpm prisma:migrate

# 5. Entwicklungsserver starten
pnpm dev
```

Die App ist dann unter [http://localhost:3000](http://localhost:3000) erreichbar.

> `pnpm prisma:migrate` ist der Entwicklungsbefehl (`prisma migrate dev`). Für Produktion `pnpm exec prisma migrate deploy` verwenden.

## Konfiguration

Erstelle eine `.env.local`-Datei im Projekt-Root:

```env
# App
APP_URL=http://localhost:3000

# Datenbank (Neon)
DATABASE_URL="postgresql://user:pass@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require"

# Stack Auth (https://app.stack-auth.com)
NEXT_PUBLIC_STACK_PROJECT_ID="your-project-id"
NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY="your-publishable-key"
STACK_SECRET_SERVER_KEY="your-secret-key-32chars-min"

# Admin (optional – kommagetrennte E-Mail-Adressen)
STACK_ADMIN_EMAILS="admin@example.com"

# Cloudflare Turnstile (optional)
NEXT_PUBLIC_TURNSTILE_SITE_KEY="your-turnstile-site-key"
TURNSTILE_SECRET_KEY="your-turnstile-secret-key"

# Verschluesselung der Dateischluessel in der Datenbank (32 Bytes, Base64)
# Erzeugen mit: openssl rand -base64 32
ENCRYPTION_KEY="your-base64-encoded-32-byte-key"
```

Die Dateischluessel in `DriveFile.encryptionKey` und `TransferFile.encryptionKey` werden mit `ENCRYPTION_KEY` per AES-256-GCM verschluesselt gespeichert. Bestehende Klartext-Werte bleiben lesbar und koennen mit `pnpm encrypt-keys` (mit gesetztem `ENCRYPTION_KEY` und `DATABASE_URL`) umgestellt werden. `ENCRYPTION_KEY` verlieren heisst: verschluesselte Dateischluessel sind nicht mehr entschluesselbar.

## Skripte

| Befehl | Beschreibung |
| --- | --- |
| `pnpm dev` | Entwicklungsserver starten |
| `pnpm build` | Produktions-Build erstellen |
| `pnpm start` | Produktionsserver starten |
| `pnpm lint` | ESLint ausführen |
| `pnpm prisma:generate` | Prisma-Client generieren |
| `pnpm prisma:migrate` | Datenbank-Migrationen ausführen |
| `pnpm encrypt-keys` | Bestehende Dateischluessel in der Datenbank verschluesseln |

## Datenbank-Schema (Prisma)

Die Datenbank besteht aus **9 Modellen**:

| Modell | Zweck |
| --- | --- |
| **User** | Lokale Benutzer (synchronisiert mit Stack Auth) |
| **DriveFolder** | Hierarchische Ordner (selbstreferenzierend via `parentId`) |
| **DriveFile** | Datei-Metadaten (Name, Größe, MIME-Typ, verschlüsselter Storage-Key) |
| **UserLimit** | Speicher-/Datei-/Ordner-Limits pro Benutzer |
| **FilePermission** | Benutzer-zu-Datei-Berechtigungen (`VIEWER` / `EDITOR`) |
| **FileShareLink** | Öffentliche Freigabelinks für Dateien (mit Ablaufdatum) |
| **FolderShareLink** | Öffentliche Freigabelinks für Ordner (mit Ablaufdatum) |
| **TransferPackage** | Öffentliche Transfer-Pakete (passwortgeschützt, Ablauf) |
| **TransferFile** | Dateien innerhalb eines Transfer-Pakets |

## Projektstruktur

```text
├── app/                        # Next.js App Router (Pages & API Routes)
│   ├── api/                    # REST-API-Endpunkte
│   ├── d/[token]/              # Direkter Datei-Download
│   ├── share/[token]/          # Geteilte Datei/Ordner anzeigen
│   ├── transfer/               # Transfer erstellen & anzeigen
│   └── ...
├── components/                 # React-Komponenten (Drive-Dashboard, Upload, Player, …)
├── lib/                        # Server- & Client-Bibliotheken
│   ├── file-crypto.ts          # AES-GCM-Verschlüsselung (Browser)
│   ├── file-response.ts        # Entschlüsselung & Response-Streaming (Server)
│   ├── streamshare.ts          # Streamshare-Integration (Server)
│   ├── streamshare-client.ts   # Streamshare-Upload (Client, WebSocket)
│   ├── transfer.ts             # Transfer-Logik
│   ├── drive.ts                # Drive-Logik
│   └── ...
├── prisma/
│   └── schema.prisma           # Datenbankschema
├── stack/                      # Stack Auth Konfiguration
└── public/                     # Statische Assets
```

## Sicherheit

- **AES-GCM-256-Verschlüsselung** im Browser vor dem Hochladen
- **Chunked Encryption** („SDC1“-Format) für große Dateien mit eigenem IV pro Chunk
- **Cross-Origin-Opener-Policy: same-origin** auf allen Routen
- **HMAC-signierte Cookies** für Transfer-Zugriff
- **Cloudflare Turnstile** gegen Bot-Missbrauch
- **Admin-Guards** via `requireAdmin()`
- **Timing-sicherer Passwortvergleich** für Transfer-Passwörter
- **Eingabevalidierung** mit Zod auf allen API-Endpunkten
- **CSRF-Schutz** durch `rejectCrossOrigin`-Middleware

### Verantwortung beim Betrieb

- Stack-Auth-, Turnstile- und Storage-Secrets niemals im Client bündeln.
- Regelmäßige Backups von Datenbank und Storage konfigurieren.
- Limits pro Benutzer bewusst setzen (`UserLimit`), damit ein Konto den Speicher nicht volllaufen lässt.
- Öffentliche Transfers sind zeitlich begrenzt – abgelaufene Pakete sollten regelmäßig aufgeräumt werden.

## API

| Methode | Route | Beschreibung |
| --- | --- | --- |
| `GET` | `/api/drive` | Eigene Dateien, Ordner, Speicherplatz & Limits |
| `GET/POST` | `/api/files` | Zugreifbare Dateien auflisten, neue Datei anlegen |
| `GET/PUT/PATCH/DELETE` | `/api/files/[id]` | Datei abrufen/aktualisieren/löschen |
| `GET` | `/api/files/[id]/download` | Datei herunterladen (serverseitig entschlüsselt) |
| `GET` | `/api/files/[id]/stream-config` | Streaming-Konfiguration für Video/Audio |
| `POST` | `/api/files/[id]/share` | Freigabelink oder Berechtigung erstellen |
| `POST` | `/api/folders` | Ordner erstellen |
| `DELETE` | `/api/folders/[id]` | Leeren Ordner löschen |
| `POST` | `/api/transfers` | Transfer-Paket erstellen (mit Turnstile) |
| `POST` | `/api/transfers/[token]/unlock` | Passwortgeschütztes Transfer-Paket entsperren |
| `GET` | `/api/admin/dashboard` | Admin-Übersicht |
| `GET/PATCH` | `/api/admin/limits` | Benutzer-Limits verwalten |

## Lizenz

[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/legalcode.en)
