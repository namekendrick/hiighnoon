"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, Palette, User } from "lucide-react";

import { Button } from "@workspace/ui/components/button";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@workspace/ui/components/sidebar";

import { getSettingsBasePath } from "@/app/(settings)/constants/settings-headers";
import { settingsRoute } from "@/constants/routes";
import { useHandleBack } from "@/hooks/use-handle-back";

const SETTINGS_ENTRIES = [
  { title: "Profile", url: "profile", icon: User },
  { title: "Appearance", url: "appearance", icon: Palette },
];

export const SettingsSidebar = () => {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const handleBack = useHandleBack();
  const currentUrl = getSettingsBasePath(pathname);

  return (
    <Sidebar variant="floating">
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Button
            onClick={handleBack}
            variant="ghost"
            size="icon"
            aria-label="Back to home"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="text-lg">Settings</h2>
        </div>
      </SidebarHeader>
      <SidebarSeparator className="mx-auto" />
      <SidebarContent className="font-650">
        <SidebarGroup>
          <SidebarMenu>
            {SETTINGS_ENTRIES.map((entry) => {
              const isCurrent = entry.url === currentUrl;

              return (
                <SidebarMenuItem key={entry.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isCurrent}
                    tooltip={entry.title}
                  >
                    <Link
                      href={settingsRoute(entry.url)}
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={() => setOpenMobile(false)}
                    >
                      <entry.icon />
                      <span>{entry.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};
