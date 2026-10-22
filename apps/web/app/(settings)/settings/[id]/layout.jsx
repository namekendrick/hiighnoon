import { redirect } from "next/navigation";

import { requireAuth } from "@workspace/auth/auth-utils";
import { getOperatedAccounts } from "@workspace/database/queries/account";
import { SidebarProvider } from "@workspace/ui/components/sidebar";

import { SettingsPageHeader } from "@/app/(settings)/_components/settings-page-header";
import { SettingsSidebar } from "@/app/(settings)/_components/settings-sidebar";
import { ACCOUNT_ENTRY, settingsRoute } from "@/constants/routes";

const SettingsLayout = async ({ children, params }) => {
  const session = await requireAuth();
  const { id } = await params;
  const accounts = await getOperatedAccounts(session.user.id);

  // Settings for an account the operator does not belong to open one they do.
  if (!accounts.some((account) => account.id === id)) {
    redirect(
      accounts.length > 0
        ? settingsRoute(accounts[0].id, "profile")
        : ACCOUNT_ENTRY,
    );
  }

  return (
    <SidebarProvider
      defaultOpen={true}
      className="h-svh max-h-svh overflow-hidden"
    >
      <SettingsSidebar accountId={id} />
      <div className="flex-1 overflow-y-auto">
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-20">
          <SettingsPageHeader />
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
};

export default SettingsLayout;
