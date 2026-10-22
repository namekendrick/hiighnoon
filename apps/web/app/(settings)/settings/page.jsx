import { redirect } from "next/navigation";

import { requireAuth } from "@workspace/auth/auth-utils";
import { getOperatedAccounts } from "@workspace/database/queries/account";

import { ACCOUNT_ENTRY, settingsRoute } from "@/constants/routes";

const SettingsPage = async () => {
  const session = await requireAuth();
  const accounts = await getOperatedAccounts(session.user.id);

  if (accounts.length > 0) redirect(settingsRoute(accounts[0].id, "profile"));

  redirect(ACCOUNT_ENTRY);
};

export default SettingsPage;
