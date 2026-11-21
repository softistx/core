---
name: plan-the-roadmap
description: >-
  The planning cycle of the nxgt repositories: discover candidates (the
  improvement-scout or the queue-refiller, and the owner's requests), frame each as a roadmap entry
  in the package's docs/roadmap.md, plan it with a Plan agent, validate the
  owner decisions through interactive questions with recommendations, queue
  what is approved, then execute through work-autonomously and ship. Use when
  the work queue runs dry, when the owner asks for something new or asks what
  comes next for a package, or when a roadmap entry needs a plan before it can
  be queued.
---

# Skill: Plan the roadmap

## Purpose

`work-autonomously` finishes what is queued. This skill decides what gets
queued next, so an empty queue leads to a plan the owner approves in a few
clicks rather than to a stop. It never starts work: its output is approved
queue items, and `work-autonomously` does the rest.

## Vocabulary, stated once

| term | what it is | where it lives |
| --- | --- | --- |
| **candidate** | something that might be worth doing, not yet framed | the scout's report, or the owner's request |
| **roadmap entry** | a candidate phrased as what a consumer of the package gets | `docs/roadmap.md` of that package, under Now, Next, Later, Not planned or Shipped |
| **plan** | how an entry gets done: steps, files, public API, tests, docs | the Plan agent's output, summarised in the queue item |
| **owner decision** | a choice in a plan that only the owner can make | an `AskUserQuestion`, recommended option first |
| **queue item** | an accepted plan, ready to execute | the work queue, under *In flight* |
| **queued** | said of a queue item that is in *In flight* or *Blocked on the user* — accepted and not done | the work queue |

The two files, and why there are two:

- **Roadmaps are per package and public**: `packages/<name>/docs/roadmap.md`
  in whichever repository holds the package — or `docs/roadmap.md` at the root
  of a single-package repository. They ship to npm, so the rules of
  `nxgt-docs:keep-docs-current` apply: no dates, no private names, phrased for
  a consumer.
- **The queue is private and per project**: the owner's memory file
  `~/.claude/projects/<project>/memory/work-queue.md` of the project the
  session runs in — the same file `work-autonomously` works, with the
  sections *Assumed, not answered*, *In flight*, *Blocked on the user*,
  *Proposed, not approved*, *Done*. `ls ~/.claude/projects/*/memory/work-queue.md` lists every
  project's; the one whose project matches the checkout is this session's.
  An item may name several repositories; it still lives in this one file.

A roadmap entry says *what* a consumer gets; the queue item says *how, where,
and which PR*. Each names the other: the queue item names the package and the
entry's bold name; the entry never names the queue.

## The cycle

Eight steps — the same numbering the crew docs (`docs/crew.md`) use when it aligns this
cycle across sessions.

### 1. Discover

Gather the candidates:

- run the **`improvement-scout`** agent — it writes into *Proposed, not
  approved*, with evidence. When the owner has said to keep going, the
  **`queue-refiller`** has usually run already (`work-autonomously`
  section 5): what it put in *Proposed, not approved* is the candidate list,
  and what it put in *In flight* is already approved by mandate — do not
  ask about it again;
- take the **owner's requests**: what he asked for in this conversation, and
  what already sits in *Proposed, not approved* or in a roadmap's Next and
  Later;
- read the queue first, so a candidate that is already queued, blocked or done
  is not proposed twice.

### 2. Frame each candidate as a roadmap entry

Run the **`roadmap-keeper`** agent (plugin `nxgt-docs`) on the package the
candidate concerns, with the candidates as the caller's plan. It writes each as
an entry under **Next** or **Later** of that package's `docs/roadmap.md` —
**bold name** and what a consumer gets, in one sentence. A candidate that is
not consumer-facing (a CI step, a script, a refactor) has no roadmap entry; it
goes straight to step 3, and its queue item says so.

A candidate the owner has already refused goes to **Not planned**, with the
reason, so it is not proposed again.

### 3. Plan each entry

Run a **`Plan`** agent with `model: "opus"` per entry ("Opus plans and
reviews, Sonnet and Haiku write the code", "Token economy" in `~/.claude/CLAUDE.md`) — in parallel when the
entries are independent. Ask it for:

1. the steps, smallest coherent slice first;
2. the files it touches, per repository;
3. the public API it adds or changes, and whether that is a breaking change;
4. the tests that prove it, and the repository's green bar;
5. the docs — README section, `docs/` guide, troubleshooting entry;
6. **the owner decisions**: every choice the plan cannot make on its own, each
   with the options, what each costs, and its recommendation.

A plan whose only owner decision is "should we do this at all" still has that
one.

### 4. Validate with the owner

**Unless `NXGT_CREW_DISABLE=1`**, run `/crew align` first: it reads the
roadmaps and announced plans of every live session, and flags an entry another
session already planned, a plan waiting on another session's release, or an
entry already Shipped or Not planned. What it finds goes into the question, so
the owner decides knowing what the other sessions do. With the crew part off,
skip this.

Then ask the owner decisions with `AskUserQuestion`, as `work-autonomously`
section 4 says (which defers to "Questions to the owner" in
`~/.claude/CLAUDE.md`): the recommended option first, what each option costs,
a preview when the options are shapes. Group up to four per call, most consequential
first.

An entry whose plan includes an irreversible or outward-facing step — deleting
data, force-pushing, the first publish of a package, spending money, messaging
anyone off this machine — is labelled `(Irreversible)` and waits for an
explicit answer. Keep planning the other entries meanwhile.

- **Accepted** → step 5.
- **Refused** → `roadmap-keeper` moves the entry to **Not planned**, with the
  owner's reason.
- **Deferred** → the entry stays in Next or Later; nothing is queued.

### 5. Queue the accepted entries

**First make the plan issues and a roadmap entry** ("Plans become issues and a
roadmap", `~/.claude/CLAUDE.md`), before any queue line or branch: one GitHub
issue per slice (or one tracking issue listing them) on the repository that
does the work, and `roadmap-keeper` writes the effort's entry in
`docs/roadmap.md`. An owner answer that changes the plan edits both. A plan
that lives only in the queue is not finished.

Write each accepted plan into *In flight* as a queue item, most-blocking
first: one line with the repository, the package, the issue number (`#n`), the roadmap entry's bold
name, the decisions the owner took, and the first step. Remove it from
*Proposed, not approved* if it was there.

**A sliced entry** — one the plan splits over several PRs — gets one queue
item per slice, each carrying a marker: `slice k of n` for every slice but
the last, and `last slice` for the one whose changeset completes the entry.
The marker is what tells `roadmap-keeper` whether a changeset promotes the
entry to **Shipped**, and what the auditor reads to tell an entry in step from
one left behind.

**Unless `NXGT_CREW_DISABLE=1`**, run `/crew align` again — the other sessions
may have moved while the owner answered — then record each queued entry, so
other sessions read it as taken:

```bash
/crew announce --kind plan --entry "<bold name>" --scope <repo|package> --needs <pkg@version> "<text>"
```

`--entry` is the bold name exactly as in `docs/roadmap.md`; `--needs` names a
release the entry waits on, and is left out when there is none. **Record only
after the owner has accepted** — an announcement made before his answer is a
claim nobody approved. With the crew part off, skip this.

**When an accepted entry is let go** — the owner drops or defers it later, or
it goes to another session after an alignment — withdraw it, **every slice of
it** that is still queued. First its announcement, so other sessions stop
reading it as taken:

```bash
/crew announce --kind plan --entry "<bold name>" --scope <repo|package> --drop
```

with the same entry and scope it was announced with. Then the queue:

- **Before its branch is cut**, remove the queue item.
- **After its branch is cut**, close its PR if one is open, delete the
  branch, and move the item under *Done* as `- [x] … withdrawn — <reason>`
  rather than deleting it, so the branch and the PR number stay traceable.
  The auditor does not report it: see **withdrawn** in `work-queue-auditor`'s
  findings table.

The roadmap, when the owner let it go:

- if the move to **Now** reached `develop` (an earlier slice merged), have
  `roadmap-keeper` move the entry back to **Next** or **Later**, or to **Not
  planned** with his reason, **in its own docs PR**;
- if it did not — the only **Now** move sat in the PR just closed — the
  roadmap on `develop` never changed, and there is nothing to move back.

When another session took it, leave the roadmap to that session. Without
the crew part off, skip the announcement.

### 6. Execute

Keep the issues and the roadmap current as the work goes: a slice PR says
`Fixes #n` (a PR into `feat/*` does not auto-close it, so close the issue on
merge and tick the tracking issue); an added, dropped or redrawn slice is
edited on the issues in the same step; the entry moves Next → Now → Shipped.

`work-autonomously` takes each queue item: one branch, one PR, review then
docs, merged per the repository's `AGENTS.md`. The implementation of each slice
goes to an agent with `model: "sonnet"`, or `model: "haiku"` for a mechanical one
("Opus plans and reviews, Sonnet and Haiku write the code", "Token economy" in
`~/.claude/CLAUDE.md`, which also lists when Opus writes code), each slice by its own
fresh agent, stopped once its PR is merged and its issue closed ("One agent per
issue", same section). When the item's branch is cut,
`roadmap-keeper` moves the entry to **Now**, in that item's first PR. Each queue
item is a task that ends signalled (`work-autonomously` section 2, step 8, which cites
"Every finished task is signalled; the owner asks for `/clear`" in `~/.claude/CLAUDE.md`).

### 7. Verify

- **`green-bar-verifier`** on what landed;
- **`work-queue-auditor`** to reconcile the queue — including the roadmap
  against it, through its three findings **Now, nothing in flight**, **in
  flight, still Next** and **done, not Shipped**. They are defined once, in
  its table under "The roadmaps against the queue".

### 8. Ship

`roadmap-keeper` moves the entry to **Shipped**, with the version its
changeset produces, **in the PR whose changeset completes the entry**. A
changeset for one slice of a larger entry does not promote it; the entry stays
under **Now** until the last slice's.

When the queue runs dry again, the cycle starts over at step 1.

## Checking the cycle

```bash
ls ~/.claude/projects/*/memory/work-queue.md             # one queue per project
grep -n '^## ' packages/*/docs/roadmap.md                # every roadmap has its sections
grep -c '^- \[ \]' <queue>                                # approved and not done
```

A cycle that skipped a step shows as one of `work-queue-auditor`'s three
roadmap findings — **Now, nothing in flight**, **in flight, still Next**,
**done, not Shipped** — defined in its table under "The roadmaps against the
queue". Fix whichever side is wrong.
