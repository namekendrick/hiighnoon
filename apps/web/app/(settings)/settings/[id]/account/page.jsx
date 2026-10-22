import { notFound } from "next/navigation";

import { requireAuth } from "@workspace/auth/auth-utils";
import { getAccountById } from "@workspace/database/queries/account";

import { AccountSettings } from "@/features/account/components/account-settings";

export default async function AccountSettingsPage({ params }) {
  const session = await requireAuth();
  const { id } = await params;
  const account = await getAccountById(id, session.user.id);

  if (!account) notFound();

  return <AccountSettings account={{ id: account.id, name: account.name }} />;
}
