import { GraphQLError } from 'graphql';
import type { PolicyClaims } from '../claims.types';
import type { CompiledPolicy } from '../compile';
import { isAuthenticated } from '../evaluation.utils';
import { lazyKetoDeps } from '../keto-rungs';
import type { PolicyLogger } from '../logger';
import type {
	PermissionEvaluator,
	PolicySubject,
	RelationChecker,
} from '../permissions.types';
import type { EvaluateResult } from '../rest/evaluator';
import { evaluateGraphql } from './evaluator';

export interface GuardOptions {
	/**
	 * Extracts the caller's claims from the resolver's GraphQL context.
	 * Required rather than assumed (e.g. `context.claims`) because the
	 * context shape is server-specific (Yoga, Apollo, Mercurius, ...) and
	 * this package doesn't depend on any of them.
	 */
	getClaims: (context: unknown) => PolicyClaims;

	/**
	 * Supplies the caller and the relation backend for fields whose rule carries
	 * `keto` or `relations`. Use `oryRelations()` from
	 * `@softistx/security/integrations/graphql/ory`, on a server whose context
	 * carries what `useOryAuth(ory)` and `useKetoChecks(ory)` publish. Rules
	 * with neither `keto` nor `relations` need nothing, and it is called only when the
	 * field's rule reaches a `keto` or `relations` rung — once per resolution.
	 *
	 * Declared structurally rather than imported from that module, because it
	 * imports `stx-sdk` and this file must not — a server whose rules ask Keto
	 * nothing should never resolve it.
	 */
	permissions?: (context: unknown) => {
		subject: PolicySubject | null | undefined;
		evaluatePermissions?: PermissionEvaluator;
		checkRelations?: RelationChecker;
	};

	/**
	 * Where a policy outage (a `PolicySource` holding no policy) and a skipped
	 * `strict` check are logged. Logs nothing by default.
	 */
	logger?: PolicyLogger;
}

/** One call of a resolver or a `subscribe` function: the type, the field and the four arguments. */
export interface FieldCall {
	typeName: string;
	fieldName: string;
	source: unknown;
	args: Record<string, unknown>;
	context: unknown;
	info: unknown;
}

/** What the rule that names this field decides for this call. */
export function decideNamed(
	policy: CompiledPolicy,
	options: GuardOptions,
	call: FieldCall,
): Promise<EvaluateResult> {
	// Per request, because both halves are: the subject is this caller, and the
	// evaluator closes over this request's Keto answer cache. And only once this
	// field's rule reaches a `keto` or `relations` rung: `oryRelations()` throws
	// without `useKetoChecks`, which must not break a field that never asks Keto
	// anything.
	const permissions = lazyKetoDeps(() => options.permissions?.(call.context));
	return evaluateGraphql(
		policy,
		{
			type: 'graphql',
			operationType: call.typeName,
			field: call.fieldName,
			claims: options.getClaims(call.context),
			args: call.args,
			source: call.source,
			info: call.info,
		},
		permissions,
	);
}

/**
 * What a root field no rule names gets under `global.unmatched: deny`: the same
 * 401-then-403 split `evaluateRest` makes for an unnamed path.
 */
export function decideUnmatched(
	options: GuardOptions,
	call: FieldCall,
): EvaluateResult {
	const reason =
		`No rule matched ${call.typeName}.${call.fieldName}, ` +
		'and `global.unmatched` is deny';
	return isAuthenticated(options.getClaims(call.context))
		? { decision: 'DENY', reason }
		: { decision: 'UNAUTHENTICATED', reason };
}

/**
 * Throws the `GraphQLError` a refusing decision earns, returns for any other.
 *
 * `UNAUTHENTICATED` used to fall through here, so a field under a rule the REST
 * guard answers 401 for let an anonymous caller straight to its resolver. That
 * was already wrong; with a Keto rung it would also mean asking Keto about
 * nobody. `denial` is only ever set by a Keto rung, so an authority or
 * expression refusal throws exactly what it always did.
 */
export function assertAllowed(result: EvaluateResult): void {
	if (result.decision === 'UNAUTHENTICATED') {
		throw new GraphQLError(result.message ?? 'errors.unauthenticated', {
			extensions: { code: 'UNAUTHENTICATED', reason: result.reason },
		});
	}
	if (result.decision === 'DENY') {
		throw result.denial
			? new GraphQLError(result.message ?? 'errors.not-found', {
					extensions: { code: result.denial, reason: result.reason },
				})
			: new GraphQLError(result.reason, {
					extensions: { code: 'FORBIDDEN' },
				});
	}
}
