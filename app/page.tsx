import Link from "next/link";
import { DriveDashboard } from "@/components/drive-dashboard";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { listAccessibleFiles, listOwnedFolders } from "@/lib/drive";
import { getUserLimit, getUserUsage, listAdminUsers } from "@/lib/limits";
import { getReferenceTime } from "@/lib/time";
import { decryptEncryptionKey } from "@/lib/key-encryption";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main id="main-content" className="landing-shell auth-shell">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <p className="eyebrow">SDrive</p>
            <h1>
              Dateien senden.
              <br />
              Ablage. Geteilt.
            </h1>
            <p className="hero-copy">
              Ohne Konto Dateien verschicken oder mit einem Konto eine
              persoenliche Ablage nutzen. Beides verschluesselt, beides kostenlos.
            </p>
            <div className="actions-row">
              <Link className="primary-button" href="/transfer">
                Dateien senden
              </Link>
              <Link className="secondary-button" href="/handler/sign-in">
                Einloggen
              </Link>
            </div>
          </div>

          <div className="landing-services">
            <article className="service-card service-card-transfer">
              <div className="service-card-icon">
                <span aria-hidden="true">&#8599;</span>
              </div>
              <div className="service-card-body">
                <strong>Transfer</strong>
                <p>
                  Kurzfristig Dateien verschicken, optional mit Passwort und
                  maximal 7 Tagen Laufzeit. Ohne Konto nutzbar.
                </p>
              </div>
              <Link className="tertiary-button" href="/transfer">
                Senden &rarr;
              </Link>
            </article>

            <article className="service-card service-card-drive">
              <div className="service-card-icon">
                <span aria-hidden="true">S</span>
              </div>
              <div className="service-card-body">
                <strong>SDrive</strong>
                <p>
                  Persoenliche Ablage mit Ordnern, Freigaben und
                  Dateivorschau. Verschluesselt im Browser.
                </p>
              </div>
              <Link className="tertiary-button" href="/handler/sign-up">
                Konto erstellen &rarr;
              </Link>
            </article>
          </div>
        </section>
      </main>
    );
  }

  const files = await listAccessibleFiles(user.id);
  const folders = await listOwnedFolders(user.id);
  const usage = await getUserUsage(user.id);
  const currentUserLimit = await getUserLimit(user.id);
  const admin = isAdminEmail(user.email);
  const adminUsers = admin ? await listAdminUsers() : [];

  return (
    <DriveDashboard
      currentUserId={user.id}
      currentUserEmail={user.email}
      currentUserName={user.displayName}
      currentUserLimit={
        currentUserLimit
          ? {
              maxStorageBytes: currentUserLimit.maxStorageBytes,
              maxFiles: currentUserLimit.maxFiles,
              maxFolders: currentUserLimit.maxFolders,
            }
          : null
      }
      usage={usage}
      adminUsers={adminUsers.map((userRow) => ({
        id: userRow.id,
        displayName: userRow.displayName,
        email: userRow.email,
        createdAt: userRow.createdAt.toISOString(),
        limits: userRow.limits
          ? {
              maxStorageBytes: userRow.limits.maxStorageBytes,
              maxFiles: userRow.limits.maxFiles,
              maxFolders: userRow.limits.maxFolders,
            }
          : null,
        usage: userRow.usage,
      }))}
      isAdmin={admin}
      referenceTime={getReferenceTime()}
      files={files.map((file) => ({
        id: file.id,
        ownerId: file.ownerId,
        name: file.name,
        size: file.size,
        mimeType: file.mimeType,
        createdAt: file.createdAt.toISOString(),
        updatedAt: file.updatedAt.toISOString(),
        folderId: file.folderId,
        encryptionKey: decryptEncryptionKey(file.encryptionKey),
        iv: file.iv,
        owner: {
          displayName: file.owner.displayName,
          email: file.owner.email,
        },
        permissions: file.permissions.map((permission) => ({
          id: permission.id,
          role: permission.role,
          user: {
            id: permission.user.id,
            displayName: permission.user.displayName,
            email: permission.user.email,
          },
        })),
        shareLinks: file.shareLinks.map((link) => ({
          id: link.id,
          token: link.token,
          role: link.role,
          expiresAt: link.expiresAt?.toISOString() ?? null,
        })),
      }))}
      folders={folders.map((folder) => ({
        id: folder.id,
        name: folder.name,
        parentId: folder.parentId,
        createdAt: folder.createdAt.toISOString(),
        updatedAt: folder.updatedAt.toISOString(),
        shareLinks: folder.shareLinks.map((link) => ({
          id: link.id,
          token: link.token,
          expiresAt: link.expiresAt?.toISOString() ?? null,
        })),
      }))}
    />
  );
}
