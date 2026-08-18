import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import Script from "next/script";
import { Providers } from "@/app/providers";
import { ImpressumPopup } from "@/components/impressum-popup";
import "./globals.css";

export const metadata: Metadata = {
  title: "SDrive",
  description: "Kostenloser Drive Platz",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#f5f4f0",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const isDemoRoute = headerStore.get("x-demo-route") === "1";

  return (
    <html data-scroll-behavior="smooth" lang="de" suppressHydrationWarning>
      <head>
        <Script id="theme-bootstrap" strategy="beforeInteractive">
          {`
            (() => {
              try {
                document.documentElement.classList.remove("drive-dark");
                document.documentElement.style.colorScheme = "light";
              } catch (error) {
                // Ignore theme bootstrap failures.
              }
            })();
          `}
        </Script>
        {isDemoRoute ? null : (
          <>
            {/* Zone 11086882 */}
            <Script
              id="monetag-11086882"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `(function(s){s.dataset.zone='11086882',s.src='https://nap5k.com/tag.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))`,
              }}
            />

            {/* Zone 11086881 */}
            <Script
              id="monetag-11086881"
              src="https://5gvci.com/act/files/tag.min.js?z=11086881"
              strategy="afterInteractive"
              data-cfasync="false"
            />

            {/* Zone 11086876 – Vignette */}
            <Script
              id="monetag-11086876"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `(function(s){s.dataset.zone='11086876',s.src='https://n6wxm.com/vignette.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))`,
              }}
            />
          </>
        )}
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Zum Inhalt springen
        </a>
        <Providers>{children}</Providers>
        <footer className="legal-footer" aria-label="Rechtliche Informationen">
          <Link href="/tos">Terms</Link>
          <Link href="/datenschutz">Datenschutz</Link>
          <ImpressumPopup />
        </footer>
      </body>
    </html>
  );
}
