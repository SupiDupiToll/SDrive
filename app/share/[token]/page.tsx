import { notFound } from "next/navigation";
import { EncryptedDownloadButton } from "@/components/encrypted-download-button";
import { SharePreview } from "@/components/share-preview";
import { resolveShareLink } from "@/lib/drive";
import { env } from "@/lib/env";

function getShareTypeLabel(mimeType: string | null, name: string) {
  const mime = mimeType?.toLowerCase() ?? "";
  const lowerName = name.toLowerCase();

  if (mime.startsWith("image/") || /\.(png|jpg|jpeg|gif|webp|avif|svg)$/.test(lowerName)) {
    return "Bild";
  }

  if (mime.startsWith("video/") || /\.(mp4|webm|mov|m4v|mkv|avi|ogv|3gp)$/.test(lowerName)) {
    return "Video";
  }

  if (mime.startsWith("audio/") || /\.(mp3|wav|aac|m4a|flac|ogg|oga|opus|weba)$/.test(lowerName)) {
    return "Audio";
  }

  if (mime.includes("pdf") || lowerName.endsWith(".pdf")) {
    return "PDF";
  }

  if (mime.includes("spreadsheet") || lowerName.endsWith(".xlsx") || lowerName.endsWith(".ods") || lowerName.endsWith(".csv")) {
    return "Tabelle";
  }

  if (mime.includes("presentation") || lowerName.endsWith(".ppt") || lowerName.endsWith(".pptx") || lowerName.endsWith(".odp")) {
    return "Präsentation";
  }

  if (
    mime.includes("document") ||
    mime.includes("msword") ||
    mime.includes("officedocument") ||
    lowerName.endsWith(".doc") ||
    lowerName.endsWith(".docx") ||
    lowerName.endsWith(".odt") ||
    lowerName.endsWith(".rtf")
  ) {
    if (lowerName.endsWith(".rtf") || mime.includes("rtf")) {
      return "RTF";
    }

    return "Dokument";
  }

  if (mime.startsWith("text/") || lowerName.endsWith(".txt") || lowerName.endsWith(".md")) {
    return "Text";
  }

  return "Datei";
}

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

  const publicUrl = new URL(
    `/d/${share.token}?disposition=inline`,
    env.APP_URL,
  ).toString();

  return (
    <main id="main-content" className="landing-shell auth-shell">
      <section className="auth-grid">
        <div className="auth-copy">
          <p className="eyebrow">Geteilt</p>
          <h1>{share.file.name}</h1>
          <p className="hero-copy">
            {share.createdBy.displayName} hat diese Datei mit dir geteilt.
          </p>

          <div className="auth-badges">
            <span className="status-pill status-pill-accent">
              {share.role === "EDITOR" ? "Bearbeiten erlaubt" : "Nur ansehen"}
            </span>
            <span className="status-pill">Download verfügbar</span>
          </div>

          <div className="actions-row">
            <EncryptedDownloadButton
              fileId={share.file.id}
              label="Direktdownload"
              filename={share.file.name}
              token={token}
            />
          </div>

          <div className="auth-steps">
            <article>
              <strong>Teilen-Seite</strong>
              <span>Hier siehst du Vorschau, Details und den regulären Download.</span>
            </article>
            <article>
              <strong>Freigabe</strong>
              <span>Office-Dateien lassen sich direkt im Microsoft Office Online Viewer oeffnen.</span>
            </article>
          </div>
        </div>

        <aside className="preview-panel share-preview-panel">
          <div className="preview-panel-head">
            <div>
              <p className="eyebrow">Vorschau</p>
              <strong>{getShareTypeLabel(share.file.mimeType, share.file.name)}</strong>
            </div>
            <span className="status-pill status-pill-accent">Live</span>
          </div>

          <SharePreview
            file={{
              id: share.file.id,
              mimeType: share.file.mimeType,
              name: share.file.name,
            }}
            publicUrl={publicUrl}
            token={token}
          />
        </aside>
      </section>
    </main>
  );
}
