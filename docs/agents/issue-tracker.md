# Issue tracker: Linear

Issues and specs for this repo live in Linear, in Kendrick's personal workspace on the **Kendrick Johnson** team, inside the Linear **project named after this repo's root folder** (the last segment of the working directory). Every project started from this template copies this file, so the folder name is what keeps each project's queue separate: an issue is routed with `team: "Kendrick Johnson"` and `project` set to the folder name.

Operate on Linear through the `linear-personal` MCP server declared in this repo's `.mcp.json` (project scope, gitignored). It runs `mcp-remote` with its own auth directory, so its sign-in belongs to the personal workspace alone. Its tools are `mcp__linear-personal__` followed by `get_workspace`, `list_teams`, `save_issue`, `get_issue`, `list_issues`, `save_comment`, `list_comments`, `list_issue_labels`, `create_issue_label`, or `list_issue_statuses`. The schemas are deferred: load them with `ToolSearch` (`select:mcp__linear-personal__save_issue,...`) before the first call.

## Confirm the workspace first

Other Linear servers can be present in the same session: the desktop app's connector is bound to the Miindy workspace, a different product, and exposes the same tool names under a connector-id prefix. Use `linear-personal` only. Before the first write of a session, call its `list_teams`: a team named **Kendrick Johnson** confirms the personal workspace. Any other result means stop and ask the user to re-authenticate `linear-personal` through `/mcp`, because a write to the wrong workspace files this repo's issues under another product.

## Conventions

- **Find or create the project**, once per session before the first write: `list_projects` with `query` set to the folder name. When nothing matches, `save_project` with `name` set to the folder name and `addTeams: ["Kendrick Johnson"]`.
- **Create an issue**: `save_issue` with `title`, `description` (Markdown, literal newlines), `team: "Kendrick Johnson"`, `project` set to the folder name, and `addLabels` for its labels. Omit `id`; passing it turns the call into an update.
- **Make an issue a sub-issue of a parent**: `save_issue` with `parentId` set to the parent's identifier, at creation or on an existing issue's `id`.
- **Read an issue**: `get_issue` with the identifier. Pass `includeRelations: true` when blocking edges matter. Comments come from `list_comments` with `issueId`.
- **List issues**: `list_issues` with `team: "Kendrick Johnson"`, `project` set to the folder name, and `fields: ["title", "status", "statusType", "labels", "assignee", "url", "parentId", "createdAt"]`, narrowed with `label`, `state`, `assignee`, `parentId`, or `query`. Archived issues stay out by default.
- **Comment**: `save_comment` with `issueId` and `body`.
- **Apply / remove labels**: `save_issue` with `id` and `addLabels` / `removeLabels`, both incremental. `labels` replaces the whole set.
- **Close**: `save_issue` with `id` and `state: "completed"` for finished work, or `state: "canceled"` for work that will not happen. `state` accepts a state type as well as a name, and the type survives renames; `list_issue_statuses` with `team: "Kendrick Johnson"` lists the team's names when one is needed.

### Identifiers

An issue's identifier is `<team key>-<number>`, and every tool that takes an issue accepts it in place of a UUID. Reference issues by identifier in commit messages and branch names so `/code-review` can fetch them. A bare `#42` is a GitHub pull-request or issue number; a Linear issue always carries its team key.

### Workflow states

State tracks execution, labels track triage: a new issue lands in the team's default state and stays there until work starts, and the triage roles in `triage-labels.md` ride on labels.

### Labels

Labels are workspace-wide. `list_issue_labels` shows what exists; `create_issue_label` with no `teamId` creates a missing one on first use. The triage set is specified in `triage-labels.md`, the wayfinder set below.

## Pull requests as a request surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

The GitHub repo, `namekendrick/hiighnoon`, is private, so no outside pull requests arrive to triage. Every request resolves to a Linear issue.

## When a skill says "publish to the issue tracker"

Create a Linear issue on the Kendrick Johnson team in this folder's project. Sub-issues of a spec are created with `parentId` set to the spec's identifier and `state: "Todo"`, with no assignee.

When `/to-spec` runs on an existing issue, such as a brief from the project's roadmap, publish the spec into that issue instead of creating a new one: post the issue's current description as a comment, replace the description with the spec, and add the `ready-for-agent` label. The issue keeps its identifier, blocking edges, milestone and branch, and becomes the parent that `/to-tickets` and `/implement-spec` work from.

## When a skill says "fetch the relevant ticket"

`get_issue` on the identifier, plus `list_comments` for the conversation history.

## Implementation operations

Used by `/implement` and `/implement-spec`. A **parent** is the spec issue; its sub-issues (`parentId` = the parent) are the tickets.

- **Claim**: `save_issue` with `id`, `assignee: "me"` and `state: "In Progress"`, the session's first write. If the parent is in `Backlog` or `Todo`, `save_issue` it to `In Progress` too.
- **Branch**: one branch per parent, named by the parent's `gitBranchName` (`get_issue` returns it, e.g. `kendrickd3johnson/kj-124-<slug>`). Every sub-issue builds on that branch. A sub-issue's own `gitBranchName` is never checked out unless the user asks for a separate branch.
- **Hand off**: leave the work uncommitted, the sub-issue in `In Progress` and assigned, and post a `save_comment` summarising what was built and how it was verified. Never move a sub-issue to `In Review` or `Done`; `In Review` marks the parent once its PR opens, and both transitions are the human's.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets. Linear expresses every one of these natively.

- **Map**: an issue labelled `wayfinder:map`, holding the Destination / Notes / Decisions so far / Not yet specified / Out of scope body. Create with `save_issue` and `addLabels: ["wayfinder:map"]`.
- **Child ticket**: an issue with `parentId` set to the map's identifier; Linear sub-issues are the canonical parent/child link. Label it `wayfinder:<type>` (`wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling`, `wayfinder:task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: Linear's native issue relations. `save_issue` on the blocked ticket with `blockedBy` listing the blocker identifiers; `removeBlockedBy` removes one. A ticket is unblocked when every blocker is in a completed or canceled state.
- **Frontier query**: `list_issues` with `parentId` set to the map and `fields: ["title", "statusType", "assignee", "labels"]`. Drop anything assigned (claimed) or in a completed or canceled state, then `get_issue` with `includeRelations: true` on the survivors and drop any with an open blocker. First in map order wins.
- **Claim**: `save_issue` with `id` and `assignee: "me"`, the session's first write.
- **Resolve**: `save_comment` with the answer, `save_issue` to `state: "completed"`, then append a context pointer (one-line gist + Linear URL) to the map's Decisions so far. Use `save_issue`'s `patch` field on the map so the edit is surgical instead of rewriting the whole body.

### Wayfinder labels

Create each with `create_issue_label` (no `teamId`) on first use:

| Name                  | Color     | Description                                                                        |
| --------------------- | --------- | ---------------------------------------------------------------------------------- |
| `wayfinder:map`       | `#5E6AD2` | A wayfinder map — the canonical shared artifact for one wayfinding effort.         |
| `wayfinder:research`  | `#26B5CE` | AFK ticket — resolved by a /research subagent surfacing facts a decision waits on. |
| `wayfinder:grilling`  | `#F2C94C` | HITL ticket — resolved by conversation via /grilling and /domain-modeling.         |
| `wayfinder:prototype` | `#BB87FC` | HITL ticket — resolved by building a cheap concrete artifact to react to.          |
| `wayfinder:task`      | `#95A2B3` | Manual work that must happen before a decision can be made.                        |
