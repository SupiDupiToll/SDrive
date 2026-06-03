import Link from "next/link";
import { TransferUploadForm } from "@/components/transfer-upload-form";
import { SmartAdLink } from "@/components/smart-ad-link";
import { publicEnv } from "@/lib/public-env";

export default function TransferLandingPage() {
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
              <span className="status-pill status-pill-accent">
                Turnstile zuerst
              </span>
              <span className="status-pill">
                <SmartAdLink href="https://omg10.com/4/11095934">
                  Passwort
                </SmartAdLink>{" "}
                optional
              </span>
              <span className="status-pill">Max. 7 Tage</span>
            </div>
          </div>

          <TransferUploadForm
            turnstileSiteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
          />
        </div>

        <aside className="preview-panel transfer-storage-panel">
          <div className="preview-panel-head">
            <div>
              <p className="eyebrow">Normale Ablage</p>
              <strong>Ordner · Dateien · Links</strong>
            </div>
            <span className="status-pill status-pill-accent">Live</span>
          </div>

          <p className="section-copy">
            Die Transfer-Dateien landen nicht in einem Sonderraum, sondern
            direkt in der normalen{" "}
            <SmartAdLink href="https://omg10.com/4/11095934">
              Ablage
            </SmartAdLink>
            .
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
            <Link className="ghost-button" href="/handler/sign-in">
              Einloggen
            </Link>
          </div>
        </aside>
      </section>
    </main>
  );
}
