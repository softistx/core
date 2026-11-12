import type { KetoDeps } from './keto-rungs';
import type {
	PermissionTerm,
	RelationChecker,
	RelationQuery,
	RelationTerm,
} from './permissions.types';
import type { EvaluateResult } from './rest/evaluator';

/** One declared check: a requirement in DNF (outer OR, inner AND), and how ITS failure is answered. */
export interface RelationRung {
	require: RelationTerm[][];
	onDeny: 'NOT_FOUND' | 'FORBIDDEN';
	message?: string | undefined;
}

/**
 * The refusal a failed rung answers: its own denial and message, with the
 * same fallbacks as `ketoCheck()` and the `@check` directive, because rails
 * that refuse the same thing must say it with the same words. Shared by the
 * `keto` and `relations` walks.
 */
export function denialOf(
	rung: { onDeny: 'NOT_FOUND' | 'FORBIDDEN'; message?: string | undefined },
	reason: string,
): EvaluateResult {
	return {
		decision: 'DENY',
		denial: rung.onDeny,
		message:
			rung.message ??
			(rung.onDeny === 'FORBIDDEN'
				? 'errors.insufficient-permissions'
				: 'errors.not-found'),
		reason,
	};
}

/** One term of a rung once its ids were read: its slice of the batch, or why it could not be. */
type ResolvedTerm = { start: number; end: number } | { error: unknown };

/**
 * Walk a rule's relation rungs in declaration order, one `checker` call per
 * rung, deciding exactly as a sequential walk would (`evaluateRequirement` in
 * `@nxgt/ory-sdk`, which the `keto` term uses).
 *
 * Every term's ids are read first and the resolvable queries of the whole
 * rung go to the checker in a single call. The answers are then read off in
 * order: alternatives in declaration order, terms in order, the first false
 * term ending its alternative and the first alternative that holds ending the
 * rung. A term whose id could not be read (a path that resolves nothing is a
 * wiring mistake and throws) rethrows only when that walk reaches it, so a
 * later alternative's missing path never turns an earlier pass, or an earlier
 * false term, into an error.
 *
 * Returns the refusal of the first rung that fails, or `undefined` when all
 * passed. `label` names the backend in the denial reason (`Keto` for the
 * `keto` alias, `Relations` otherwise); the decision never depends on it.
 */
export async function evaluateRelationRungs(
	rungs: readonly RelationRung[] | undefined,
	checker: RelationChecker,
	subject: RelationQuery['subject'],
	objectsOf: (term: PermissionTerm) => string[],
	label: string,
	describeWhere: string,
): Promise<EvaluateResult | undefined> {
	if (!rungs?.length) return undefined;

	for (const rung of rungs) {
		const queries: RelationQuery[] = [];
		const alternatives = rung.require.map((alternative) =>
			alternative.map((term): ResolvedTerm => {
				try {
					const objects = objectsOf({
						namespace: term.namespace,
						permit: term.relation,
						id: term.id,
					});
					if (objects.length === 0) {
						throw new Error(
							`Policy: relation term "${term.namespace}#${term.relation}" resolved no object id from "${term.id}"`,
						);
					}
					const start = queries.length;
					for (const object of objects) {
						queries.push({
							namespace: term.namespace,
							object,
							relation: term.relation,
							subject,
						});
					}
					return { start, end: queries.length };
				} catch (error) {
					return { error };
				}
			}),
		);

		const answers = queries.length > 0 ? await checker(queries) : [];
		if (!Array.isArray(answers) || answers.length !== queries.length) {
			throw new Error(
				`Policy: the relation checker answered ${answers?.length ?? 'nothing'} ` +
					`for ${queries.length} queries — it must return one boolean per query, in order`,
			);
		}

		if (!holdsAny(alternatives, answers)) {
			return denialOf(
				rung,
				`${label} refused ${describeRequirement(rung.require)} for ${describeWhere}`,
			);
		}
	}

	return undefined;
}

/** The sequential DNF read over resolved terms; see `evaluateRelationRungs`. */
function holdsAny(alternatives: ResolvedTerm[][], answers: boolean[]): boolean {
	for (const terms of alternatives) {
		let holds = terms.length > 0;
		for (const term of terms) {
			if ('error' in term) throw term.error;
			if (!answers.slice(term.start, term.end).every((a) => a === true)) {
				holds = false;
				break;
			}
		}
		if (holds) return true;
	}
	return false;
}

/**
 * Walk a rule's `relations` rungs: one `checkRelations` call per rung, the
 * same ladder and denials as `keto`. Throws, rather than allowing, when no
 * relation checker was supplied.
 */
export async function evaluateRelationsTerm(
	rungs: RelationRung[] | undefined,
	deps: KetoDeps,
	objectsOf: (term: PermissionTerm) => string[],
	where: string,
	describeWhere: string,
): Promise<EvaluateResult | undefined> {
	if (!rungs?.length) return undefined;
	if (!deps.checkRelations) {
		throw new Error(
			`Policy: ${where} declares a \`relations\` check, but no relation ` +
				'checker was supplied. Pass one — `oryRelations()` from ' +
				'`@softistx/security/integrations/hono/ory` or ' +
				'`@softistx/security/integrations/graphql/ory`, or your own ' +
				'`checkRelations` — mounted after the middleware or plugin that ' +
				'publishes the per-request relation loader.',
		);
	}
	if (!deps.subject) {
		return {
			decision: 'UNAUTHENTICATED',
			reason: `${where} needs a subject to ask the relation backend about`,
		};
	}
	return evaluateRelationRungs(
		rungs,
		deps.checkRelations,
		deps.subject,
		objectsOf,
		'Relations',
		describeWhere,
	);
}

/** A requirement, in the `Namespace#relation` shorthand, for a log line. */
export function describeRequirement(
	requirement: readonly (readonly { namespace: string; relation: string }[])[],
): string {
	return requirement
		.map((group) =>
			group.map((term) => `${term.namespace}#${term.relation}`).join(' and '),
		)
		.join(' or ');
}
