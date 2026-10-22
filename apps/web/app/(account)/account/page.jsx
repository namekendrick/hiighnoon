import { redirect } from "next/navigation";

import { requireAuth } from "@workspace/auth/auth-utils";
import { getAccountEntryState } from "@workspace/database/queries/account";

import { accountRoute } from "@/constants/routes";
import { CreateAccountForm } from "@/features/account/components/create-account-form";
import { decideAccountEntry } from "@/features/account/lib/account-entry";
import { provisionAccountForUser } from "@/features/account/server/provision-account";

/**
 * Applies the entry decision, provisioning at most once. A lost provisioning
 * claim means a concurrent request already provisioned this operator, so the
 * state is read again and never provisioned twice.
 *
 * @param {string} userId
 */
async function resolveEntry(userId) {
  const decision = decideAccountEntry(await getAccountEntryState(userId));
  if (decision.kind !== "provision") return decision;

  const provisioned = await provisionAccountForUser();
  if (provisioned) return { kind: "open", accountId: provisioned.accountId };

  const retry = decideAccountEntry(await getAccountEntryState(userId));
  return retry.kind === "open" ? retry : { kind: "create" };
}

const AccountEntryPage = async () => {
  const session = await requireAuth();
  const decision = await resolveEntry(session.user.id);

  if (decision.kind === "open") redirect(accountRoute(decision.accountId));

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-8">
      <h1 className="text-xl font-bold">Create an account to get started</h1>
      <CreateAccountForm />
    </div>
  );
};

export default AccountEntryPage;
