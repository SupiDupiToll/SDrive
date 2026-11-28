import type { Metadata, Viewport } from "next";
import Link from "next/link";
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
