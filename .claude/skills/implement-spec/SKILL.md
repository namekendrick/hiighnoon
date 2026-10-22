---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code, and hand the whole spec off uncommitted for review."
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`. How this repo expresses claim, branch and states is in `docs/agents/issue-tracker.md`, "Implementation operations".

The goal is the entire spec implemented on a single **integration branch**, then handed off as uncommitted changes for the human to review and commit. Until then everything stays on this machine: no pushes and no PR, from you or any subagent. The human pushes and opens the PR after committing.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed: unassigned, with every blocker either merged into the integration branch during this run or completed or canceled on the tracker. A ticket finished in this run stays in progress until the human's review, so its merge is what unblocks the tickets after it. The assignment is the claim: an assigned ticket belongs to another session or to the human, so it stays off the frontier.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

## Steps

1. Fetch the spec and state its title before starting. If the reference is ambiguous, ask; given one of the spec's sub-tickets, work from its parent. Read the spec's comments, then every sub-issue with its comments and blocking edges, to build the task graph. A spec without sub-issues has no task graph yet: stop and tell the user to run `/to-tickets`.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

3. The integration branch is the parent's branch (see "Implementation operations"). Check it out if it exists locally, track it if it exists only on the remote, and otherwise create it from an up-to-date `main`. Its working tree must be clean: uncommitted changes there are earlier work awaiting the human's review, so stop and ask rather than stash, commit or discard them. Record the branch tip as the **base**; step 9 returns to it. If the parent has not started, move it to in-progress. That is the only change the parent gets: its description is the spec, and it stays as written.

4. Use **implementer subagents** to implement each ticket, each in its own worktree on its own branch. Each implementer subagent:
   - claims its ticket (see "Implementation operations") before any other work;
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - prepares the worktree: `pnpm install --frozen-lockfile`, then copies `apps/web/.env` and `packages/database/.env` from the main checkout;
   - calls the Skill tool with `tdd` to build the ticket, applying [CLAUDE.md's code-comment policy](../../../CLAUDE.md#code-comments) as it goes;
   - merges the integration branch tip into its own branch before reporting done

   Every worktree shares one development database, so run at most one ticket that changes `schema.prisma` at a time.

5. Once an **implementer subagent** completes, merge its work to the integration branch with a **merger subagent**.

6. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

7. Once all tickets are complete, call the Skill tool with `code-review` on the integration branch, with `main` as the fixed point. Fix all issues raised by the code review in a single **implementer subagent**, and merge its work.

8. Verify the integration branch as a whole, because merged tickets can break each other: run `pnpm lint`, the full `pnpm test` suite, `pnpm build`, and any browser tests the repo has. Fix failures in an **implementer subagent**, merge its work, and re-run until every check passes.

9. Hand off, uncommitted: on the integration branch, run `git reset --mixed <base>`. The whole spec now sits in the working tree as unstaged changes. From here on, never commit or stage. Leave every ticket in progress and assigned, and post one comment on each: what was built, how it was verified (which suites ran and their results), and anything the review left open. The human moves tickets and the parent on after their review.

10. Clean up all **implementer subagent** worktrees and delete their ticket branches.
