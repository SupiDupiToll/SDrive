import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Providers } from "@/app/providers";
import { ImpressumPopup } from "@/components/impressum-popup";
import "./globals.css";

export const metadata: Metadata = {
  title: "SDrive",
  description: "Private Cloud-Ablage mit einer Oberfläche im Stil von SDrive.",
};

export default function RootLayout({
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
        <Script
          src="https://quge5.com/88/tag.min.js"
          data-zone="246919"
          async
          data-cfasync="false"
        ></Script>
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
