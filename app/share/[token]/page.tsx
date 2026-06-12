import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareActionsMenu } from "@/components/share-actions-menu";
import { SharePreview } from "@/components/share-preview";
import { SmartAdLink } from "@/components/smart-ad-link";
import {
  getSharedFolderContext,
  resolveShareLink,
} from "@/lib/drive";
import { env } from "@/lib/env";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

function formatBytes(bytes: number) {
  if (bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const precision = value >= 10 || unitIndex === 0 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[unitIndex]}`;
}

function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("de-DE", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

function formatDateTime(value: string | Date) {
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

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
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { token } = await params;
  const query = await searchParams;
  const folderId = firstValue(query.folder);
  const share = await resolveShareLink(token);

  if (!share) {
    notFound();
  }

  if (share.kind === "FOLDER") {
    const folderContext = await getSharedFolderContext(token, folderId);

    if (!folderContext) {
      notFound();
    }

    const shareUrl = new URL(`/share/${share.token}`, env.APP_URL).toString();

    return (
      <main id="main-content" className="landing-shell share-shell">
        <section className="share-hero">
          <div className="share-hero-copy">
            <p className="eyebrow">Geteilter Ordner</p>
            <h1>{folderContext.currentFolder.name}</h1>
            <p className="hero-copy">
              {share.createdBy.displayName} hat diesen Ordner mit dir{" "}
              <SmartAdLink href="https://omg10.com/4/11095934">
                geteilt
              </SmartAdLink>
              .
            </p>

            <div className="share-meta-row">
              <span className="status-pill status-pill-accent">Nur ansehen</span>
              <span className="status-pill">
                {folderContext.folders.length} Unterordner
              </span>
              <span className="status-pill">
                {folderContext.files.length} Dateien
              </span>
            </div>
          </div>

          <div className="share-hero-actions">
            <a className="secondary-button" href={shareUrl}>
              Link öffnen
            </a>
          </div>
        </section>

        <section className="workspace-card share-folder-panel">
          <div className="workspace-head">
            <div>
              <p className="eyebrow">Ordnerinhalt</p>
              <h2>{folderContext.currentFolder.name}</h2>
            </div>
            <div className="workspace-head-meta">
              <span>{folderContext.breadcrumbs.length} Ebenen</span>
              <span>{formatDate(folderContext.currentFolder.updatedAt)}</span>
            </div>
          </div>

          <nav className="share-folder-breadcrumbs" aria-label="Ordnerpfad">
            {folderContext.breadcrumbs.map((breadcrumb, index) => (
              <span key={breadcrumb.id} className="share-folder-breadcrumb">
                {index > 0 ? <span aria-hidden="true">/</span> : null}
                {breadcrumb.id === folderContext.currentFolder.id ? (
                  <span>{breadcrumb.name}</span>
                ) : (
                  <Link href={`/share/${share.token}?folder=${breadcrumb.id}`}>
                    {breadcrumb.name}
                  </Link>
                )}
              </span>
            ))}
          </nav>

          <div className="share-folder-grid">
            <section className="share-folder-section">
              <div className="workspace-head">
                <div>
                  <p className="eyebrow">Unterordner</p>
                  <h3>{folderContext.folders.length}</h3>
                </div>
              </div>

              {folderContext.folders.length ? (
                <div className="admin-table">
                  <div className="admin-table-head">
                    <span>Ordner</span>
                    <span>Zuletzt geändert</span>
                    <span>Aktion</span>
                  </div>
                  {folderContext.folders.map((folder) => (
                    <article className="admin-table-row" key={folder.id}>
                      <div className="admin-table-main">
                        <strong>{folder.name}</strong>
                        <span>Unterordner</span>
                      </div>
                      <div className="admin-table-cell">
                        <strong>{formatDate(folder.updatedAt)}</strong>
                        <small>{formatDateTime(folder.updatedAt)}</small>
                      </div>
                      <div className="admin-table-actions">
                        <Link
                          className="ghost-button"
                          href={`/share/${share.token}?folder=${folder.id}`}
                        >
                          Öffnen
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <article className="empty-state compact">
                  <div>
                    <p className="eyebrow">Keine Unterordner</p>
                    <h3>In diesem Ordner liegen keine weiteren Ordner.</h3>
                  </div>
                </article>
              )}
            </section>

            <section className="share-folder-section">
              <div className="workspace-head">
                <div>
                  <p className="eyebrow">Dateien</p>
                  <h3>{folderContext.files.length}</h3>
                </div>
              </div>

              {folderContext.files.length ? (
                <div className="admin-table">
                  <div className="admin-table-head">
                    <span>Datei</span>
                    <span>Typ</span>
                    <span>Details</span>
                    <span>Aktion</span>
                  </div>
                  {folderContext.files.map((file) => (
                    <article className="admin-table-row" key={file.id}>
                      <div className="admin-table-main">
                        <strong>{file.name}</strong>
                        <span>{formatDateTime(file.updatedAt)}</span>
                      </div>
                      <div className="admin-table-cell">
                        <strong>{getShareTypeLabel(file.mimeType, file.name)}</strong>
                        <small>{formatDate(file.createdAt)}</small>
                      </div>
                      <div className="admin-table-cell">
                        <strong>{formatBytes(file.size)}</strong>
                        <small>{formatDateTime(file.updatedAt)}</small>
                      </div>
                      <div className="admin-table-actions">
                        <a
                          className="secondary-button"
                          href={`/api/files/${file.id}/download?token=${encodeURIComponent(share.token)}&disposition=inline`}
                        >
                          Öffnen
                        </a>
                        <a
                          className="ghost-button"
                          href={`/api/files/${file.id}/download?token=${encodeURIComponent(share.token)}`}
                        >
                          Download
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <article className="empty-state compact">
                  <div>
                    <p className="eyebrow">Keine Dateien</p>
                    <h3>In diesem Ordner liegen noch keine Dateien.</h3>
                  </div>
                </article>
              )}
            </section>
          </div>
        </section>
      </main>
    );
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
