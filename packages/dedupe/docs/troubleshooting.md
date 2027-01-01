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
