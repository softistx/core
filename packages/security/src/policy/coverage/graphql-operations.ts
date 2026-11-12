import {
	type DefinitionNode,
	type GraphQLSchema,
	isSchema,
	Kind,
	parse,
} from 'graphql';

/** The operation kinds a `schema { … }` block can name a type for. */
const ROOT_KINDS = ['query', 'mutation', 'subscription'] as const;
type RootKind = (typeof ROOT_KINDS)[number];

const DEFAULT_ROOT_NAMES: Record<RootKind, string> = {
	query: 'Query',
	mutation: 'Mutation',
	subscription: 'Subscription',
};

/**
 * The `Type.field` operations a GraphQL schema exposes: every field of its
 * `Query`, `Mutation` and `Subscription` root types, in that order and in the
 * order the schema declares them.
 *
 * Takes a built `GraphQLSchema` or SDL text. SDL is read as a syntax tree and
 * never built into a schema, so a document that uses directives or types
 * defined elsewhere (`@check`, a scalar from another package) is still
 * readable. `extend type Query { … }` blocks and a `schema { query: Root }`
 * rename are honoured; the operation is then named after the type's real name
 * (`Root.me`), which is also the name `applyGraphqlPolicy` matches rules on.
 *
 * Runs in a browser or an edge runtime: it needs `graphql` and nothing else.
 */
export function graphqlOperations(source: GraphQLSchema | string): string[] {
	return isSchema(source) ? fromSchema(source) : fromSdl(source);
}

function fromSchema(schema: GraphQLSchema): string[] {
	const roots = [
		schema.getQueryType(),
		schema.getMutationType(),
		schema.getSubscriptionType(),
	];
	return roots.flatMap((type) =>
		type ? Object.keys(type.getFields()).map((f) => `${type.name}.${f}`) : [],
	);
}

function fromSdl(sdl: string): string[] {
	const { definitions } = parse(sdl, { noLocation: true });
	const names = rootNames(definitions);
	const operations: string[] = [];
	for (const kind of ROOT_KINDS) {
		const typeName = names[kind];
		const seen = new Set<string>();
		for (const definition of definitions) {
			if (
				(definition.kind !== Kind.OBJECT_TYPE_DEFINITION &&
					definition.kind !== Kind.OBJECT_TYPE_EXTENSION) ||
				definition.name.value !== typeName
			) {
				continue;
			}
			for (const field of definition.fields ?? []) {
				if (seen.has(field.name.value)) continue;
				seen.add(field.name.value);
				operations.push(`${typeName}.${field.name.value}`);
			}
		}
	}
	return operations;
}

/** Root type names: the `schema { … }` block's when there is one, else the conventional ones. */
function rootNames(
	definitions: readonly DefinitionNode[],
): Record<RootKind, string> {
	const names = { ...DEFAULT_ROOT_NAMES };
	for (const definition of definitions) {
		if (
			definition.kind !== Kind.SCHEMA_DEFINITION &&
			definition.kind !== Kind.SCHEMA_EXTENSION
		) {
			continue;
		}
		for (const { operation, type } of definition.operationTypes ?? []) {
			names[operation] = type.name.value;
		}
	}
	return names;
}
