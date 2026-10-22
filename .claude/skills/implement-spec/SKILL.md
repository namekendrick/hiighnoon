---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code, and hand the whole spec off uncommitted for review."
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec.

The issue tracker should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`. How this repo expresses claim, branch and states is in `docs/agents/issue-tracker.md`, "Implementation operations".

The goal is the entire spec implemented on a single **integration branch**, then handed off as uncommitted changes for the human to review and commit.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, and previous commits. Don't duplicate information already available via pointers.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

## Steps

1. Read the spec and tickets to understand the task graph.

2. (optional) Use an **exploration subagent** to conduct any exploration required by the tickets - relevant codebase files or external documentation. Ensure the exploration subagent can save files - it should save its markdown notes in a directory outside the repo, accessible by all future subagents. This lets **implementer subagents** focus on implementation rather than exploration.

3. The integration branch is the parent's branch (see "Implementation operations"). Check it out if it exists, otherwise create it from an up-to-date `main`. Its working tree must be clean: uncommitted changes there are earlier work awaiting the human's review, so stop and ask rather than stash, commit or discard them. Record the branch tip as the **base**; step 8 returns to it. If the parent has not started, move it to in-progress. Open no PR: the human opens it after committing.

4. Use **implementer subagents** to implement each ticket, each in its own worktree on its own branch. Each implementer subagent:
   - claims its ticket (see "Implementation operations") before any other work;
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - prepares the worktree: `pnpm install --frozen-lockfile`, then copies `apps/web/.env` and `packages/database/.env` from the main checkout;
   - calls the Skill tool with `tdd` to build the ticket;
   - merges the integration branch tip into its own branch before reporting done

   Every worktree shares one development database, so run at most one ticket that changes `schema.prisma` at a time.

5. Once an **implementer subagent** completes, merge its work to the integration branch with a **merger subagent**.

6. If this changes the **frontier** of available tickets, kick off more **implementer subagents** to work on the new tickets. This allows for maximum concurrency.

7. Once all tickets are complete, call the Skill tool with `code-review` on the integration branch, with `main` as the fixed point. Fix all issues raised by the code review in a single **implementer subagent**, and merge its work.

8. Hand off, uncommitted: on the integration branch, run `git reset --mixed <base>`. The whole spec now sits in the working tree as unstaged changes. From here on, never commit, stage or push. Leave every ticket in progress and assigned, and post one comment on each: what was built, how it was verified, and anything the review left open. The human moves tickets and the parent on after their review.

9. Clean up all **implementer subagent** worktrees and delete their ticket branches.
