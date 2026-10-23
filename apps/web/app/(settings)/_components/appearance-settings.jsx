"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Label } from "@workspace/ui/components/label";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";

import { useHydrated } from "@/hooks/use-hydrated";

const THEME_OPTIONS = [
  {
    value: "light",
    title: "Light",
    description: "Always use the light theme",
    icon: Sun,
  },
  {
    value: "dark",
    title: "Dark",
    description: "Always use the dark theme",
    icon: Moon,
  },
  {
    value: "system",
    title: "System",
    description: "Match your device setting",
    icon: Monitor,
  },
];

export const AppearanceSettings = () => {
  const { theme, setTheme } = useTheme();
  const hydrated = useHydrated();

  // The stored theme lives in the browser, so nothing is selected until hydration.
  const selected = hydrated && theme ? theme : "";

  return (
    <RadioGroup
      aria-label="Theme"
      value={selected}
      onValueChange={setTheme}
      className="grid gap-4 md:grid-cols-3"
    >
      {THEME_OPTIONS.map(({ value, title, description, icon: Icon }) => (
        <Label
          key={value}
          className="group bg-card hover:bg-accent/50 rounded-panel shadow-panel has-data-[state=checked]:ring-primary flex cursor-pointer flex-col items-start gap-4 border p-5 transition-[color,background-color,box-shadow] has-data-[state=checked]:border-transparent has-data-[state=checked]:ring-2"
        >
          <div className="flex w-full items-center justify-between">
            <Icon className="text-muted-foreground group-has-data-[state=checked]:text-foreground size-5" />
            <RadioGroupItem value={value} aria-label={title} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-sm">{title}</span>
            <span className="text-muted-foreground font-550 text-xs">
              {description}
            </span>
          </div>
        </Label>
      ))}
    </RadioGroup>
  );
};
