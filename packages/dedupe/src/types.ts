/**
 * How two values of a field are compared. `date` reads a `Date` as its UTC day:
 * one built at local midnight east of UTC is the day before. Give such a field
 * a `get` that answers `YYYY-MM-DD`.
 */
export type Comparison = 'exact' | 'text' | 'date' | 'phone' | 'identifier';

/** The kind of difference between two values of a field. Never the values. */
export type Difference = 'same' | 'typo' | 'swapped' | 'different' | 'missing';

/** How sure the match is. */
export type MatchLevel = 'none' | 'possible' | 'strong';

export interface FieldSpec<R> {
	compare: Comparison;
	/** How much the field counts, above 0. */
	weight: number;
	/** Reads the value; `record[name]` when absent. */
	get?: (record: R) => unknown;
	/** Replaces the comparison's default normaliser. An empty answer means "no value". */
	normalise?: (value: string) => string;
	/** No strong match unless both records hold the same value. */
	requiredForStrong?: boolean;
	/** For an `identifier`: two different values rule the pair out. */
	rulesOut?: boolean;
}

/** One part of a blocking rule: a field, or the first characters of one. */
export type BlockingPart<K extends string> = K | { field: K; prefix: number };

export interface Thresholds {
	possible: number;
	strong: number;
}

/** A key of the record, or the name of a field read through `get`. */
type FieldName<R> = (keyof R & string) | (string & {});

export interface RecordTypeConfig<R extends object> {
	/** Named after a key of the record, or any name for a field with a `get`. */
	fields:
		| Partial<Record<keyof R & string, FieldSpec<R>>>
		| Record<string, FieldSpec<R> & { get: (record: R) => unknown }>;
	/**
	 * The two name fields. They are also compared crosswise, and a strong match
	 * needs the same first name on both records.
	 */
	names?: { first: FieldName<R>; last: FieldName<R> };
	/** Each rule gives a key when all its parts have a value. */
	blocking: readonly (readonly BlockingPart<FieldName<R>>[])[];
	/**
	 * The fields whose change brings a dismissed pair back: what `fingerprint`
	 * covers. Their order does not matter. Default: every declared field.
	 */
	dismissal?: readonly FieldName<R>[];
	/** Lowest score of each level. Default `{ possible: 0.7, strong: 0.9 }`. */
	thresholds?: Partial<Thresholds>;
	/**
	 * Lowest share of the total weight that both records must hold a value for,
	 * per level. Default `{ possible: 0.3, strong: 0.6 }`.
	 */
	coverage?: Partial<Thresholds>;
}

export interface Reason {
	field: string;
	difference: Difference;
}

export interface Match {
	/** 0 to 1, over the fields both records hold. */
	score: number;
	level: MatchLevel;
	/** Share of the total weight that was compared, 0 to 1. */
	coverage: number;
	/** An identifier differs: these are two records. */
	ruledOut: boolean;
	/** One per declared field, in the order of the declaration. */
	reasons: Reason[];
}

export interface RecordType<R extends object> {
	/** Keys to store with a record and to look candidates up by. */
	blockingKeys(record: R): string[];
	score(a: R, b: R): Match;
	/**
	 * The same for `(a, b)` and `(b, a)`; changes when a field of `dismissal`
	 * does (any declared field without that option).
	 */
	fingerprint(a: R, b: R): string;
}
