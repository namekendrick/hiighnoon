# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

Edit the right-hand column to match whatever vocabulary you actually use.

`/triage` pairs every state role with one category role. Those label strings equal their names too: `bug` (something is broken) and `enhancement` (new feature or improvement).

## Applying these in Linear

Labels are workspace-wide and created on first use. `list_issue_labels` with `name` shows whether one exists; `create_issue_label` with `name`, `color`, `description`, and no `teamId` creates it. Use the meaning column as the description and these colors so the queue reads at a glance:

| Label             | Color     |
| ----------------- | --------- |
| `needs-triage`    | `#F2994A` |
| `needs-info`      | `#F2C94C` |
| `ready-for-agent` | `#4CB782` |
| `ready-for-human` | `#5E6AD2` |
| `wontfix`         | `#95A2B3` |
| `bug`             | `#EB5757` |
| `enhancement`     | `#26B5CE` |

Apply with `save_issue`'s `addLabels` and remove with `removeLabels`; both are incremental. A state transition is `removeLabels` on the old role and `addLabels` on the new one. `labels` replaces the issue's whole set, so it serves only a deliberate rewrite of every label on an issue.

Triage roles live on labels only. Linear's workflow states track execution and are untouched by triage, except that `wontfix` also closes the issue into the team's canceled state (see the close convention in `issue-tracker.md`).
