import type { Metadata } from "next";
import Script from "next/script";
import { Providers } from "@/app/providers";
import { ThemeToggle } from "@/components/theme-toggle";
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
                const key = "drive-theme";
                const stored = localStorage.getItem(key);
                const theme = stored === "light" || stored === "dark"
                  ? stored
                  : window.matchMedia("(prefers-color-scheme: dark)").matches
                    ? "dark"
                    : "light";
                document.documentElement.classList.toggle("drive-dark", theme === "dark");
                document.documentElement.style.colorScheme = theme;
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
        <ThemeToggle />
      </body>
    </html>
  );
}
