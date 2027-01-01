# @softistx/dedupe

Find the records an application holds twice, merge them, and undo a merge.
Describe a record type, fetch a few candidates from your own store with blocking
keys, and score each pair with the reasons field by field. No database, no
framework, no AI: matching and planning are pure functions, and a merge writes
only through ports you give.

| Import | What |
| --- | --- |
| `@softistx/dedupe` | `defineRecordType`, `defineMerge`, `createMergeExecutor`, the default normalisers, `DedupeError`, and the types |
| `@softistx/dedupe/testing` | `memoryPorts`: the ports kept in memory, for the specs of your rules |

## Install

```sh
bun add @softistx/dedupe
```

It has no dependency and uses `node:crypto` for fingerprints (Bun, Node, Deno).
The `typescript` peer is only for the shipped types.

## Describe a record type

```ts
import { defineRecordType } from '@softistx/dedupe';

interface Contact {
  firstName?: string;
  lastName?: string;
  birthDate?: string; // YYYY-MM-DD
  phone?: string;
  email?: string;
  vatNumber?: string;
}

export const contacts = defineRecordType<Contact>({
  fields: {
    firstName: { compare: 'text', weight: 2 },
    lastName: { compare: 'text', weight: 3 },
    birthDate: { compare: 'date', weight: 3 },
    phone: { compare: 'phone', weight: 2 },
    email: { compare: 'exact', weight: 2 },
    vatNumber: { compare: 'identifier', weight: 4, rulesOut: true },
  },
  names: { first: 'firstName', last: 'lastName' },
  dismissal: ['firstName', 'lastName', 'birthDate', 'vatNumber'],
  blocking: [
    ['lastName', 'birthDate'],
    ['phone'],
    ['email'],
  ],
});
```

A description that cannot work throws `DedupeError` at once, naming the option.

## Fetch candidates

Store the keys of each record in an indexed field, and look a record's
candidates up by any of them:

```ts
const keys = contacts.blockingKeys(record);
// await store.find({ dedupeKeys: { $in: keys } })
```

A key holds the normalised values it was made from: protect it like the record.

## Score a pair

```ts
const a = { firstName: 'Sam', lastName: 'Lefèvre', birthDate: '1990-03-04', email: 'sam@example.com' };
const b = { firstName: 'sam', lastName: 'Lefevre', birthDate: '1990-03-04', email: 'Sam@example.com' };
const match = contacts.score(a, b);
// { score: 1, level: 'strong', coverage: 0.625, ruledOut: false, reasons: [...] }
```

`level` is `strong`, `possible` or `none`. `reasons` give, for each field, its
name and the kind of difference (`same`, `typo`, `swapped`, `different`,
`missing`), never a value. `score(a, b)` and `score(b, a)` are the same.

## Twins

With `names` declared, two records whose first names are not the same are never
a strong match, even when everything else is: twins share a last name, a birth
date, often a phone. A typo in a first name therefore gives `possible`.

## Dismissed pairs

Keep the fingerprint with a pair somebody marked "not duplicates". Offer the
pair again only when the fingerprint differs. List in `dismissal` the fields
whose change should bring it back (default: every declared field), and protect
the fingerprint like the record:

```ts
const print = contacts.fingerprint(a, b);
// save { ids: [a.id, b.id], print }
const stillDismissed = saved.print === contacts.fingerprint(a, b);
```

More in [`docs/`](./docs/README.md).

## Merge two records

```ts
import { createMergeExecutor, defineMerge } from '@softistx/dedupe';

const contactMerge = defineMerge<Contact & { id: string; blocked?: boolean }>({
  id: (contact) => contact.id,
  fields: ['firstName', 'lastName', 'birthDate', 'phone', 'email', 'vatNumber'],
  rules: [{ code: 'BLOCKED', refuses: (a, b) => !!(a.blocked || b.blocked) }],
});

const plan = contactMerge.planMerge(a, b); // pure: what would be kept, what differs
const executor = createMergeExecutor(contactMerge, ports); // your store, journal, lease…
const preview = await executor.execute(plan); // a dry run: nothing is written
const done = await executor.execute(plan, { apply: true });
await executor.undo(done.mergeId as string, { apply: true });
```

The other record is closed and points to the kept one, never deleted. The
journal holds record values: **it is personal data** when the records are. See
[Merging](./docs/guide/merging.md) for the ports, the order of the steps and
what an undo leaves in place.
