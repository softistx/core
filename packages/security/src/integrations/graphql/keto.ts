import { oryRelations } from './ory';

/**
 * The `keto` entrypoint, kept so existing imports keep working.
 *
 * `ketoPermissions()` is `oryRelations()` under its old name. New code imports
 * `oryRelations` from `@softistx/security/integrations/graphql/ory`.
 *
 * ```ts
 * applyGraphqlPolicy(schema, rawRules, {
 *   getClaims: (ctx) => (ctx as IContext).claims,
 *   permissions: ketoPermissions(),
 * });
 * ```
 */
export const ketoPermissions = oryRelations;

export { oryRelations } from './ory';
