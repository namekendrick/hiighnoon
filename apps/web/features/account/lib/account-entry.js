/**
 * @typedef {{ id: string, createdAt: Date }} EntryAccount
 * @typedef {{ kind: "open", accountId: string } | { kind: "provision" } | { kind: "create" }} AccountEntryDecision
 */

/**
 * Where `/account` sends an operator: into the most recently created account
 * they operate in; to provisioning, when they have none and were never given
 * one; or to the create-account form, when the account they were given is
 * gone.
 *
 * @param {{ accounts: EntryAccount[], provisionedAt: Date | null }} state
 * @returns {AccountEntryDecision}
 */
export function decideAccountEntry({ accounts, provisionedAt }) {
  if (accounts.length > 0) {
    const newest = accounts.reduce((latest, account) =>
      account.createdAt > latest.createdAt ? account : latest,
    );
    return { kind: "open", accountId: newest.id };
  }

  return provisionedAt ? { kind: "create" } : { kind: "provision" };
}
