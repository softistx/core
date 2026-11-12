/**
 * The only rule terms the restricted profile admits: the declarative ones.
 * Nothing in them runs code or configures infrastructure. The schema picks
 * these, and the pre-check allows exactly their names.
 */
export const RESTRICTED_TERMS = {
	public: true,
	authenticated: true,
	permissions: true,
	relations: true,
} as const;

export const ALLOWED_TERMS: ReadonlySet<string> = new Set(
	Object.keys(RESTRICTED_TERMS),
);
