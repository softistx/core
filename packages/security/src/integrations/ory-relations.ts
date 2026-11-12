import {
	evaluateRequirement,
	type PermissionTerm as OryPermissionTerm,
	type Permission,
	type Subject,
} from '@nxgt/ory-sdk';
import type {
	PermissionEvaluator,
	PermissionTerm,
	PolicySubject,
	RelationChecker,
} from '../policy';

// The core declares the permission vocabulary structurally so that `src/policy`
// depends on nothing to speak it (see `policy/permissions.types.ts`). These two
// assignments are what keep that claim honest: if either shape drifts, this
// file stops compiling, here, rather than mismatching at runtime somewhere else.
const _subjectsMatch: Subject = null as unknown as PolicySubject;
const _termsMatch: OryPermissionTerm = null as unknown as PermissionTerm;
void _subjectsMatch;
void _termsMatch;

/** The per-request memoising check both Ory middlewares publish as `ketoChecks`. */
export type OryCheck = (
	permission: Permission,
	subject: Subject,
) => Promise<boolean>;

/** What `oryRelations()` hands a guard, for one request. */
export interface OryRelationsDeps {
	subject: PolicySubject | null | undefined;
	/** The batched port: serves `relations`, and `keto` when no evaluator is set. */
	checkRelations: RelationChecker;
	/**
	 * The sequential, short-circuiting DNF walk of `@nxgt/ory-sdk`. The `keto`
	 * term keeps using it, so a `keto` rule asks exactly what it always asked.
	 */
	evaluatePermissions: PermissionEvaluator;
}

/**
 * Bind the per-request Ory check to the two shapes the policy core takes.
 *
 * `checkRelations` fires every query of a rung at once. The loader behind
 * `check` batches and memoises by Keto's own `Bookmark:b1#view@idn-7`
 * notation, so the batch costs one round trip and a second rail asking the
 * same question is free.
 */
export function bindOryRelations(
	check: OryCheck,
	subject: PolicySubject | null | undefined,
): OryRelationsDeps {
	return {
		subject,
		checkRelations: (queries) =>
			Promise.all(
				queries.map((query) =>
					check(
						{
							namespace: query.namespace,
							object: query.object,
							relation: query.relation,
						},
						query.subject as Subject,
					),
				),
			),
		evaluatePermissions: (requirement, objectsOf, who) =>
			evaluateRequirement(requirement, objectsOf, check, who as Subject),
	};
}
