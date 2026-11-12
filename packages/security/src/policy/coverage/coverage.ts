import type { CompiledPolicy } from '../compile';
import { graphqlEntry } from '../compile/lookup';
import { concretePath, namingRoutes } from '../rest/routes';

/**
 * What `coverage()` found. Every list holds operation strings exactly as they
 * were passed in, except `stale`, which names rules.
 */
export interface CoverageReport {
	/** A rule names the operation and it asks something of the caller. */
	covered: string[];
	/** A rule names the operation and marks it `public`. */
	public: string[];
	/** No rule names the operation. */
	uncovered: string[];
	/**
	 * Rules that match no operation given, as `METHOD pattern` (the pattern
	 * with `global.basePath` already in front) for REST and `Type.field` for
	 * GraphQL. Each transport is judged only when the input holds at least one
	 * operation of it: a GraphQL-only list leaves the REST rules unjudged. A rule on a type that is not a root type is not judged: the
	 * operations are root fields, so it could only ever look stale.
	 */
	stale: string[];
}

export interface CoverageCheckOptions {
	/**
	 * Substituted for every `{param}` and `:param` of a REST operation before
	 * its path is matched. Defaults to `__id__`, a value no literal segment is
	 * likely to be; keep it that way, or a rule on `/users/me` would cover
	 * `/users/{id}`.
	 */
	placeholder?: string;
}

const GRAPHQL_ROOTS = ['Query', 'Mutation', 'Subscription'];

type ParsedOperation =
	| { kind: 'rest'; raw: string; method: string; path: string }
	| { kind: 'graphql'; raw: string; type: string; field: string };

/**
 * Which of the given operations the rules name, which they leave open, and
 * which rules name nothing that exists.
 *
 * One function for both transports. An operation is `METHOD /path` for REST
 * (`GET /things/{id}` or `GET /things/:id`, from an OpenAPI document or a
 * route table) and `Type.field` for GraphQL (`graphqlOperations()` lists
 * them). A REST operation is matched exactly as the guard matches a request:
 * the same compiled matchers, the same HEAD-faces-GET rule. A GraphQL
 * operation is covered when `graphql[Type][field]` exists.
 *
 * "Uncovered" is a statement about the rules file, not about what the guard
 * does: under `global.unmatched: deny` an uncovered operation is refused, and
 * otherwise it is open. This is the list to get empty before turning that flag
 * on.
 *
 * Throws on an operation that is neither shape.
 *
 * Runs in a browser or an edge runtime.
 */
export function coverage(
	policy: CompiledPolicy,
	operations: readonly string[],
	options: CoverageCheckOptions = {},
): CoverageReport {
	const placeholder = options.placeholder;
	const parsed = [...new Set(operations)].map(parseOperation);
	const report: CoverageReport = {
		covered: [],
		public: [],
		uncovered: [],
		stale: [],
	};

	for (const operation of parsed) {
		const verdict =
			operation.kind === 'rest'
				? restVerdict(policy, operation, placeholder)
				: graphqlVerdict(policy, operation);
		report[verdict].push(operation.raw);
	}

	// Per transport, and only when the input has one: a GraphQL-only list says
	// nothing about the REST rules, and the reverse.
	const rest = parsed.filter((op) => op.kind === 'rest');
	const graphql = parsed.filter((op) => op.kind === 'graphql');
	if (rest.length > 0) {
		report.stale.push(...staleRestRules(policy, rest, placeholder));
	}
	if (graphql.length > 0) {
		report.stale.push(...staleGraphqlRules(policy, graphql));
	}
	return report;
}

function parseOperation(raw: string): ParsedOperation {
	const rest = /^([A-Za-z]+)\s+(\/\S*)$/.exec(raw.trim());
	if (rest?.[1] && rest[2]) {
		return {
			kind: 'rest',
			raw,
			method: rest[1].toUpperCase(),
			path: rest[2],
		};
	}
	const graphql = /^([_A-Za-z][_0-9A-Za-z]*)\.([_A-Za-z][_0-9A-Za-z]*)$/.exec(
		raw.trim(),
	);
	if (graphql?.[1] && graphql[2]) {
		return { kind: 'graphql', raw, type: graphql[1], field: graphql[2] };
	}
	throw new Error(
		`coverage: operation "${raw}" is neither "METHOD /path" nor "Type.field"`,
	);
}

function restVerdict(
	policy: CompiledPolicy,
	operation: Extract<ParsedOperation, { kind: 'rest' }>,
	placeholder: string | undefined,
): 'covered' | 'public' | 'uncovered' {
	const matched = namingRoutes(
		policy,
		operation.method,
		concretePath(operation.path, placeholder),
	);
	if (matched.length === 0) return 'uncovered';
	return matched.every((route) => route.rule.public) ? 'public' : 'covered';
}

function graphqlVerdict(
	policy: CompiledPolicy,
	operation: Extract<ParsedOperation, { kind: 'graphql' }>,
): 'covered' | 'public' | 'uncovered' {
	const entry = graphqlEntry(policy.graphql, operation.type, operation.field);
	if (!entry) return 'uncovered';
	return entry.rule.public ? 'public' : 'covered';
}

function staleRestRules(
	policy: CompiledPolicy,
	rest: readonly Extract<ParsedOperation, { kind: 'rest' }>[],
	placeholder: string | undefined,
): string[] {
	const stale: string[] = [];
	for (const [method, routes] of policy.restRoutesByMethod) {
		for (const route of routes) {
			const used = rest.some(
				(op) =>
					// HEAD is answered by the GET rule too, see `ruleSetsForMethod`.
					(op.method === method ||
						(op.method === 'HEAD' && method === 'GET')) &&
					route.matcher(concretePath(op.path, placeholder)) !== false,
			);
			if (!used) stale.push(`${method} ${route.pattern}`);
		}
	}
	return stale;
}

function staleGraphqlRules(
	policy: CompiledPolicy,
	graphql: readonly Extract<ParsedOperation, { kind: 'graphql' }>[],
): string[] {
	const judged = new Set([...GRAPHQL_ROOTS, ...graphql.map((op) => op.type)]);
	const present = new Set(graphql.map((op) => `${op.type}.${op.field}`));
	return Object.entries(policy.graphql ?? {})
		.filter(([type]) => judged.has(type))
		.flatMap(([type, fields]) =>
			Object.keys(fields)
				.map((field) => `${type}.${field}`)
				.filter((name) => !present.has(name)),
		);
}
