import { GraphQLError } from 'graphql';
import {
	POLICY_REFUSAL_BRAND,
	type PolicyRefusalCode,
	STATUS_BY_CODE,
} from '../refusal';

/**
 * The `GraphQLError` the GraphQL guard refuses with. A client reads only its
 * `message`, the i18n key `messageKey`, and `extensions` (`code`, plus what
 * `extra` adds) — never the rule's reason.
 *
 * The reason stays on the error as `debugMessage`, beside the brand, `status`,
 * `messageKey` and `errorCode` the Hono `PolicyRefusal` carries, so
 * `isPolicyRefusal` recognises it: `createMaskError` and `createFormatError`
 * of `@softistx/shared-graphql` then show `debugMessage` in development only.
 * None of these properties is enumerable, and `GraphQLError#toJSON` writes
 * only `message`, `locations`, `path` and `extensions`, so none is serialised.
 */
export function graphqlRefusal(
	errorCode: PolicyRefusalCode,
	messageKey: string,
	debugMessage: string,
	extra: Record<string, unknown> = {},
): GraphQLError {
	const error = new GraphQLError(messageKey, {
		extensions: { code: errorCode, ...extra },
	});
	Object.defineProperties(error, {
		[POLICY_REFUSAL_BRAND]: { value: true },
		status: { value: STATUS_BY_CODE[errorCode] },
		messageKey: { value: messageKey },
		errorCode: { value: errorCode },
		debugMessage: { value: debugMessage },
	});
	return error;
}
