import { getDirective } from '@graphql-tools/utils';
import type { PermissionRequirement } from '@nxgt/ory-sdk';
import type { GraphQLSchema } from 'graphql';
import { DEFAULT_ID_PATH } from './paths';
import { type FieldNode, type ReadOptions, scopeOf } from './scope';
import { assertRequirementShape } from './validate';

/**
 * `@permission(name:, type:, id:, onDeny:, message:)` — one Keto question per
 * directive, the vocabulary `@softistx/janus-graphql` uses. Declared in
 * `graphql/directives/permission.graphqls` and `PERMISSION_DIRECTIVE_SDL`.
 */
export const PERMISSION_DIRECTIVE_NAME = 'permission';

export type PermissionDenial = 'NOT_FOUND' | 'FORBIDDEN';

/** One `@permission` as written, after its defaults. */
export type PermissionArgs = {
	name: string;
	type: string;
	id: string;
	onDeny: PermissionDenial;
	message?: string;
};

/**
 * One `@permission` as the transform answers it: the one-term requirement
 * `[[{ namespace: type, permit: name, id }]]` that `evaluateRequirement`
 * takes, its denial, and its i18n key.
 */
export type FieldPermission = {
	permissions: PermissionRequirement;
	onDeny: PermissionDenial;
	/** i18n key; the shared `errors.*` one when the field does not say. */
	message?: string;
};

/**
 * Every `@permission` on a field, in declaration order, validated.
 *
 * Repeatable, so this is a list and the order is load-bearing: `view` then
 * `edit` is what turns a denial into 404 for a stranger and 403 for a viewer.
 * The `id` and `onDeny` defaults are applied here as well as in the SDL, which
 * graphql 17 does not always hand to `getDirective`.
 */
export function readPermissions(
	schema: GraphQLSchema,
	node: FieldNode,
	where: string,
	options: ReadOptions = {},
): FieldPermission[] {
	if (!isOurs(schema)) return [];
	const found = getDirective(schema, node, PERMISSION_DIRECTIVE_NAME) ?? [];
	const scope = scopeOf(node, `@permission on ${where}`, options);

	return found.map((raw) => {
		const args = permissionArgs(raw);
		const permissions = [
			[{ namespace: args.type, permit: args.name, id: args.id }],
		];
		assertRequirementShape(permissions, scope);
		return {
			permissions,
			onDeny: args.onDeny,
			...(args.message === undefined ? {} : { message: args.message }),
		};
	});
}

function permissionArgs(raw: Record<string, unknown>): PermissionArgs {
	const message = (raw['message'] as string | null | undefined) ?? undefined;
	return {
		name: raw['name'] as string,
		type: raw['type'] as string,
		id: (raw['id'] as string | null | undefined) ?? DEFAULT_ID_PATH,
		onDeny: (raw['onDeny'] ?? 'NOT_FOUND') as PermissionDenial,
		...(message === undefined ? {} : { message }),
	};
}

/**
 * `@permission` is a common name. A schema that declares its own — without
 * `name` and `type` — keeps it: only the declaration this package ships (or
 * one of the same shape) is read as a Keto question.
 */
function isOurs(schema: GraphQLSchema): boolean {
	const declared = schema.getDirective(PERMISSION_DIRECTIVE_NAME);
	const names = declared?.args.map((arg) => arg.name) ?? [];
	return names.includes('name') && names.includes('type');
}
