"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

import { QueryProvider } from "@workspace/react-query";
import { Toaster } from "@workspace/ui/components/sonner";

import { DisplayNamePromptProvider } from "@/features/players/components/display-name-prompt";
import { TimeZoneReporter } from "@/features/players/components/time-zone-reporter";

export const Providers = ({ children }) => {
  return (
    <QueryProvider>
      <TimeZoneReporter />
      <NextThemesProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
        enableColorScheme
      >
        <DisplayNamePromptProvider>{children}</DisplayNamePromptProvider>
        <Toaster />
      </NextThemesProvider>
    </QueryProvider>
  );
};
