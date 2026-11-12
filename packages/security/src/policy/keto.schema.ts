import { z } from 'zod';

// ---------------------------------------------------------------------------
// Keto permission checks
// ---------------------------------------------------------------------------

/**
 * The paths a Keto term's `id` may take. Two grammars, because the two
 * transports have two different things to read an object id out of — the same
 * split `ketoCheck()` and the `@check` directive already make.
 *
 * Kept in step by hand with `assertReadablePath` in `@softistx/shared-hono` and
 * `assertReadablePath` in `@softistx/shared-graphql`. Enforced in the schema
 * rather than at startup, so a bad path is underlined in the editor as it is
 * typed — and, more usefully, so REST's `param.id` written under `graphql:`
 * is refused by the schema that annotates that half of the document.
 */
export const REST_PERMISSION_ID_PATH = /^(param|query|json)(\.[A-Za-z0-9_]+)+$/;
export const GRAPHQL_PERMISSION_ID_PATH = /^(args|source)(\.[A-Za-z0-9_]+)+$/;

/**
 * One Keto check — the exact equivalent of one `ketoCheck()` middleware or one
 * `@check` directive, denial and message included.
 *
 * Built per transport because only the `id` grammar differs; everything the
 * reader has to understand — the DNF nesting, the rungs, the denials — is
 * identical on both sides, which is the whole point.
 */
function ketoCheckSchema(
	idPattern: RegExp,
	idDefault: string,
	idHelp: string,
	idExamples: string[],
) {
	const zTerm = z.object({
		namespace: z
			.string()
			.min(1)
			.describe(
				'Keto namespace of the object, e.g. "Bookmark". Named here rather ' +
					'than in a URL, so no Keto address ever appears in a rules file.',
			),
		permit: z
			.string()
			.min(1)
			.describe(
				'The relation the caller must hold on the object, e.g. "view" or ' +
					'"edit".',
			),
		id: z
			.string()
			.regex(idPattern, { message: `\`id\` must be ${idHelp}` })
			.default(idDefault)
			.describe(
				`Where the object id is read from: ${idHelp} (dotted). A path ` +
					'resolving to a LIST requires the permit on every element; a path ' +
					'resolving to nothing is a wiring mistake and throws — it is ' +
					`never an allow. Defaults to "${idDefault}".`,
			)
			.meta({ examples: idExamples }),
	});

	return z.object({
		/**
		 * The permission requirement, in the SAME grammar as the `@check`
		 * directive and `ketoCheck()`: outer list is OR, inner list is AND.
		 */
		permissions: z
			.array(z.array(zTerm).min(1))
			.min(1)
			.describe(
				'Permission requirement in disjunctive normal form: the OUTER list ' +
					'is OR, the INNER list is AND — [[A, B], [C]] reads "(A and B) or ' +
					'C". NOTE this is the OPPOSITE nesting to `authorities`, which is ' +
					'outer-AND / inner-OR. It is deliberate: this is the same grammar ' +
					'as the `@check` directive and `ketoCheck()`, so one permission ' +
					'reads identically wherever it is declared. The two are not ' +
					'confusable in practice — an authority is a string, a permission ' +
					'term is an object.',
			),
		onDeny: z
			.enum(['NOT_FOUND', 'FORBIDDEN'])
			.default('NOT_FOUND')
			.describe(
				'How a failure of THIS check is answered. NOT_FOUND (the default) is ' +
					'the same answer as for an id that never existed, so ids cannot be ' +
					'probed. FORBIDDEN is for a second check on an object the caller ' +
					'can already see.',
			),
		message: z
			.string()
			.optional()
			.describe(
				'The i18n key the denial carries, e.g. "bookmarks.errors.not-found". ' +
					'Defaults to "errors.not-found" / "errors.insufficient-' +
					'permissions" — the same fallbacks as `ketoCheck()` and the ' +
					'`@check` directive, because rails that refuse the same thing ' +
					'must say it with the same words.',
			),
	});
}

export const zRestKetoCheck = ketoCheckSchema(
	REST_PERMISSION_ID_PATH,
	'param.id',
	'"param.<name>", "query.<name>" or "json.<path>"',
	['param.id', 'param.subjectId', 'query.projectId', 'json.bookmarkId'],
);

export const zGraphqlKetoCheck = ketoCheckSchema(
	GRAPHQL_PERMISSION_ID_PATH,
	'args.id',
	'"args.<path>" or "source.<path>"',
	['args.id', 'args.ids', 'args.input.noteId', 'source.id'],
);

export type RestKetoCheck = z.infer<typeof zRestKetoCheck>;
export type GraphqlKetoCheck = z.infer<typeof zGraphqlKetoCheck>;
