import 'mongoose';
import type {
	IConnection,
	NestedPaginationOptions,
	PaginationOptions,
} from '../models/pagination.js';
import type {
	CursorPaginateOptions,
	ICursorPaginatedType,
	IPaginatedType,
	NestedOffsetPaginationOptions,
	PaginateOffsetOptions,
	SoftDeleteScope,
} from '../plugins/pagination/types.js';

/**
 * Five statics, because the two repositories put different meanings on
 * `paginate` and neither was tested. See `plugins/pagination/utils.ts`.
 *
 * This file is hand-written, so `tsc` passes it through rather than emitting
 * it — `build.ts` copies it into `dist/` instead. Without that copy every one
 * of these declarations disappears for a consumer.
 */
declare module 'mongoose' {
	/*
	 * Same type parameter names as mongoose's own `interface Model` (types/models.d.ts),
	 * without defaults, constraints or heritage: TypeScript takes those from mongoose's
	 * declaration, and any that differ — `object` for `{}`, a redeclared `schema` — is
	 * TS2428/TS2717 for every consumer that checks libraries (`skipLibCheck: false`).
	 * See the note in shared.d.ts.
	 */
	export interface Model<
		TRawDocType,
		TQueryHelpers,
		TInstanceMethods,
		TVirtuals,
		THydratedDocumentType,
		TSchema,
		TLeanResultType,
	> {
		paginate<_ResultDoc = THydratedDocumentType>(
			filter: PaginationOptions & {
				deleted?: SoftDeleteScope;
			} & {
				populate?: string | PopulateOptions | (string | PopulateOptions)[];
			},
			projection?: ProjectionType<TRawDocType> | null | undefined,
			options?: (QueryOptions<TRawDocType> & { lean: true }) | undefined,
		): Promise<IConnection<TRawDocType>>;

		paginateList(
			docs: THydratedDocumentType[],
			options: NestedPaginationOptions,
		): IConnection<TRawDocType>;

		paginateOffset<_ResultDoc = THydratedDocumentType>(
			filter: PaginateOffsetOptions,
			projection?: ProjectionType<TRawDocType> | null | undefined,
			options?: (QueryOptions<TRawDocType> & { lean: true }) | undefined,
		): Promise<IPaginatedType<TRawDocType>>;

		paginateListOffset(
			docs: THydratedDocumentType[],
			options: NestedOffsetPaginationOptions,
		): Promise<IPaginatedType<TRawDocType>>;

		cursorPaginate<_ResultDoc = THydratedDocumentType>(
			filter: CursorPaginateOptions,
			projection?: ProjectionType<TRawDocType> | null | undefined,
			options?: (QueryOptions<TRawDocType> & { lean: true }) | undefined,
		): Promise<ICursorPaginatedType<TRawDocType>>;
	}
}
