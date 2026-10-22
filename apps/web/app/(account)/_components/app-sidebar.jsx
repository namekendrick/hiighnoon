"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@workspace/ui/components/sidebar";

import { AccountSwitcher } from "@/app/(account)/_components/account-switcher";
import { NavUser } from "@/app/(account)/_components/nav-user";

export const AppSidebar = ({ user, accounts, active }) => {
  return (
    <Sidebar collapsible="icon" className="group/sidebar">
      <SidebarHeader>
        <AccountSwitcher accounts={accounts} active={active} />
      </SidebarHeader>
      <SidebarContent />
      <SidebarFooter>
        <NavUser user={user} active={active} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
};
