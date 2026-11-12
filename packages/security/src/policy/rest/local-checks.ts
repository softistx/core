import type { CompiledRestRoute } from '../compile';
import {
	checkAuthorities,
	checkPermissions,
	isAuthenticated,
	runCompiledExpression,
} from '../evaluation.utils';
import type { EvaluateResult, RestEvaluateInput } from './evaluator';

/**
 * The checks of a matched route that need no backend, in order: the
 * authentication floor, authorities (with `$domain`), the `permissions` term,
 * then the expression. Returns the first refusal, or `undefined` when all
 * passed.
 */
export function localRefusal(
	route: CompiledRestRoute,
	params: Partial<Record<string, string | string[]>>,
	method: string,
	input: RestEvaluateInput,
	req: NonNullable<RestEvaluateInput['req']>,
): EvaluateResult | undefined {
	// Authentication floor — before authorities, so a route that asks
	// for nothing in particular still refuses anonymous callers.
	if (!route.rule.public && !isAuthenticated(input.claims)) {
		return {
			decision: 'UNAUTHENTICATED',
			reason: `${method} ${route.pattern} requires an authenticated caller`,
		};
	}

	// Substitute `$domain` into a LOCAL copy of the authority groups — never
	// write back onto `route.rule.authorities`, which lives inside the
	// long-lived, shared compiled policy reused across every request.
	// Mutating it in place would bake the first request's domain value into
	// the cached rule, corrupting every later request.
	let authorities = route.rule.authorities;
	if (route.hasDomainPlaceholder && params['domain']) {
		const domainValue = params['domain'].toString();
		authorities = authorities?.map((group) =>
			group.map((authority) => authority.replaceAll('$domain', domainValue)),
		);
	}

	if (!checkAuthorities({ authorities }, input.claims)) {
		return {
			decision: 'DENY',
			reason: `Insufficient authorities for ${method} ${input.path}`,
		};
	}

	// DNF over scope and the permissions claim; literal names, no `$domain`.
	if (!checkPermissions(route.rule, input.claims)) {
		return {
			decision: 'DENY',
			reason: `Insufficient permissions for ${method} ${input.path}`,
		};
	}

	if (route.compiledExpression) {
		const exprResult = runCompiledExpression(
			route.compiledExpression,
			input.claims,
			req,
		);
		if (!exprResult.passed) {
			return { decision: 'DENY', reason: exprResult.message };
		}
	}
	return undefined;
}
