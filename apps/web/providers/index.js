"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

import { QueryProvider } from "@workspace/react-query";
import { Toaster } from "@workspace/ui/components/sonner";

export const Providers = ({ children }) => {
  return (
    <QueryProvider>
      <NextThemesProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
        enableColorScheme
      >
        {children}
        <Toaster />
      </NextThemesProvider>
    </QueryProvider>
  );
};
