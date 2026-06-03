import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Datenschutzerklaerung | SDrive",
  description: "Datenschutzhinweise fuer drive.sdtoll.de.",
};

export default function PrivacyPage() {
  return (
    <main id="main-content" className="legal-page-shell">
      <section className="legal-page">
        <div className="legal-page-head">
          <p className="eyebrow">drive.sdtoll.de</p>
          <h1>Datenschutzerklaerung</h1>
          <p>
            Diese Hinweise beschreiben, welche Daten SDrive verarbeitet. Der
            Dienst besteht aus der privaten Ablage, Freigabe-Links und dem
            Public Transfer.
          </p>
        </div>

        <section className="legal-section">
          <h2>Verantwortlicher</h2>
          <p>
            Verantwortlicher im Sinne des Datenschutzrechts ist die im{" "}
            <a data-impressum-popup="" role="button" tabIndex={0}>
              Impressum
            </a>{" "}
            genannte Person oder Stelle.
          </p>
          <p>
            Kontakt fuer Datenschutz- und Missbrauchsanfragen:{" "}
            <a href="mailto:drive@sdtoll.de">drive@sdtoll.de</a>
          </p>
        </section>

        <section className="legal-section">
          <h2>Verarbeitete Daten</h2>
          <p>Je nach Nutzung koennen folgende Daten verarbeitet werden:</p>
          <ul>
            <li>Kontodaten wie E-Mail-Adresse, Anzeigename und Nutzer-ID</li>
            <li>Datei-Metadaten wie Dateiname, Groeße, MIME-Typ, Ordner, Erstellungs- und Aenderungszeit</li>
            <li>Freigabe- und Transferdaten wie Token, Ablaufdatum, Nachricht, optionaler Absendername und optionale Absender-E-Mail</li>
            <li>Technische Sicherheitsdaten wie IP-Adresse aus Proxy-Headern, Turnstile-Token, Request-Daten und Missbrauchsmerkmale</li>
            <li>Verschluesselungsdaten wie Initialisierungsvektor und verschluesselter Datei-Key, soweit fuer Abruf und Freigabe erforderlich</li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>Zwecke</h2>
          <ul>
            <li>Bereitstellung von Uploads, Downloads, Ordnern und Freigaben</li>
            <li>Erstellung und Schutz von Public-Transfer-Links</li>
            <li>Authentifizierung und Verwaltung von Nutzerkonten</li>
            <li>Missbrauchs-, Spam- und Bot-Abwehr mit Cloudflare Turnstile</li>
            <li>Fehlerbehebung, Sicherheit, Durchsetzung der Nutzungsbedingungen und gesetzliche Pflichten</li>
          </ul>
        </section>

        <section className="legal-section">
          <h2>Dienstleister und Empfaenger</h2>
          <p>
            Die App nutzt technische Dienstleister fuer Authentifizierung,
            Datenbank, Dateispeicherung, Bot-Schutz und optionale externe
            Weiterleitungen. Dazu koennen insbesondere Stack Auth, Neon
            PostgreSQL, der angebundene Streamshare-Speicher, Cloudflare
            Turnstile und externe Link-Ziele gehoeren. Diese Anbieter
            verarbeiten Daten nur, soweit dies fuer den Betrieb, die Sicherheit
            oder den vom Nutzer angestoßenen Vorgang erforderlich ist.
          </p>
        </section>

        <section className="legal-section">
          <h2>Speicherdauer</h2>
          <p>
            Public Transfers laufen maximal 7 Tage. Kontodaten, Dateien in der
            Ablage, Freigaben und technische Metadaten werden gespeichert,
            solange sie fuer das Konto, die Bereitstellung, Sicherheit oder
            gesetzliche Pflichten erforderlich sind. Inhalte koennen frueher
            geloescht oder gesperrt werden, wenn sie gegen die Nutzungsregeln
            verstoßen.
          </p>
        </section>

        <section className="legal-section">
          <h2>Deine Rechte</h2>
          <p>
            Du kannst Auskunft, Berichtigung, Loeschung, Einschraenkung der
            Verarbeitung, Datenuebertragbarkeit und Widerspruch verlangen,
            soweit die gesetzlichen Voraussetzungen vorliegen. Schreibe dafuer
            an <a href="mailto:drive@sdtoll.de">drive@sdtoll.de</a>.
          </p>
        </section>

        <section className="legal-section">
          <h2>Sicherheit</h2>
          <p>
            Dateien werden im Browser verschluesselt, bevor sie zum
            Speicherdienst hochgeladen werden. Trotzdem solltest du sensible
            Inhalte nur teilen, wenn die Empfaenger und der Transfer-Link
            vertrauenswuerdig behandelt werden.
          </p>
        </section>

        <div className="legal-page-actions">
          <Link className="secondary-button" href="/tos">
            Terms of Service
          </Link>
          <Link className="ghost-button" href="/">
            Zur Startseite
          </Link>
        </div>
      </section>
    </main>
  );
}
