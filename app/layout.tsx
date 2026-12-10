import "#shared/ui/styles.css";
import "./theme.css";
import type { CSSProperties, ReactNode } from "react";
import { Bricolage_Grotesque, Onest } from "next/font/google";
import { SiteLayout } from "#shared/ui";
import { site } from "../site.config";

// Self-hosted at build time (zero runtime requests to Google Fonts).
const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display", display: "swap" });
const body = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["400", "600"], variable: "--font-body", display: "swap" });

const theme = site.theme ? ({ "--tk-brand": site.theme.accent } as CSSProperties) : undefined;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`} style={theme} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var m=location.pathname.match(/^\\/(hi|ur|es|pt|id|ar|fr|de|ru|zh)(?:\\/|$)/);if(m){document.documentElement.lang=m[1];if(m[1]==='ar'||m[1]==='ur')document.documentElement.dir='rtl';}})()",
          }}
        />
      </head>
      <body>
        <SiteLayout site={site}>{children}</SiteLayout>
      </body>
    </html>
  );
}
