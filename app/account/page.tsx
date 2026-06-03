import Link from "next/link";
import { AccountSettings, StackTheme } from "@stackframe/stack";
import { SmartAdLink } from "@/components/smart-ad-link";
import { stackServerApp } from "@/stack/server";
import { stackTheme } from "@/lib/stack-theme";

export default async function AccountPage() {
  await stackServerApp.getUser({ or: "redirect" });

  return (
    <main className="stack-auth-page account-settings-page account-settings-light">
      <div
        className="stack-auth-backdrop account-settings-backdrop"
        aria-hidden="true"
      />
      <section className="stack-auth-shell account-settings-shell account-settings-shell-light">
        <div className="stack-auth-copy account-settings-copy">
          <p className="eyebrow">Konto</p>
          <h1>Passkeys und Sicherheit verwalten.</h1>
          <p>
            Passkeys hinzufügen und die Kontosicherheit kurz{" "}
            <SmartAdLink href="https://omg10.com/4/11095934">
              verwalten
            </SmartAdLink>
            .
          </p>
        </div>

        <div className="stack-auth-card account-settings-card account-settings-card-light">
          <div className="stack-auth-card-head">
            <div>
              <p className="eyebrow">Account Settings</p>
              <strong>Stack Auth</strong>
            </div>
            <Link className="secondary-button stack-auth-link" href="/">
              Zur Ablage
            </Link>
          </div>

          <StackTheme theme={stackTheme}>
            <AccountSettings />
          </StackTheme>
        </div>
      </section>
    </main>
  );
}
