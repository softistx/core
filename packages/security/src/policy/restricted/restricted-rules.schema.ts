import { z } from 'zod';
import { zGraphqlRuleEntry } from '../graphql/schema';
import { methodMap } from '../rest/method-map';
import { zRestRuleEntry } from '../rest/schema';
import { RESTRICTED_TERMS } from './terms';

const zRestrictedRestEntry = zRestRuleEntry.pick(RESTRICTED_TERMS).strict();
const zRestrictedGraphqlEntry = zGraphqlRuleEntry
	.pick(RESTRICTED_TERMS)
	.strict();

const zRestrictedGlobal = z
	.object({
		basePath: z.string().optional(),
		unmatched: z.literal('deny').default('deny'),
	})
	.strict();

const zRestrictedMethodMap = methodMap(zRestrictedRestEntry);

const zRestrictedFieldMap = z.record(z.string(), zRestrictedGraphqlEntry);

/**
 * The rules document a remote source may deliver: `public`, `authenticated`,
 * `permissions` and `relations` only, and `global.unmatched` fixed to `deny`
 * (absent becomes `deny`). Every other key is refused, so a document fetched
 * from elsewhere can never carry code (`expression`) or configure the service
 * (`providers`, `cors`, `rateLimit`).
 */
export const RestrictedRulesSchema = z
	.object({
		global: zRestrictedGlobal.prefault({}),
		rest: z.record(z.string(), zRestrictedMethodMap).optional(),
		graphql: z.record(z.string(), zRestrictedFieldMap).optional(),
	})
	.strict();

export type RestrictedRules = z.infer<typeof RestrictedRulesSchema>;
