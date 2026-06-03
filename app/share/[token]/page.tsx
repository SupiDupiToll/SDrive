import { notFound } from "next/navigation";
import { ShareActionsMenu } from "@/components/share-actions-menu";
import { SharePreview } from "@/components/share-preview";
import { SmartAdLink } from "@/components/smart-ad-link";
import { resolveShareLink } from "@/lib/drive";
import { env } from "@/lib/env";

function getShareTypeLabel(mimeType: string | null, name: string) {
  const mime = mimeType?.toLowerCase() ?? "";
  const lowerName = name.toLowerCase();

  if (
    mime.startsWith("image/") ||
    /\.(png|jpg|jpeg|gif|webp|avif|svg)$/.test(lowerName)
  ) {
    return "Bild";
  }

  if (
    mime.startsWith("video/") ||
    /\.(mp4|webm|mov|m4v|mkv|avi|ogv|3gp)$/.test(lowerName)
  ) {
    return "Video";
  }

  if (
    mime.startsWith("audio/") ||
    /\.(mp3|wav|aac|m4a|flac|ogg|oga|opus|weba)$/.test(lowerName)
  ) {
    return "Audio";
  }

  if (mime.includes("pdf") || lowerName.endsWith(".pdf")) {
    return "PDF";
  }

  if (
    mime.includes("spreadsheet") ||
    lowerName.endsWith(".xlsx") ||
    lowerName.endsWith(".ods") ||
    lowerName.endsWith(".csv")
  ) {
    return "Tabelle";
  }

  if (
    mime.includes("presentation") ||
    lowerName.endsWith(".ppt") ||
    lowerName.endsWith(".pptx") ||
    lowerName.endsWith(".odp")
  ) {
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

  if (
    mime.startsWith("text/") ||
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md")
  ) {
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
  const shareUrl = new URL(`/share/${share.token}`, env.APP_URL).toString();

  return (
    <main id="main-content" className="landing-shell share-shell">
      <section className="share-hero">
        <div className="share-hero-copy">
          <p className="eyebrow">Geteilt</p>
          <h1>{share.file.name}</h1>
          <p className="hero-copy">
            {share.createdBy.displayName} hat diese Datei mit dir{" "}
            <SmartAdLink href="https://omg10.com/4/11095934">
              geteilt
            </SmartAdLink>
            .
          </p>

          <div className="share-meta-row">
            <span className="status-pill status-pill-accent">
              {share.role === "EDITOR" ? "Bearbeiten erlaubt" : "Nur ansehen"}
            </span>
            <span className="status-pill">
              {getShareTypeLabel(share.file.mimeType, share.file.name)}
            </span>
            <span className="status-pill">Download verfügbar</span>
          </div>
        </div>

        <div className="share-hero-actions">
          <ShareActionsMenu
            fileId={share.file.id}
            filename={share.file.name}
            publicUrl={publicUrl}
            shareUrl={shareUrl}
            token={token}
          />
        </div>
      </section>

      <section className="preview-panel share-preview-panel">
        <div className="preview-panel-head">
          <div>
            <p className="eyebrow">Vorschau</p>
            <strong>
              {getShareTypeLabel(share.file.mimeType, share.file.name)}
            </strong>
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
      </section>
    </main>
  );
}
