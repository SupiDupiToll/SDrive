import Link from "next/link";

export default function LoginPage() {
  return (
    <main id="main-content" className="landing-shell auth-shell">
      <section className="auth-grid auth-grid-login">
        <div className="auth-copy">
          <p className="eyebrow">Zugang</p>
          <h1>Mit dem Konto rein.</h1>
          <p className="hero-copy">Danach liegen Dateien und Freigaben in SDrive.</p>
          <div className="actions-row">
            <Link className="primary-button" href="/handler/sign-in">
              Einloggen
            </Link>
            <Link className="secondary-button" href="/handler/sign-up">
              Registrieren
            </Link>
          </div>
        </div>

        <aside className="preview-panel">
          <div className="preview-panel-head">
            <div>
              <p className="eyebrow">Warum</p>
              <strong>Weniger Text, mehr Struktur</strong>
            </div>
          </div>

          <div className="feature-stack">
            <article className="feature-card">
              <strong>Links</strong>
              <p>Navigation bleibt sichtbar.</p>
            </article>
            <article className="feature-card">
              <strong>Dateien</strong>
              <p>Ordner und Inhalte getrennt.</p>
            </article>
            <article className="feature-card">
              <strong>Limits</strong>
              <p>Admins steuern Quoten pro Konto.</p>
            </article>
          </div>
        </aside>
      </section>
    </main>
  );
}
