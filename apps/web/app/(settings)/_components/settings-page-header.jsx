"use client";

import { usePathname } from "next/navigation";

import { Separator } from "@workspace/ui/components/separator";

import {
  getSettingsBasePath,
  resolveSettingsHeader,
} from "@/app/(settings)/constants/settings-headers";

export function SettingsPageHeader() {
  const pathname = usePathname();
  const { title, description } = resolveSettingsHeader(
    getSettingsBasePath(pathname),
  );

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <Separator />
    </>
  );
}
