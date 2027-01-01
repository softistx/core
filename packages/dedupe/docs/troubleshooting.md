# Troubleshooting

Each entry is headed by the start of the message you get.

## `fields: declare at least one field`

The description has no field. Add the fields that tell two records apart.

## `fields.<name>.compare: use one of exact, text, date, phone, identifier`

```ts
fields: { label: { compare: 'text', weight: 1 } }
```

## `fields.<name>.weight: give a number above 0`

A field that should not count is left out of `fields`.

## `fields.<name>.rulesOut: only a field compared as identifier has it`

```ts
vatNumber: { compare: 'identifier', weight: 4, rulesOut: true }
```

## `names.first: "<name>" is not declared in fields` (or `names.last`, `blocking[<n>]`)

Every field that `names` or a blocking rule uses must be in `fields`.

## `names: first and last must be two different fields`

Name two fields, or leave `names` out.

## `blocking: give at least one rule`

```ts
blocking: [['email']]
```

## `blocking[<n>]: give at least one field`

Remove the empty rule or fill it.

## `blocking[<n>].prefix: give a whole number above 0`

```ts
blocking: [[{ field: 'label', prefix: 4 }]]
```

## `thresholds: give 0 <= possible <= strong <= 1` (or `coverage:`)

A level set alone is merged with the default of the other one.

## `fields.<name>: the value is not a string, number, boolean or Date`

Code `INVALID_VALUE`. The record holds a list or an object there:

```ts
phone: { compare: 'phone', weight: 2, get: (contact) => contact.phones?.[0] }
```

## A pair is never found

No message. `blockingKeys` of the two records share no key: add a rule on other
fields, or a `prefix` rule for the ones with typos.

## A date is one day early

A `Date` is read as its UTC day. One built at local midnight east of UTC is the
day before. Give the field a `get` that answers `YYYY-MM-DD`:

```ts
birthDate: { compare: 'date', weight: 3, get: (contact) => contact.birthDay }
```

Here `birthDay` is the day as it was entered, a `YYYY-MM-DD` string.

## `dismissal: give at least one field, or leave it out`

Without `dismissal`, every declared field counts. A name that is not in `fields`
is refused too: `dismissal[<n>]: "<name>" is not declared in fields`.

```ts
dismissal: ['lastName', 'birthDate']
```

## A date is always `missing`

Only `YYYY-MM-DD` (with an optional time) and `Date` are read. Convert in
`get()`.

## `planMerge: give two different records`

Code `SAME_RECORD`. Both records have the same id. Drop the pair of a record with
itself from your candidates.

## `fields: list at least one field` (or `fields[<n>]`, `rules[<n>]`)

Code `INVALID_MERGE`. `defineMerge` needs fields, each named once, and rules with
distinct codes.

## `leaseMs: give a number above 0`, `references: give one source per kind`

Code `INVALID_MERGE`, from `createMergeExecutor`. Fix the option, or join the two
sources of one kind into one.

## `keep: give the id of one of the two records`, `take.<field>: choose a field that is a conflict`

Code `INVALID_CHOICE`. `take` only settles a field that both records fill with
different values. Plan once without choices to see them.

## `the rules of the application refuse this merge`

Code `REFUSED`; `error.refusals` holds the codes of your rules. Change what the
rule reports, then plan again.

## `a record of the merge is not in the store`

Code `RECORD_NOT_FOUND`. A record was deleted, or the plan names another
environment. Restore it from a backup before an undo.

## `one of these records was already merged into another`

Code `RECORD_CLOSED`. Follow `mergedInto` and plan with that record.

## `a record changed since it was planned`

Code `STALE_PLAN`. Load both records again and call `planMerge` again. If it
happens at every call, a field changes on its own: give `defineMerge` a
`revision`, or make `store.load` answer the same shape as the records you plan.

## `another merge or undo holds one of these records`

Code `LEASE_HELD`. Try again later. After a crash, the lease ends after
`leaseMs`.

## `the lease expired and was taken over`

Code `LEASE_LOST`. A write took longer than `leaseMs`. Raise it, then
`resume(mergeId)`.

## `the journal has no such merge`

Code `MERGE_NOT_FOUND`. Take the `mergeId` from the report of `execute`, or from
`journal.list(recordId)`.

## `a merge or an undo of one of these records stopped half way`

Code `MERGE_UNFINISHED`, with `error.mergeId`. Call `resume(error.mergeId)`.

## `a later merge stands on this one`

Code `UNDO_OUT_OF_ORDER`. Undo the later merge first; `error.mergeId` names it
when the journal knows it.

## `references: add the source of kind "<kind>"`

Code `UNKNOWN_REFERENCE_KIND`. The journal moved references of a kind the
executor no longer has. Keep a source for every kind that was ever merged.

## `references "<kind>": one id refers to both records`

Code `AMBIGUOUS_REFERENCE`. `list` answered one id for both records, so an undo
could not tell which reference to give back. Give each link its own id (the
join row, not the document that holds it), or make each column its own source.

## `the kept record changed at every write`

Code `RECORD_BUSY`, with `error.mergeId`. Five writes in a row were refused: the
record is being edited without a pause, or `store.write` never matches. Check
that it compares the very `version` that `load` gave, then call
`resume(error.mergeId)`.
