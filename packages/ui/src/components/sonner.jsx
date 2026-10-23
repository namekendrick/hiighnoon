"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

const Toaster = ({ ...props }) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme}
      // Sonner's stylesheet loads after the hub's and sets its own font,
      // weights, description grey and black shadow, and removes the toast's
      // outline, so these overrides need `!`.
      className="toaster group font-sans!"
      toastOptions={{
        classNames: {
          toast: "shadow-panel! focus-visible:focus-ring!",
          title: "font-650!",
          description: "font-550! text-muted-foreground!",
        },
      }}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={{
        "--normal-bg": "var(--popover)",
        "--normal-text": "var(--popover-foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "var(--r-panel)",
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
