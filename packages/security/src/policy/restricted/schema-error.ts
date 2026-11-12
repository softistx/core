import { RestrictedRulesError } from './restricted-check';

/**
 * Maps a schema failure of the restricted profile into the one error type
 * callers handle: a `RestrictedRulesError` with `path: message` lines.
 */
export function restrictedSchemaError(error: {
	issues: readonly { path: readonly PropertyKey[]; message: string }[];
}): RestrictedRulesError {
	return new RestrictedRulesError(
		error.issues.map((i) => {
			const path = i.path.map(String).join('.');
			return `${path || '(document)'}: ${i.message}`;
		}),
	);
}
