import { oryRelations } from './ory';

/**
 * The `keto` entrypoint, kept so existing imports keep working.
 *
 * `ketoPermissions()` is `oryRelations()` under its old name: same provider,
 * same wiring, same errors. New code imports `oryRelations` from
 * `@softistx/security/integrations/hono/ory`.
 *
 * ```ts
 * app.use('/api/*', policyGuard(rawRules, { permissions: ketoPermissions() }));
 * ```
 */
export const ketoPermissions = oryRelations;

export { oryRelations } from './ory';
