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
          src="https://5gvci.com/act/files/tag.min.js?z=11086881"
          data-cfasync="false"
          async
        />
        <Script id="al5sm-loader" strategy="afterInteractive">
          {`
            (function (s) {
              ((s.dataset.zone = "11086920"),
              (s.src = "https://al5sm.com/tag.min.js"));
            })([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement("script")));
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
