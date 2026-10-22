import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { requireAuth } from "@workspace/auth/auth-utils";
import { getOperatedAccounts } from "@workspace/database/queries/account";

import { AccountShell } from "@/app/(account)/_components/account-shell";
import { ACCOUNT_ENTRY, accountRoute } from "@/constants/routes";

const AccountLayout = async ({ children, params }) => {
  const session = await requireAuth();
  const { id } = await params;
  const accounts = await getOperatedAccounts(session.user.id);
  const active = accounts.find((account) => account.id === id);

  // An account the operator does not belong to sends them to one they do.
  if (!active)
    redirect(
      accounts.length > 0 ? accountRoute(accounts[0].id) : ACCOUNT_ENTRY,
    );

  const cookieStore = await cookies();
  const defaultSidebarOpen = cookieStore.get("sidebar_state")?.value === "true";

  return (
    <AccountShell
      user={session.user}
      accounts={accounts}
      active={active}
      defaultSidebarOpen={defaultSidebarOpen}
    >
      {children}
    </AccountShell>
  );
};

export default AccountLayout;
