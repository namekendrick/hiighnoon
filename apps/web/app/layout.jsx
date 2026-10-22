import { Manrope } from "next/font/google";

import "@workspace/ui/globals.css";

import { APP_NAME } from "@workspace/config";

import { Providers } from "@/providers";

const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-manrope",
});

export const metadata = {
  title: APP_NAME,
};

const RootLayout = ({ children }) => {
  return (
    <html lang="en" suppressHydrationWarning className={manrope.variable}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
};

export default RootLayout;
