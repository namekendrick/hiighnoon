"use client";

import { ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { cn } from "@workspace/ui/lib/utils";

import { accountRoute } from "@/constants/routes";

function getAccountInitials(name) {
  if (!name) return "??";
  const trimmed = name.trim();
  if (!trimmed) return "??";
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function AccountGlyph({ account, size = "lg" }) {
  const dimensions =
    size === "sm"
      ? "size-6 rounded-[5px] text-[10px]"
      : "size-8 rounded-md text-[13px]";

  return (
    <span
      className={cn(
        "bg-cream border-border text-ink inline-flex shrink-0 items-center justify-center border pt-[2px] leading-none font-bold",
        dimensions,
      )}
    >
      {getAccountInitials(account.name)}
    </span>
  );
}

export const AccountSwitcher = ({ accounts, active }) => {
  const router = useRouter();
  const { isMobile } = useSidebar();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              tooltip={active.name}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground gap-2.5"
            >
              <AccountGlyph account={active} />
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-[13px] font-semibold">
                  {active.name}
                </span>
              </div>
              <ChevronsUpDown className="text-fg-3 ml-auto size-3.5" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56"
            align="start"
            side={isMobile ? "bottom" : "right"}
            sideOffset={4}
          >
            <DropdownMenuLabel className="text-fg-3 font-mono text-[10px] tracking-[0.08em] uppercase">
              Accounts
            </DropdownMenuLabel>
            {accounts.map((account) => (
              <DropdownMenuItem
                key={account.id}
                onClick={() => {
                  router.push(accountRoute(account.id));
                  router.refresh();
                }}
                className="gap-2 p-2"
              >
                <AccountGlyph account={account} size="sm" />
                <span className="truncate">{account.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};
