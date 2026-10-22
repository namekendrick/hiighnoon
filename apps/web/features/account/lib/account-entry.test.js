import { describe, expect, it } from "vitest";

import { decideAccountEntry } from "./account-entry";

const account = (id, createdAt) => ({ id, createdAt: new Date(createdAt) });

describe("decideAccountEntry", () => {
  it("opens the most recently created account when the operator has any", () => {
    expect(
      decideAccountEntry({
        accounts: [
          account("older", "2026-01-01"),
          account("newest", "2026-03-01"),
          account("middle", "2026-02-01"),
        ],
        provisionedAt: new Date("2026-01-01"),
      }),
    ).toEqual({ kind: "open", accountId: "newest" });
  });

  it("opens an existing account even if the operator was never provisioned", () => {
    expect(
      decideAccountEntry({
        accounts: [account("only", "2026-01-01")],
        provisionedAt: null,
      }),
    ).toEqual({ kind: "open", accountId: "only" });
  });

  it("provisions when the operator has no accounts and never had one", () => {
    expect(decideAccountEntry({ accounts: [], provisionedAt: null })).toEqual({
      kind: "provision",
    });
  });

  it("shows the create form when the operator deleted every account they were given", () => {
    expect(
      decideAccountEntry({
        accounts: [],
        provisionedAt: new Date("2026-01-01"),
      }),
    ).toEqual({ kind: "create" });
  });
});
