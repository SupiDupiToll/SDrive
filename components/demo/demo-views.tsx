import Link from "next/link";

function DemoFileBadge({ label }: { label: string }) {
  return (
    <span className="transfer-file-chip">
      <span className="transfer-file-badge">{label}</span>
    </span>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

const DEMO_TRANSFER_FILES: Array<{
  name: string;
  size: number;
  type: string;
  badge: string;
}> = [
  { name: "Projektbrief.pdf", size: 1.2 * 1024 * 1024, type: "application/pdf", badge: "PDF" },
  { name: "Budget 2026.xlsx", size: 340 * 1024, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", badge: "Sheet" },
  { name: "Team-Foto.jpg", size: 2.4 * 1024 * 1024, type: "image/jpeg", badge: "Bild" },
];

export function DemoTransferView() {
  return (
    <main id="main-content" className="landing-shell transfer-shell">
      <section className="transfer-hero">
        <div className="transfer-send-panel">
          <div className="transfer-send-head">
            <div>
              <p className="eyebrow">WeTransfer-Alternative</p>
              <h1>Dateien senden</h1>
            </div>

            <div className="share-meta-row">
              <span className="status-pill status-pill-accent">Turnstile zuerst</span>
              <span className="status-pill">Passwort optional</span>
              <span className="status-pill">Max. 7 Tage</span>
            </div>
          </div>

          <div className="transfer-card">
            <div className="transfer-card-head">
              <div>
                <p className="eyebrow">Public Transfer</p>
                <strong>Upload vorbereiten</strong>
              </div>
              <span className="status-pill status-pill-accent">Max. 7 Tage</span>
            </div>

            <div className="transfer-dropzone">
              <div className="transfer-dropzone-art">
                <div className="transfer-dropzone-orbit transfer-dropzone-orbit-one" aria-hidden="true" />
                <div className="transfer-dropzone-orbit transfer-dropzone-orbit-two" aria-hidden="true" />
                <div className="transfer-dropzone-icon" aria-hidden="true">
                  <span>↑</span>
                </div>
              </div>
              <div className="transfer-dropzone-copy">
                <strong>3 Datei(en) ausgewählt</strong>
                <span>
                  Dateien ziehen, loslassen oder klicken, um sie auszuwählen. Bilder,
                  PDFs, Office-Dateien und mehr funktionieren.
                </span>
                <div className="transfer-dropzone-hints">
                  <span>Verschlüsselt im Browser</span>
                  <span>Ohne Konto</span>
                  <span>Max. 7 Tage</span>
                </div>
              </div>
            </div>

            <div className="transfer-file-list">
              {DEMO_TRANSFER_FILES.map((file) => (
                <article className="transfer-file-entry" key={file.name}>
                  <div className="transfer-file-preview">
                    <div className="transfer-file-preview-empty">
                      <span>{file.badge}</span>
                    </div>
                  </div>
                  <div className="transfer-file-copy">
                    <DemoFileBadge label={file.badge} />
                    <strong>{file.name}</strong>
                    <small>{formatBytes(file.size)} · {file.type}</small>
                  </div>
                </article>
              ))}
              <small className="muted-inline">Gesamt: {formatBytes(DEMO_TRANSFER_FILES.reduce((sum, file) => sum + file.size, 0))}</small>
            </div>

            <div className="transfer-fields">
              <label>
                <span>Dein Name</span>
                <input defaultValue="Max Mustermann" readOnly />
              </label>

              <label>
                <span>Deine E-Mail</span>
                <input defaultValue="max@mustermann.de" readOnly type="email" />
              </label>

              <label>
                <span>Passwort</span>
                <input defaultValue="••••••••••" readOnly type="password" />
              </label>

              <label>
                <span>Laufzeit</span>
                <select defaultValue={7}>
                  <option value={7}>7 Tage</option>
                </select>
              </label>
            </div>

            <label className="transfer-message">
              <span>Nachricht</span>
              <textarea
                defaultValue="Hi zusammen, hier sind die finalen Unterlagen für unser Projekt. Viele Grüße, Max"
                readOnly
                rows={4}
              />
            </label>

            <div className="transfer-turnstile">
              <span className="transfer-turnstile-label">Cloudflare Turnstile</span>
              <div className="transfer-turnstile-widget">
                <span className="demo-turnstile-box" aria-hidden="true">
                  <span className="demo-turnstile-check">✓</span>
                </span>
                <span className="demo-turnstile-copy">
                  <strong>Ich bin kein Roboter</strong>
                  <small>Demo-Vorschau</small>
                </span>
              </div>
            </div>

            <label className="transfer-legal-consent">
              <input checked readOnly type="checkbox" />
              <span>
                Ich akzeptiere die <Link href="/tos">Terms of Service</Link> und die{" "}
                <Link href="/datenschutz">Datenschutzerklärung</Link>.
              </span>
            </label>

            <div className="transfer-status">
              <div className="transfer-status-head">
                <strong>Bereit</strong>
                <span>0/0</span>
              </div>
            </div>

            <button className="primary-button transfer-submit" disabled type="button">
              Transfer freischalten
            </button>
          </div>
        </div>

        <aside className="preview-panel transfer-storage-panel">
          <div className="preview-panel-head">
            <div>
              <p className="eyebrow">Normale Ablage</p>
              <strong>Ordner · Dateien · Links</strong>
            </div>
            <span className="status-pill status-pill-accent">Demo</span>
          </div>

          <p className="section-copy">
            Die Transfer-Dateien landen nicht in einem Sonderraum, sondern direkt in
            der normalen Ablage.
          </p>

          <div className="preview-list">
            <article className="preview-row">
              <div className="drive-icon drive-icon-blue">S</div>
              <div>
                <strong>Projektbrief.pdf</strong>
                <span>Heute geändert</span>
              </div>
            </article>
            <article className="preview-row">
              <div className="drive-icon drive-icon-green">D</div>
              <div>
                <strong>Budget 2026.xlsx</strong>
                <span>3 Personen</span>
              </div>
            </article>
            <article className="preview-row">
              <div className="drive-icon drive-icon-yellow">F</div>
              <div>
                <strong>Meeting-Notizen</strong>
                <span>Im Browser</span>
              </div>
            </article>
          </div>

          <div className="actions-row">
            <Link className="secondary-button" href="/">
              Zur Ablage
            </Link>
          </div>
        </aside>
      </section>
    </main>
  );
}

const DEMO_SHARE_FILES: Array<{ name: string; size: number; type: string }> = [
  { name: "Projektbrief.pdf", size: 1.2 * 1024 * 1024, type: "application/pdf" },
  { name: "Budget 2026.xlsx", size: 340 * 1024, type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  { name: "Layout-Startseite.png", size: 4.8 * 1024 * 1024, type: "image/png" },
];

const DEMO_SHARE_EXPIRY_LABEL = new Date(
  Date.now() + 2 * 24 * 60 * 60 * 1000,
).toLocaleDateString("de-DE");

const DEMO_ACCOUNT_SINCE_LABEL = new Date(
  Date.now() - 120 * 24 * 60 * 60 * 1000,
).toLocaleDateString("de-DE");

export function DemoShareView() {
  return (
    <main id="main-content" className="landing-shell transfer-view-shell">
      <section className="transfer-view-card">
        <div className="transfer-view-head">
          <div>
            <p className="eyebrow">Transfer</p>
            <h1>Deine Dateien</h1>
            <p className="hero-copy">
              Dieser Transfer ist ohne Passwort freigegeben.
            </p>
          </div>

          <div className="share-meta-row">
            <span className="status-pill status-pill-accent">
              {DEMO_SHARE_EXPIRY_LABEL}
            </span>
            <span className="status-pill">{DEMO_SHARE_FILES.length} Datei(en)</span>
          </div>
        </div>

        <div className="transfer-note">
          <strong>Markus Weber</strong>
          <span>markus@weber-consulting.de</span>
          <p>Hier sind die finalen Layouts für die Website.</p>
        </div>

        <div className="transfer-file-grid">
          {DEMO_SHARE_FILES.map((file) => (
            <article className="transfer-file-card" key={file.name}>
              <div>
                <strong>{file.name}</strong>
                <small>
                  {formatBytes(file.size)} · {file.type}
                </small>
              </div>
              <button className="primary-button" disabled type="button">
                Download freischalten
              </button>
            </article>
          ))}
        </div>

        <p className="stack-auth-extra">Demo-Ansicht – die Dateien sind fiktiv und nicht herunterladbar.</p>
      </section>
    </main>
  );
}

export function DemoAccountView() {
  return (
    <main className="stack-auth-page account-settings-page account-settings-light">
      <div className="stack-auth-backdrop account-settings-backdrop" aria-hidden="true" />
      <section className="stack-auth-shell account-settings-shell account-settings-shell-light">
        <div className="stack-auth-copy account-settings-copy">
          <p className="eyebrow">Konto</p>
          <h1>Passkeys und Sicherheit verwalten.</h1>
          <p>
            Passkeys hinzufügen und die Kontosicherheit kurz verwalten.
          </p>
        </div>

        <div className="stack-auth-card account-settings-card account-settings-card-light">
          <div className="stack-auth-card-head">
            <div>
              <p className="eyebrow">Account Settings</p>
              <strong>Stack Auth</strong>
            </div>
            <Link className="secondary-button stack-auth-link" href="/">
              Zur Ablage
            </Link>
          </div>

          <div className="demo-account-card">
            <div className="demo-account-profile">
              <div className="brand-mark">M</div>
              <div>
                <strong>Max Mustermann</strong>
                <span>max@mustermann.de</span>
              </div>
            </div>

            <div className="demo-account-section">
              <p className="eyebrow">Angemeldet</p>
              <div className="demo-account-row">
                <span>Konto-E-Mail</span>
                <strong>max@mustermann.de</strong>
              </div>
              <div className="demo-account-row">
                <span>Registriert seit</span>
                <strong>{DEMO_ACCOUNT_SINCE_LABEL}</strong>
              </div>
            </div>

            <div className="demo-account-section">
              <p className="eyebrow">Passkeys</p>
              <div className="demo-account-row">
                <span>MacBook Pro · Fingerabdruck</span>
                <span className="status-pill status-pill-accent">Aktiv</span>
              </div>
              <div className="demo-account-row">
                <span>iPhone 15 · Face ID</span>
                <span className="status-pill status-pill-accent">Aktiv</span>
              </div>
            </div>

            <div className="actions-row">
              <button className="secondary-button" disabled type="button">
                Passkey hinzufügen
              </button>
              <button className="ghost-button" disabled type="button">
                Abmelden
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
