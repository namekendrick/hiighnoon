---
name: implement
description: "Implement a ticket on its parent spec's branch and hand the work off uncommitted for review."
disable-model-invocation: true
---

# Implement

Build the work a ticket describes. How this repo expresses the tracker operations below (claim, branch, states) is in `docs/agents/issue-tracker.md`, "Implementation operations". If that file is missing, tell the user to run `/setup-matt-pocock-skills`.

## 1. Claim the ticket

Fetch the ticket and its comments, and state its title before starting. If the reference is ambiguous, ask. If it has a parent, fetch the parent too: the spec lives there, and so does the branch.

**Claim first, before any other work**: assign the ticket to the dev driving it and move it to the tracker's in-progress state. The assignment is the claim, so a concurrent session skips it. If the parent has not started, move the parent to in-progress as well; it tracks the branch's whole life.

Argument shapes:

- A ticket identifier or URL: that ticket is the unit of work; its parent owns the branch.
- A spec issue with no sub-tickets: the spec is both the ticket and the parent.
- Prose with nothing on the tracker: build on the current branch; there is nothing to claim.

## 2. Check out the parent's branch

**One branch per parent.** Every sub-ticket of a spec lands on the spec's branch. A sub-ticket never gets a branch of its own unless the user asks for one.

- Resolve the parent's branch name from the tracker (Linear supplies `gitBranchName`).
- If it exists locally, check it out. If it exists only on the remote, track it. Otherwise create it from an up-to-date `main`.
- Uncommitted changes already on that branch are earlier tickets awaiting the human's review. Build on top of them. Never stash, reset, discard or reformat them.

## 3. Build

Apply [CLAUDE.md's code-comment policy](../../../CLAUDE.md#code-comments) while building, then check comments in the diff before handoff.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Once done, call the Skill tool with "code-review" to review the work, with `main` as the fixed point. The review reads the working tree, so uncommitted work is covered.

## 4. Hand off, uncommitted

**Never commit, stage or push.** The human reviews the diff in their IDE and commits it themselves. This holds on every branch, including one this session created.

Leave the ticket **in progress**, assigned. The human moves it on after their review. The review state belongs to the parent, and only when its PR opens.

Post one comment on the ticket: what was built, how it was verified (which suites ran and their result), and anything the review left open. Do not edit the parent's body or state beyond step 1.
