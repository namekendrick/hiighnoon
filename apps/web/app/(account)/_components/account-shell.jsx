"use client";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@workspace/ui/components/sidebar";

import { AppSidebar } from "@/app/(account)/_components/app-sidebar";

const SIDEBAR_WIDTH = "248px";

export function AccountShell({
  user,
  accounts,
  active,
  defaultSidebarOpen,
  children,
}) {
  return (
    <SidebarProvider
      defaultOpen={defaultSidebarOpen}
      className="h-svh max-h-svh overflow-hidden"
      style={{ "--sidebar-width": SIDEBAR_WIDTH }}
    >
      <AppSidebar user={user} accounts={accounts} active={active} />
      <SidebarInset className="min-h-0 overflow-hidden">
        <header className="bg-background border-border flex h-12 shrink-0 items-center border-b px-4">
          <SidebarTrigger className="-ml-1" />
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
