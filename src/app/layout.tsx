import localFont from "next/font/local";
import "./globals.css";
import "./editorial.css";
import "./figures.css";
const sans = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
});
const mono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jet",
  weight: "100 800",
});
import { site } from "@/lib/site";
export const metadata = {
  metadataBase: site,
  // Public proof of ownership for Google Search Console. Keep it, or access lapses.
  verification: { google: "bMwh5nkEDgLcGGsff93H_K-6qUJ2eogsE2f4HMEaLvw" },
  icons: {
    icon: [
      { url: "/quant-q.png", media: "(prefers-color-scheme: light)" },
      { url: "/quant-q-dark.png", media: "(prefers-color-scheme: dark)" },
    ],
    apple: "/quant-q.png",
  },
  title: {
    default: "Quant Club DAU · Dhirubhai Ambani University",
    template: "%s · Quant Club DAU",
  },
  description:
    "Explore quantitative finance, mathematics and computation with Quant Club DAU. Try a simulation, solve a problem or follow a roadmap.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={sans.variable + " " + mono.variable}
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('dau-theme')==='light')document.documentElement.dataset.theme='light'}catch{}",
          }}
        />
        {children}
      </body>
    </html>
  );
}
