# Matching

## Comparisons

| `compare` | Normalised to | Differences |
| --- | --- | --- |
| `exact` | lower case, trimmed | `same`, `different` |
| `text` | lower case, no accents, punctuation as spaces; spaces do not count | `same`, `typo`, `different` |
| `date` | `YYYY-MM-DD`, from an ISO string or a `Date` (its UTC day) | `same`, `swapped` (day and month), `typo` (one digit), `different` |
| `phone` | digits, `+` kept | `same`, `different` |
| `identifier` | letters and digits, upper case | `same`, `different` |

A `text` of 4 to 7 characters tolerates one edit, from 8 two; two neighbours
inverted count as one edit. A national phone number (`06 12 34 56 78`) is the
same as an international one that ends with it (`+33 6 12 34 56 78`) when they
share at least 8 digits. A date in another format is `missing`: give the field
a `get()` or a `normalise()`.

```ts
fields: {
  releasedOn: {
    compare: 'date',
    weight: 1,
    get: (product) => product.release?.date,
  },
  label: {
    compare: 'text',
    weight: 2,
    normalise: (value) => value.toLowerCase().replace(/\bthe\b/g, '').trim(),
  },
}
```

`normalise` replaces the default of the comparison: it must answer the form the
comparison expects. The defaults are exported (`normaliseText`,
`normaliseExact`, `normaliseIdentifier`, `normalisePhone`, `normaliseDate`).
A value that is a list or an object throws `INVALID_VALUE`: answer one value
from `get()`.

## Score, coverage and level

`score` is the weighted similarity of the fields **both** records hold, from 0
to 1. `coverage` is the share of the total weight those fields make: two records
that only share a last name score 1 on very little.

| Level | Needs |
| --- | --- |
| `strong` | score at least `thresholds.strong` (0.9), coverage at least `coverage.strong` (0.6), every `requiredForStrong` field equal |
| `possible` | score at least `thresholds.possible` (0.7), coverage at least `coverage.possible` (0.3) |
| `none` | anything else |

`rulesOut: true` on an `identifier` field makes two different values final:
score 0, level `none`, `ruledOut: true`. A missing identifier rules nothing out.

`requiredForStrong: true` keeps a pair at `possible` unless both records hold
the same value in that field. The first name of `names` has it already.

## Swapped names

With `names`, the two fields are also compared crosswise. When that reading is
better, both are reported `swapped`.

## Blocking rules

Each rule lists fields; a record gets one key per rule whose parts all have a
value. `{ field, prefix }` keeps the first characters, so that a typo later in
the value does not lose the candidate:

```ts
blocking: [
  ['barcode'],
  [{ field: 'label', prefix: 4 }, 'brand'],
]
```

Name fields also give the keys of the swapped reading. A phone number is cut to
its last 8 digits. A typo inside a key loses that key: give several rules on
different fields.

## Fingerprints

`fingerprint(a, b)` is a SHA-256 over the normalised values of every declared
field of both records, the same in either order. Writing a value another way
(case, accents where the comparison drops them) does not change it. Adding or
removing a declared field does: dismissed pairs are offered again once. It is
derived from the values: store it as personal data when they are.
