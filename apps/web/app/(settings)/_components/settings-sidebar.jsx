"use client";

import Link from "next/link";
import { Building2, ChevronLeft, Palette, User } from "lucide-react";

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
} from "@workspace/ui/components/sidebar";

import { settingsRoute } from "@/constants/routes";
import { useHandleBack } from "@/hooks/use-handle-back";

const SETTINGS_ENTRIES = [
  { title: "Profile", url: "profile", icon: User },
  { title: "Appearance", url: "appearance", icon: Palette },
  { title: "Account", url: "account", icon: Building2 },
];

export const SettingsSidebar = ({ accountId }) => {
  const handleBack = useHandleBack({ accountId });

  return (
    <Sidebar variant="floating">
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <Button onClick={handleBack} variant="ghost" size="icon">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="font-semibold">Settings</div>
        </div>
      </SidebarHeader>
      <SidebarSeparator className="mx-auto" />
      <SidebarContent className="font-medium">
        <SidebarGroup>
          <SidebarMenu>
            {SETTINGS_ENTRIES.map((entry) => (
              <SidebarMenuItem key={entry.url}>
                <SidebarMenuButton asChild tooltip={entry.title}>
                  <Link href={settingsRoute(accountId, entry.url)}>
                    <entry.icon />
                    <span>{entry.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};
