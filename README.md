# SDrive – Self-Hosted File-Sharing & Cloud-Speicher

**SDrive** (ehemals Drive Hub) ist eine datenschutzorientierte, selbst-gehostete Webanwendung zum sicheren Dateien teilen und persönlichen Cloud-Speicher – eine verschlüsselte Alternative zu WeTransfer & Google Drive.

> **Live unter:** [drive.sdtoll.de](https://drive.sdtoll.de)

---

## Features

### 📤 Öffentliche Transfers (kein Konto nötig)
- Verschlüsselter, temporärer Dateiversand
- Optional passwortgeschützt
- Cloudflare Turnstile Bot-Schutz
- Ablaufdatum bis zu 7 Tagen

### ☁️ Persönlicher Drive (mit Konto)
- Eigene Dateien & Ordner verwalten
- Vorschau für Bilder, Videos, Audio, PDFs, Text/RTF und Office-Dokumente (via Microsoft Office Online Viewer)
- Feingranulare Freigaben: Benutzerberechtigungen oder öffentliche Share-Links
- Admin-Panel zur Verwaltung

### 🔒 Ende-zu-Ende-Verschlüsselung
- Dateien werden **im Browser** mit AES-GCM (256 Bit) verschlüsselt, bevor sie hochgeladen werden
- Der Server hat **niemals Zugriff** auf unverschlüsselte Inhalte
- Große Dateien werden in 512-KB-Chunks mit eigenem IV pro Chunk verarbeitet ("SDC1"-Format)

### 💰 Monetarisierung
- Monetag-Werbeeinblendungen (Popunder, Vignetten)
- Click-Through-Ad-Gate vor dem Hochladen

---

## Technologie-Stack

| Technologie | Zweck |
|---|---|
| [Next.js 16](https://nextjs.org/) (App Router) | Full-Stack React-Framework |
| [React 19](https://react.dev/) | UI-Bibliothek |
| [TypeScript](https://www.typescriptlang.org/) | Sprache |
| [Prisma 6](https://www.prisma.io/) + [Neon](https://neon.tech/) | ORM & Serverless-PostgreSQL |
| [Stack Auth](https://stack-auth.com/) | Passwortlose Authentifizierung (Passkeys) |
| [Zod 4](https://zod.dev/) | Schema-Validierung |
| [Streamshare](https://streamshare.wireway.ch) | Externer Dateispeicher (WebSocket) |
| [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) | Bot-Schutz |
| [pnpm](https://pnpm.io/) | Package-Manager |

---

## Voraussetzungen

- [Node.js](https://nodejs.org/) (>= 18)
- [pnpm](https://pnpm.io/installation)
- Eine [Neon](https://neon.tech/)-PostgreSQL-Datenbank
- Ein [Stack Auth](https://stack-auth.com/)-Projekt (kostenlos)

---

## Installation & Setup

```bash
# 1. Repository klonen
git clone <repo-url>
cd drive-hub-tg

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

---

## Umgebungsvariablen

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
```

---

## Skripte

| Befehl | Beschreibung |
|---|---|
| `pnpm dev` | Entwicklungsserver starten |
| `pnpm build` | Produktions-Build erstellen |
| `pnpm start` | Produktionsserver starten |
| `pnpm lint` | ESLint ausführen |
| `pnpm prisma:generate` | Prisma-Client generieren |
| `pnpm prisma:migrate` | Datenbank-Migrationen ausführen |

---

## Datenbank-Schema (Prisma)

Die Datenbank besteht aus 8 Modellen:

- **User** – Lokale Benutzer (synchronisiert mit Stack Auth)
- **DriveFolder** – Hierarchische Ordner (selbstreferenzierend via `parentId`)
- **DriveFile** – Datei-Metadaten (Name, Größe, MIME-Typ, verschlüsselter Storage-Key)
- **UserLimit** – Speicher-/Datei-/Ordner-Limits pro Benutzer
- **FilePermission** – Benutzer-zu-Datei Berechtigungen (VIEWER / EDITOR)
- **FileShareLink** / **FolderShareLink** – Öffentliche Freigabelinks (mit Ablaufdatum)
- **TransferPackage** – Öffentliche Transfer-Pakete (passwortgeschützt, Ablauf)
- **TransferFile** – Dateien innerhalb eines Transfer-Pakets

---

## Projektstruktur

```
├── app/                    # Next.js App Router (Pages & API Routes)
│   ├── api/                # REST-API-Endpunkte
│   ├── d/[token]/          # Direkter Datei-Download
│   ├── share/[token]/      # Geteilte Datei/Ordner anzeigen
│   ├── transfer/           # Transfer erstellen & anzeigen
│   └── ...
├── components/             # React-Komponenten (Drive-Dashboard, Upload, Player, …)
├── lib/                    # Server- & Client-Bibliotheken
│   ├── file-crypto.ts      # AES-GCM-Verschlüsselung (Browser)
│   ├── file-response.ts    # Entschlüsselung & Response-Streaming (Server)
│   ├── streamshare.ts      # Streamshare-Integration (Server)
│   ├── streamshare-client.ts # Streamshare-Upload (Client, WebSocket)
│   ├── transfer.ts         # Transfer-Logik
│   ├── drive.ts            # Drive-Logik
│   └── ...
├── prisma/
│   └── schema.prisma       # Datenbankschema
├── stack/                  # Stack Auth Konfiguration
└── public/                 # Statische Assets
```

---

## Sicherheit

- **AES-GCM-256-Verschlüsselung** im Browser vor dem Hochladen
- **Chunked Encryption** ("SDC1"-Format) für große Dateien mit eigenem IV pro Chunk
- **Cross-Origin-Opener-Policy: same-origin** auf allen Routen
- **HMAC-signierte Cookies** für Transfer-Zugriff
- **Cloudflare Turnstile** gegen Bot-Missbrauch
- **Admin-Guards** via `requireAdmin()`
- **Timing-sicherer Passwortvergleich** für Transfer-Passwörter
- **Eingabevalidierung** mit Zod auf allen API-Endpunkten
- **CSRF-Schutz** durch `rejectCrossOrigin`-Middleware

---

## API-Übersicht (REST)

| Methode | Route | Beschreibung |
|---|---|---|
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

---

## License

[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/legalcode.en)
