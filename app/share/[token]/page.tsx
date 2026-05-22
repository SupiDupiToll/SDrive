import Link from "next/link";
import { notFound } from "next/navigation";
import { EncryptedDownloadButton } from "@/components/encrypted-download-button";
import { resolveShareLink } from "@/lib/drive";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const share = await resolveShareLink(token);
  if (!share) {
    notFound();
  }

  const file = share.file;

  return (
    <main id="main-content" className="landing-shell auth-shell">
      <section className="auth-grid auth-grid-login">
        <div className="auth-copy">
          <p className="eyebrow">Freigabelink</p>
          <h1>{file.name}</h1>
          <p className="hero-copy">
            Diese Datei wurde per Link mit dir geteilt. Du kannst sie direkt
            herunterladen und lokal entschluesseln.
          </p>

          <div className="actions-row">
            <EncryptedDownloadButton
              fileId={file.id}
              fileName={file.name}
              mimeType={file.mimeType}
              encryptionKey={file.encryptionKey}
              iv={file.iv}
              token={token}
              label="Download starten"
            />
            <Link className="secondary-button" href="/">
              Zurueck zu SDrive
            </Link>
          </div>
        </div>

        <aside className="preview-panel">
          <div className="preview-panel-head">
            <div>
              <p className="eyebrow">Datei-Infos</p>
              <strong>Freigegeben von {file.owner.displayName}</strong>
            </div>
          </div>

          <div className="feature-stack">
            <article className="feature-card">
              <strong>Format</strong>
              <p>{file.mimeType || "Unbekannt"}</p>
            </article>
            <article className="feature-card">
              <strong>Eigentuemer</strong>
              <p>{file.owner.email}</p>
            </article>
            <article className="feature-card">
              <strong>Worum es geht</strong>
              <p>Ein schlanker Download-Screen statt eines technischen Rohdialogs.</p>
            </article>
          </div>
        </aside>
      </section>
    </main>
  );
}
