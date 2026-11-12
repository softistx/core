import { z } from 'zod';
import {
	GRAPHQL_PERMISSION_ID_PATH,
	REST_PERMISSION_ID_PATH,
} from './rule-entry.schema';

/**
 * One `relations` check — the backend-neutral twin of a `keto` entry, with the
 * same DNF nesting, the same denials and the same `id` grammars. Built per
 * transport for the same reason `keto` is: only the `id` grammar differs, and
 * the schema must refuse the other transport's spelling.
 */
function relationCheckSchema(
	idPattern: RegExp,
	idDefault: string,
	idHelp: string,
	idExamples: string[],
) {
	const zTerm = z.object({
		namespace: z
			.string()
			.min(1)
			.describe('Namespace of the object, e.g. "Bookmark".'),
		relation: z
			.string()
			.min(1)
			.describe(
				'The relation the caller must hold on the object, e.g. "view" or "edit".',
			),
		id: z
			.string()
			.regex(idPattern, { message: `\`id\` must be ${idHelp}` })
			.default(idDefault)
			.describe(
				`Where the object id is read from: ${idHelp} (dotted). A path ` +
					'resolving to a LIST requires the relation on every element; a ' +
					'path resolving to nothing is a wiring mistake and throws. ' +
					`Defaults to "${idDefault}".`,
			)
			.meta({ examples: idExamples }),
	});

	return z.object({
		require: z
			.array(z.array(zTerm).min(1))
			.min(1)
			.describe(
				'Requirement in disjunctive normal form: the OUTER list is OR, the ' +
					'INNER list is AND — [[A, B], [C]] reads "(A and B) or C". All the ' +
					'queries of one check go to the relation checker in a single call.',
			),
		onDeny: z
			.enum(['NOT_FOUND', 'FORBIDDEN'])
			.default('NOT_FOUND')
			.describe(
				'How a failure of THIS check is answered. NOT_FOUND (the default) is ' +
					'the same answer as for an id that never existed. FORBIDDEN is for ' +
					'a second check on an object the caller can already see.',
			),
		message: z
			.string()
			.optional()
			.describe(
				'The i18n key the denial carries. Defaults to "errors.not-found" / ' +
					'"errors.insufficient-permissions".',
			),
	});
}

export const zRestRelationCheck = relationCheckSchema(
	REST_PERMISSION_ID_PATH,
	'param.id',
	'"param.<name>", "query.<name>" or "json.<path>"',
	['param.id', 'param.subjectId', 'query.projectId', 'json.bookmarkId'],
);

export const zGraphqlRelationCheck = relationCheckSchema(
	GRAPHQL_PERMISSION_ID_PATH,
	'args.id',
	'"args.<path>" or "source.<path>"',
	['args.id', 'args.ids', 'args.input.noteId', 'source.id'],
);

export type RestRelationCheck = z.infer<typeof zRestRelationCheck>;
export type GraphqlRelationCheck = z.infer<typeof zGraphqlRelationCheck>;
