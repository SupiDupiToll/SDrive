import Link from "next/link";
import { DriveDashboard } from "@/components/drive-dashboard";
import { SmartAdLink } from "@/components/smart-ad-link";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { listAccessibleFiles, listOwnedFolders } from "@/lib/drive";
import { getUserLimit, getUserUsage, listAdminUsers } from "@/lib/limits";
import { getReferenceTime } from "@/lib/time";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main id="main-content" className="landing-shell auth-shell">
        <section className="auth-grid service-grid">
          <article className="service-card service-card-transfer">
            <div className="service-card-visual">
              <div
                className="service-card-orb service-card-orb-primary"
                aria-hidden="true"
              />
              <div
                className="service-card-orb service-card-orb-secondary"
                aria-hidden="true"
              />
              <div className="service-card-badge">Send</div>
            </div>
            <div className="service-card-copy">
              <p className="eyebrow">Public Transfer</p>
              <h1>Dateien senden.</h1>
              <p className="hero-copy">
                Kurz teilen, optional{" "}
                <SmartAdLink href="https://omg10.com/4/11095934">
                  schützen
                </SmartAdLink>
                , ohne Konto und mit maximal 7 Tagen Laufzeit.
              </p>
              <p className="section-copy">
                Der Transfer ist für schnellen Versand gedacht, nicht für die
                dauerhafte{" "}
                <SmartAdLink href="https://omg10.com/4/11095934">
                  Ablage
                </SmartAdLink>
                .
              </p>
              <div className="share-meta-row">
                <span className="status-pill status-pill-accent">
                  Turnstile zuerst
                </span>
                <span className="status-pill">Passwort optional</span>
                <span className="status-pill">Max. 7 Tage</span>
              </div>
              <div className="service-card-actions">
                <Link className="primary-button" href="/transfer">
                  Dateien senden
                </Link>
                <Link className="secondary-button" href="/handler/sign-in">
                  Einloggen
                </Link>
              </div>
            </div>
          </article>

          <article className="service-card service-card-drive">
            <div className="service-card-visual">
              <div className="service-card-frame">
                <div className="drive-icon drive-icon-blue">S</div>
                <div className="service-card-mini-stack">
                  <div>
                    <strong>Projektbrief.pdf</strong>
                    <span>Ordner · Dateien · Links</span>
                  </div>
                  <div className="service-card-mini-row">
                    <span className="status-pill">Ablage</span>
                    <span className="status-pill status-pill-accent">Live</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="service-card-copy">
              <p className="eyebrow">SDrive</p>
              <h1>Normale Ablage.</h1>
              <p className="hero-copy">
                Ordner, Dateien und{" "}
                <SmartAdLink href="https://omg10.com/4/11095934">
                  Freigaben
                </SmartAdLink>{" "}
                in einer klaren Oberfläche für den täglichen Speicher.
              </p>
              <p className="section-copy">
                Für Kurzlinks und geteilte Dateien gibt es den{" "}
                <SmartAdLink href="https://omg10.com/4/11095934">
                  Transfer
                </SmartAdLink>
                .
              </p>
              <div className="service-card-actions">
                <Link className="primary-button" href="/handler/sign-in">
                  Zur Ablage
                </Link>
                <Link className="secondary-button" href="/handler/sign-up">
                  Konto erstellen
                </Link>
              </div>
            </div>
          </article>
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
        shareLinks: folder.shareLinks.map((link) => ({
          id: link.id,
          token: link.token,
          expiresAt: link.expiresAt?.toISOString() ?? null,
        })),
      }))}
    />
  );
}
