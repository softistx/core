# Merging and undoing

A merge keeps one record, moves to it everything that referred to the other, and
closes the other. It never deletes. It writes only through the ports you give.

## Describe the merge

```ts
import { defineMerge } from '@softistx/dedupe';

interface Product {
  id: string;
  label?: string;
  barcode?: string;
  archived?: boolean;
  version: number;
}

export const productMerge = defineMerge<Product>({
  id: (product) => product.id,
  fields: ['label', 'barcode'],
  rules: [
    { code: 'ARCHIVED', refuses: (kept, closed) => !!(kept.archived || closed.archived) },
  ],
  revision: (product) => String(product.version),
});
```

- `fields` are the fields a merge carries over. The id is never one of them.
- `rules` forbid a merge. Each code is stable, for your messages.
- `revision` changes whenever the record does. Without it, a hash of the whole
  record as the store gives it is used: give `revision` when the record has a
  field that changes on its own (a last seen date), or every plan goes stale.

## Plan

```ts
const plan = productMerge.planMerge(a, b);
```

`planMerge` writes nothing and answers plain data, with no record value:

- `proposedKeptId`: the record with the most fields filled; on a tie, the one
  whose id sorts first. `planMerge(a, b)` and `planMerge(b, a)` are the same.
  Keep the other with `{ keep: id }`.
- `fields`: only those that differ. `fill` means one record has no value
  (absent, `null`, a blank text, an empty list): it takes the other's without a
  question. `conflict` means both have one: the kept record's wins, unless you
  say `{ take: { label: otherId } }`.
- `refusals`: the codes of the rules that refuse. Such a plan cannot be executed.

## Give the ports

`MergePorts<R>` is what a merge touches. No write may be partly applied, and each
may be called again with the same arguments after a crash.

| Port | Methods |
| --- | --- |
| `store` | `load(id)`, `write(id, { set, unset })`, `close(id, keptId)`, `reopen(id)` |
| `references` | one `{ kind, list(recordId), move(ids, from, to) }` per kind |
| `journal` | `create(entry)`, `save(entry)`, `get(mergeId)`, `list(recordId)` |
| `lease` | `take(ids, holder, now, expiresAt)`, `renew(ids, holder, expiresAt)`, `release(ids, holder)` |
| `clock` | `now()` |

- `store.load` answers `{ record, mergedInto }`. `close` marks the record, and
  your application must then refuse to use it and follow `mergedInto`.
- A reference id names **one reference**: it points at one record and stays the
  same when moved. Two columns that hold a reference are two sources. A record
  that refers to both (a list holding the two ids) needs one id per link.
- `move` changes only those of `ids` that refer to `from`.
- `journal` gives values back with their types (a `Date` as a `Date`).
- `lease.take` takes every id or none, atomically, and `renew` succeeds only
  while every id is still marked with this holder. Two kinds of record sharing
  one lease store need distinct ids.

## Execute

```ts
const executor = createMergeExecutor(productMerge, ports, { leaseMs: 60_000 });
const preview = await executor.execute(plan);
// { action: 'merge', dryRun: true, keptId, closedId, fields: ['barcode'], references: { orders: 12 } }
const done = await executor.execute(plan, { apply: true });
```

The call is a dry run unless `apply` is `true`. Under the lease, both records are
read and planned again: a record changed since the plan stops with `STALE_PLAN`,
and the rules are asked again.

## Order of the steps

A merge:

1. take the lease on both records;
2. check: no merge of either is unfinished, neither is closed, neither changed,
   no rule refuses;
3. read the values of both records and what refers to each;
4. `journal.create`: status `merging`, the former values of the merged fields of
   both records, what the kept record already had;
5. `store.close` the other record;
6. `store.write` the kept record;
7. for each kind: `journal.save` the ids to move, then `move` them;
8. `journal.save`: status `merged`;
9. release the lease.

An undo:

1. take the lease on both records and check the order (below);
2. `journal.save`: status `undoing`;
3. for each kind, `move` back the ids of the journal;
4. `store.write` the kept record's former values;
5. `store.reopen` the closed record;
6. `journal.save`: status `undone`, with what was left in place;
7. release the lease.

The lease is renewed before every write. The journal says what a step will do
before it does it.

## After a crash

The entry stays `merging` or `undoing`, and both records refuse another merge
(`MERGE_UNFINISHED`, with the `mergeId`). Once the lease has expired:

```ts
const unfinished = (await ports.journal.list(recordId)).find(
  (entry) => entry.status === 'merging' || entry.status === 'undoing',
);
if (unfinished) await executor.resume(unfinished.id);
```

`resume` finishes what was started. A merge that stopped half way can also be
undone directly with `undo`. A crash before step 4 wrote nothing: run the merge
again.

## Undo

```ts
const preview = await executor.undo(mergeId); // dry run
const report = await executor.undo(mergeId, { apply: true });
```

There is no time limit: the journal is enough. An undo moves back only what the
merge moved, restores the fields the merge wrote, and reopens the closed record.

**A later edit is kept.** A field edited after the merge stays as it is now, and
is listed in `report.later` for a person to sort:

```ts
[
  { type: 'field', record: 'kept', field: 'label' },
  { type: 'reference', kind: 'orders', id: 'o-91' },
]
```

A `reference` entry is something that refers to the kept record and did not
before the merge, nor came with it. It stays on the kept record. A moved
reference that was since removed or pointed elsewhere is left alone.

**Merges that build on each other are undone newest first.** `UNDO_OUT_OF_ORDER`
refuses the older one when:

- its kept record was later merged into another (B into A, then A into C: undo
  the second, then the first);
- a later merge into the same record wrote a field this one wrote.

Two merges into one record that wrote different fields go in any order.

## What the lease does not cover

The lease keeps merges and undos apart. It does not stop your application: an
edit made between the read and the write of one field during a merge or an undo
can be overwritten. Where that matters, refuse edits of a record while its
journal has an unfinished entry or its lease is held. Keep `leaseMs` longer than
your slowest single write.

## The journal is personal data

An entry holds the former values of both records and the ids of what refers to
them. Protect it like the records, and include it in your access and erasure
rules. Removing an entry removes the undo. The reports and the errors of this
package hold no record value; an error thrown by one of your ports is passed on
as it is.

## Test your rules

```ts
import { memoryPorts } from '@softistx/dedupe/testing';

const memory = memoryPorts<Product>({
  records: { p1: { id: 'p1', label: 'Lamp', version: 1 }, p2: { id: 'p2', version: 1 } },
  references: { orders: { o1: 'p2' } },
});
const executor = createMergeExecutor(productMerge, memory.ports);
```
