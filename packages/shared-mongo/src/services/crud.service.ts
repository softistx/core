import type { LocaleKey } from '@softistx/i18n';
import type { Principal, TokenPrincipal } from '@softistx/shared';
import { cleanObject } from '@softistx/shared/helpers';
import { CustomException } from '@softistx/shared-exceptions';
import type { Mutex } from 'async-mutex';
import type { HydratedDocument, Model, QueryFilter } from 'mongoose';
import { runWithChangesListening } from '../audit';
import { integrityRegistry } from '../integrity';

type InferDocType<D extends HydratedDocument<any>> =
	D extends HydratedDocument<infer T> ? T : D;

/**
 * Who the caller is, as far as this class is concerned. It only ever reads
 * `name`, which both principal shapes carry.
 *
 * `Principal` and `TokenPrincipal` describe the same caller from two sources —
 * the gateway's `X-User-*` headers and the access token — and they disagree on
 * the identifier: `id` on one, `uid`/`sub` on the other. A subclass that reads
 * more than `name` says which one it means through `P`.
 */
export type CrudPrincipal = Principal | TokenPrincipal;

export abstract class MongoCrudService<
	D extends HydratedDocument<any>,
	CInput = any,
	UInput = any,
	P extends CrudPrincipal = Principal,
> {
	protected abstract model: Model<D>;

	/**
	 * Additional models to watch in the change stream (e.g. child models
	 * that are cascade-deleted alongside the parent).
	 */
	protected extraModels: Model<any>[] = [];

	protected abstract mutex: Mutex;

	constructor(readonly principal?: P | null) {}

	protected get changesOptions() {
		return {
			models: [this.model, ...this.extraModels],
			author: this.principal?.name || 'system',
			mutex: this.mutex,
		};
	}

	// ─── Query ────────────────────────────────────────────────────────────────

	async find(filter: QueryFilter<D> = {}): Promise<D[]> {
		return this.model.find(filter).exec() as Promise<D[]>;
	}

	/**
	 * Fetches one document by id.
	 *
	 * Overriding this to point at another model is fine — that is what the
	 * hierarchical services do, and `update()` reads through
	 * `findWritableById()` precisely so a read-only view can be used here.
	 * Overriding it to reshape the result is not: `create()` returns what
	 * this hands back, so anything but a hydrated document breaks writes on
	 * that service. Strip or map fields at the serialization boundary
	 * instead.
	 */
	async findById(id: string): Promise<D> {
		const entity = await this.model.findById(id).exec();
		if (!entity) {
			throw CustomException.notFound({
				message: `${this.model.collection.name}.errors.not-found`,
			});
		}
		return entity as D;
	}

	// ─── Writes ───────────────────────────────────────────────────────────────

	async create(input: CInput): Promise<D> {
		const entity = await runWithChangesListening(async () => {
			await this.beforeCreate(input);

			const data = await this.buildCreateData(input);

			return this.model.create({
				...data,
				createdBy: this.principal?.name,
				lastModifiedBy: this.principal?.name,
			} as any);
		}, this.changesOptions);

		return this.findById((entity as any).id);
	}

	/**
	 * The document `update()` mutates and saves.
	 *
	 * Deliberately not `findById()`: a service is free to point that at a
	 * *view* (`HierarchicalDirectoryModel`, `HierarchicalTypologyModel`) to
	 * get materialised `ancestors`, and Mongo refuses to save a document
	 * loaded from one — "Namespace x.y is a view, not a collection". Writes
	 * therefore go through `this.model`, which is the collection by
	 * definition. For a service whose `findById` override only changes the
	 * not-found message, this loads exactly the same document.
	 */
	protected async findWritableById(id: string): Promise<D> {
		const entity = await this.model.findById(id).exec();
		if (!entity) {
			throw CustomException.notFound({
				message: `${this.model.collection.name}.errors.not-found`,
			});
		}
		return entity as D;
	}

	async update(id: string, input: UInput): Promise<D> {
		return runWithChangesListening(async () => {
			const doc = await this.findWritableById(id);
			await this.beforeUpdate(doc, input);
			const data = await this.buildUpdateData(doc, input);

			Object.assign(
				doc as any,
				cleanObject({
					...data,
					lastModifiedBy: this.principal?.name,
				}),
			);
			await (doc as any).save();

			// Read back through `findById()`, exactly as `create()` does: the
			// document just saved came from the collection, so on a service
			// backed by a view it would answer without the fields the view
			// materialises.
			return this.findById(id);
		}, this.changesOptions);
	}

	// ─── Deletion ─────────────────────────────────────────────────────────────

	/**
	 * Deletion flow:
	 *   1. `beforeDeleteMany` hook  — custom pre-checks (outside transaction)
	 *   2. `validateDeletion`       — all integrity blockers in parallel (outside transaction)
	 *   3. `runWithChangesListening`:
	 *        a. `runCascades`       — registered cascade handlers (inside transaction)
	 *        b. `model.deleteMany`  — parent documents deleted (inside transaction)
	 */
	async deleteMany(ids: string[]): Promise<void> {
		await runWithChangesListening(async () => {
			await this.beforeDeleteMany(ids);
			await integrityRegistry.validateDeletion(this.model.modelName, ids);

			await integrityRegistry.runCascades(this.model.modelName, ids);
			return this.model.deleteMany({ _id: { $in: ids } }).exec();
		}, this.changesOptions);
	}

	async delete(id: string): Promise<void> {
		await this.model.ensureExists(
			{ _id: id },
			{
				message: `${this.model.collection.name}.errors.not-found` as LocaleKey,
			},
		);
		await this.deleteMany([id]);
	}

	// ─── Hooks ────────────────────────────────────────────────────────────────

	/**
	 * Override to customize the data passed to `model.create()`.
	 * Default: spread input as-is.
	 */
	protected buildCreateData(
		input: CInput,
	): Promise<Partial<InferDocType<D>>> | Partial<InferDocType<D>> {
		return input as unknown as Partial<InferDocType<D>>;
	}

	/**
	 * Override to customize the fields applied to the document during update.
	 * Default: spread input as-is.
	 */
	protected buildUpdateData(
		_doc: D,
		input: UInput,
	): Promise<Partial<InferDocType<D>>> | Partial<InferDocType<D>> {
		return input as unknown as Partial<InferDocType<D>>;
	}

	/**
	 * Called before integrity validation and the deletion transaction.
	 * Override to add pre-delete checks (e.g. status guards).
	 */
	protected async beforeDeleteMany(_ids: string[]): Promise<void> {}

	/**
	 * Called inside the create transaction, before `model.create()`.
	 * Override to add pre-create guards (e.g. uniqueness or status checks).
	 * The raw input is passed in case the check depends on it.
	 */
	protected async beforeCreate(_input: CInput): Promise<void> {}

	/**
	 * Called inside the update transaction, after `findById`, before
	 * `buildUpdateData`. Override to add pre-update guards (e.g. status locks).
	 * Receives the already-fetched document — no extra DB round-trip needed.
	 */
	protected async beforeUpdate(_doc: D, _input: UInput): Promise<void> {}
}
