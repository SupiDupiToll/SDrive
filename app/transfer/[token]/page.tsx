import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { TransferDownloadButton } from "@/components/transfer-download-button";
import { TransferUnlockForm } from "@/components/transfer-unlock-form";
import { SmartAdLink } from "@/components/smart-ad-link";
import { publicEnv } from "@/lib/public-env";
import {
  TRANSFER_ACCESS_COOKIE,
  isTransferPasswordEnabled,
  resolveTransferPackage,
  verifyTransferAccessCookieValue,
} from "@/lib/transfer";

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

export default async function TransferPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const transfer = await resolveTransferPackage(token);

  if (!transfer) {
    notFound();
  }

  const cookieStore = await cookies();
  const accessCookie = cookieStore.get(TRANSFER_ACCESS_COOKIE)?.value;
  const passwordProtected = isTransferPasswordEnabled(transfer);
  const unlocked =
    !passwordProtected || verifyTransferAccessCookieValue(accessCookie, token);

  return (
    <main id="main-content" className="landing-shell transfer-view-shell">
      <section className="transfer-view-card">
        <div className="transfer-view-head">
          <div>
            <p className="eyebrow">Transfer</p>
            <h1>Deine Dateien</h1>
            <p className="hero-copy">
              {passwordProtected ? (
                <>
                  Dieser Transfer ist{" "}
                  <SmartAdLink href="https://omg10.com/4/11095934">
                    passwortgeschützt
                  </SmartAdLink>
                  .
                </>
              ) : (
                <>
                  Dieser Transfer ist ohne{" "}
                  <SmartAdLink href="https://omg10.com/4/11095934">
                    Passwort
                  </SmartAdLink>{" "}
                  freigegeben.
                </>
              )}
            </p>
          </div>

          <div className="share-meta-row">
            <span className="status-pill status-pill-accent">
              {new Date(transfer.expiresAt).toLocaleDateString("de-DE")}
            </span>
            <span className="status-pill">
              {transfer.files.length} Datei(en)
            </span>
          </div>
        </div>

        {unlocked ? (
          <>
            {transfer.message || transfer.senderName || transfer.senderEmail ? (
              <div className="transfer-note">
                {transfer.senderName ? (
                  <strong>{transfer.senderName}</strong>
                ) : null}
                {transfer.senderEmail ? (
                  <span>{transfer.senderEmail}</span>
                ) : null}
                {transfer.message ? <p>{transfer.message}</p> : null}
              </div>
            ) : null}

            <div className="transfer-file-grid">
              {transfer.files.map((file) => (
                <article className="transfer-file-card" key={file.id}>
                  <div>
                    <strong>{file.name}</strong>
                    <small>
                      {formatBytes(file.size)} ·{" "}
                      {file.mimeType || "unbekannter Typ"}
                    </small>
                  </div>
                  <TransferDownloadButton
                    href={`/api/transfers/${token}/files/${file.id}/download`}
                    siteKey={publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? null}
                  />
                </article>
              ))}
            </div>
          </>
        ) : (
          <TransferUnlockForm token={token} />
        )}
      </section>
    </main>
  );
}
