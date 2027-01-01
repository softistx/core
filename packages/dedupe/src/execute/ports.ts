/**
 * Everything a merge touches, given by the application. No method may be
 * partly applied, and each write may be called again after a crash.
 */
import type { MergeEntry } from './entry';

/** A change to one record: fields to set, and fields to remove. */
export interface FieldPatch {
	set: Record<string, unknown>;
	unset: string[];
}

export interface StoredRecord<R> {
	record: R;
	/** The record this one was merged into, when it is closed. */
	mergedInto?: string | null;
	/** Whatever changes at every edit of the record. Given back to `write`. */
	version?: unknown;
}

export interface RecordStore<R> {
	load(id: string): Promise<StoredRecord<R> | undefined>;
	/**
	 * Applies the patch only while the record still has `version`, in one
	 * atomic update: answers `false`, with nothing written, when it no longer
	 * has. A store without versions ignores it and answers `true`.
	 */
	write(id: string, patch: FieldPatch, version: unknown): Promise<boolean>;
	/** Marks `id` as merged into `keptId`, and refuses new uses of it. Never deletes. */
	close(id: string, keptId: string): Promise<void>;
	/** Removes the mark. Does nothing to a record that has none. */
	reopen(id: string): Promise<void>;
}

/** One kind of thing that refers to a record: invoices, comments, tags… */
export interface ReferenceSource {
	kind: string;
	/**
	 * The ids of what refers to the record. An id names one reference: it
	 * points at one record, and stays the same when it is moved. Two columns
	 * that hold a reference are two sources.
	 */
	list(recordId: string): Promise<readonly string[]>;
	/**
	 * Of `ids`, makes those that refer to `from` refer to `to`. The others are
	 * left alone: gone, already moved, or pointed elsewhere since.
	 */
	move(ids: readonly string[], from: string, to: string): Promise<void>;
}

/**
 * Where merges are written down. It holds record values, so personal data
 * when the records do. It must give values back with their types (a `Date`
 * as a `Date`).
 */
export interface MergeJournal {
	create(entry: MergeEntry): Promise<void>;
	/** Replaces the entry with the same id. */
	save(entry: MergeEntry): Promise<void>;
	get(mergeId: string): Promise<MergeEntry | undefined>;
	/** Every entry that has the record as `keptId` or `closedId`. */
	list(recordId: string): Promise<readonly MergeEntry[]>;
}

/** A lock on records, with an expiry. Each method is atomic over all its ids. */
export interface RecordLease {
	/** Takes every id, or none: refused when another holder's lease has not expired at `now`. */
	take(
		ids: readonly string[],
		holder: string,
		now: Date,
		expiresAt: Date,
	): Promise<boolean>;
	/** Pushes the expiry on, only when every id is still marked with this holder. */
	renew(
		ids: readonly string[],
		holder: string,
		expiresAt: Date,
	): Promise<boolean>;
	/** Frees the ids this holder still has. */
	release(ids: readonly string[], holder: string): Promise<void>;
}

export interface Clock {
	now(): Date;
}

export interface MergePorts<R> {
	store: RecordStore<R>;
	journal: MergeJournal;
	lease: RecordLease;
	clock: Clock;
	references: readonly ReferenceSource[];
}
