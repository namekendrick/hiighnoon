import { Bricolage_Grotesque, Fraunces, Fredoka } from "next/font/google";

import "@workspace/ui/globals.css";

import { APP_NAME } from "@workspace/config";

import { Providers } from "@/providers";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  display: "swap",
  variable: "--font-bricolage",
});

// The game logotype faces. Without preloading, the browser fetches one only on
// a page that renders a logotype in it.
const fredoka = Fredoka({
  axes: ["wdth"],
  display: "swap",
  preload: false,
  variable: "--font-fredoka",
});

const fraunces = Fraunces({
  axes: ["SOFT", "WONK", "opsz"],
  style: "italic",
  display: "swap",
  preload: false,
  variable: "--font-fraunces",
});

export const metadata = {
  title: APP_NAME,
};

const RootLayout = ({ children }) => {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolage.variable} ${fredoka.variable} ${fraunces.variable}`}
    >
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
};

export default RootLayout;
