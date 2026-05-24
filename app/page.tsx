import Link from "next/link";
import { DriveDashboard } from "@/components/drive-dashboard";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { listAccessibleFiles, listOwnedFolders } from "@/lib/drive";
import { getUserLimit, getUserUsage, listAdminUsers } from "@/lib/limits";
import { getReferenceTime } from "@/lib/time";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main id="main-content" className="landing-shell auth-shell">
        <section className="auth-grid">
          <div className="auth-copy">
            <p className="eyebrow">SDrive</p>
            <h1>Private Ablage im SDrive-Stil.</h1>
            <p className="hero-copy">Ordner, Dateien und Freigaben in einer klaren Oberfläche.</p>
            <div className="actions-row">
              <Link className="primary-button" href="/handler/sign-in">
                Einloggen
              </Link>
              <Link className="secondary-button" href="/handler/sign-up">
                Konto erstellen
              </Link>
            </div>
          </div>

          <aside className="preview-panel">
            <div className="preview-panel-head">
              <div>
                <p className="eyebrow">Ablage</p>
                <strong>Ordner · Dateien · Links</strong>
              </div>
              <span className="status-pill status-pill-accent">Live</span>
            </div>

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
          </aside>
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
        encryptionKey: file.encryptionKey,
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
      }))}
    />
  );
}
