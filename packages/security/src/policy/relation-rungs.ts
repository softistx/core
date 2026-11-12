import type {
	PermissionTerm,
	PolicySubject,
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
 * Walk a rule's relation rungs in declaration order, one `checker` call per
 * rung.
 *
 * Every alternative of a rung is expanded into queries (a term whose id path
 * reads a list yields one query per element, all of which must hold), the
 * whole set goes to the checker in a single call, and the DNF is then read off
 * the answers. Returns the refusal of the first rung that fails, or
 * `undefined` when all passed.
 *
 * `label` names the backend in the denial reason (`Keto` for the `keto` alias,
 * `Relations` otherwise); the decision itself never depends on it.
 */
export async function evaluateRelationRungs(
	rungs: readonly RelationRung[] | undefined,
	checker: RelationChecker,
	subject: PolicySubject,
	objectsOf: (term: PermissionTerm) => string[],
	label: string,
	describeWhere: string,
): Promise<EvaluateResult | undefined> {
	if (!rungs?.length) return undefined;

	for (const rung of rungs) {
		const queries: RelationQuery[] = [];
		// For each alternative, the slice of `queries` it owns.
		const spans = rung.require.map((alternative) => {
			const start = queries.length;
			for (const term of alternative) {
				const objects = objectsOf({
					namespace: term.namespace,
					permit: term.relation,
					id: term.id,
				});
				for (const object of objects) {
					queries.push({
						namespace: term.namespace,
						object,
						relation: term.relation,
						subject,
					});
				}
			}
			return [start, queries.length] as const;
		});

		const answers = await checker(queries);
		if (!Array.isArray(answers) || answers.length !== queries.length) {
			throw new Error(
				`Policy: the relation checker answered ${answers?.length ?? 'nothing'} ` +
					`for ${queries.length} queries — it must return one boolean per query, in order`,
			);
		}

		const allowed = spans.some(
			([start, end]) =>
				end > start && answers.slice(start, end).every((a) => a === true),
		);
		if (!allowed) {
			return {
				decision: 'DENY',
				denial: rung.onDeny,
				message:
					rung.message ??
					(rung.onDeny === 'FORBIDDEN'
						? 'errors.insufficient-permissions'
						: 'errors.not-found'),
				reason: `${label} refused ${describeRequirement(rung.require)} for ${describeWhere}`,
			};
		}
	}

	return undefined;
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
