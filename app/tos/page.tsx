import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service | SDrive",
  description: "Nutzungsbedingungen fuer drive.sdtoll.de.",
};

export default function TermsOfServicePage() {
  return (
    <main id="main-content" className="legal-page-shell">
      <section className="legal-page">
        <div className="legal-page-head">
          <p className="eyebrow">drive.sdtoll.de</p>
          <h1>Terms of Service</h1>
          <p>
            Diese Regeln gelten fuer SDrive und den Public Transfer auf
            drive.sdtoll.de. Wenn du den Dienst nutzt, stimmst du diesen
            Bedingungen zu.
          </p>
        </div>

        <section className="legal-section">
          <h2>Fast Rules</h2>
          <p>SDrive ist keine Plattform fuer:</p>
          <ul>
            <li>Piraterie oder Urheberrechtsverletzungen</li>
            <li>Pornografie, Gore oder sexualisierte Gewalt</li>
            <li>Extremistisches Material jeglicher Art</li>
            <li>Malware, Viren, Botnet- oder Command-and-Control-Infrastruktur</li>
            <li>Dauerhafte Backups im Public Transfer</li>
            <li>Doxxing oder Datenbank-Dumps mit personenbezogenen Daten</li>
            <li>Verherrlichung, Anleitung oder Verbreitung illegaler Inhalte</li>
            <li>Alles, was nach deutschem, schweizerischem oder anwendbarem Recht illegal ist</li>
          </ul>
          <p>Du kannst SDrive nutzen, um:</p>
          <ul>
            <li>Dateien an Freunde, Kunden oder Kollegen zu senden</li>
            <li>CI-Artefakte und technische Dateien kurzfristig bereitzustellen</li>
            <li>Dateien fuer legitime private oder kommerzielle Zwecke zu teilen</li>
          </ul>
          <p>
            Uploads, die gegen diese Regeln verstoßen, koennen entfernt werden.
            Datei-Hashes, Transfer-Links, Konten, IP-Adressen oder andere
            technische Merkmale koennen blockiert werden, soweit dies zur
            Abwehr von Missbrauch erforderlich ist.
          </p>
          <p>
            Bei illegalen Aktivitaeten, insbesondere bei schwerwiegenden
            Straftaten, koennen wir mit Behoerden zusammenarbeiten.
          </p>
        </section>

        <section className="legal-section">
          <h2>Terms and Conditions</h2>
          <h3>1. Acceptable Use</h3>
          <p>
            Du bist allein verantwortlich fuer alle Inhalte, die du hochlaedst,
            herunterlaedst oder teilst. Du darfst den Dienst nicht fuer
            rechtswidrige, schaedliche, missbraeuchliche oder stoerende Zwecke
            verwenden.
          </p>

          <h3>2. Prohibited Content</h3>
          <p>Folgende Inhalte sind strikt verboten:</p>
          <ul>
            <li>
              <strong>Copyright-Verletzungen:</strong> Werke, die ohne
              Erlaubnis der Rechteinhaber geteilt werden.
            </li>
            <li>
              <strong>Kindesmissbrauch:</strong> Inhalte, die Missbrauch,
              Ausbeutung oder sexualisierte Darstellung Minderjaehriger zeigen
              oder foerdern.
            </li>
            <li>
              <strong>Terrorismus und Extremismus:</strong> Inhalte, die
              terroristische oder extremistische Handlungen foerdern,
              anleiten oder verherrlichen.
            </li>
            <li>
              <strong>Extreme Gewalt:</strong> Schockierende oder grafische
              Darstellungen schwerer Verletzungen an Menschen oder Tieren.
            </li>
            <li>
              <strong>Malware:</strong> Software oder Dateien, die Systeme
              schaedigen, ausspaehen, manipulieren oder unerlaubt steuern.
            </li>
            <li>
              <strong>Doxxing:</strong> Veroeffentlichung privater Informationen
              ueber Personen oder Organisationen mit schaedigender Absicht.
            </li>
          </ul>

          <h3>3. Transfer-Laufzeit und Verfuegbarkeit</h3>
          <p>
            Public-Transfer-Dateien sind fuer kurzzeitiges Teilen gedacht und
            koennen maximal 7 Tage verfuegbar sein. Es besteht kein Anspruch auf
            dauerhafte Speicherung, ununterbrochene Verfuegbarkeit oder
            Wiederherstellung geloeschter Dateien.
          </p>

          <h3>4. Verschluesselung und Passwoerter</h3>
          <p>
            Dateien werden vor dem Upload im Browser verschluesselt. Fuer
            Transfer-Links kann optional ein Passwort gesetzt werden. Du bist
            dafuer verantwortlich, Transfer-Links und Passwoerter nur an
            berechtigte Empfaenger weiterzugeben.
          </p>

          <h3>5. Entfernung und Sperrung</h3>
          <p>
            Wir duerfen Inhalte, Transfers oder Zugriffe entfernen, sperren oder
            einschraenken, wenn ein Verstoß gegen diese Bedingungen, ein
            Sicherheitsrisiko oder eine rechtliche Verpflichtung vorliegt.
          </p>

          <h3>6. Kontakt</h3>
          <p>
            Fragen oder Missbrauchsmeldungen bitte an{" "}
            <a href="mailto:drive@sdtoll.de">drive@sdtoll.de</a>. Der
            Verantwortliche ist ueber das{" "}
            <a data-impressum-popup="" role="button" tabIndex={0}>
              Impressum
            </a>{" "}
            abrufbar.
          </p>
        </section>

        <div className="legal-page-actions">
          <Link className="secondary-button" href="/transfer">
            Zum Transfer
          </Link>
          <Link className="ghost-button" href="/">
            Zur Startseite
          </Link>
        </div>
      </section>
    </main>
  );
}
