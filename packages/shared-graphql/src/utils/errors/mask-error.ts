import {
	type LocaleKey,
	type TranslationContext,
	translate as translateBase,
} from '@softistx/i18n';
import {
	CustomException,
	ErrorCode,
	isPolicyRefusal,
	type PolicyRefusalShape,
} from '@softistx/shared-exceptions';
import { MONGO_UTILS, mongoose } from '@softistx/shared-mongo';
import { GraphQLError } from 'graphql';
import type { MaskError } from 'graphql-yoga';
import { denialMessageKey } from './denial';
import { isOryUnavailable, serviceUnavailableError } from './ory-unavailable';
import {
	isOriginalGraphQLError,
	unexpectedErrorExtensions,
} from './unexpected';

type Translate<K extends LocaleKey> = (
	message: K,
	context?: TranslationContext,
) => string;

/**
 * Yoga's `maskedErrors.maskError`, taught this repo's exceptions.
 *
 * Yoga masks anything that is not a `GraphQLError` as "Unexpected error." —
 * and `CustomException` extends `Error`, so out of the box a service's
 * `notFound()` or `forbidden()` reaches the client as an opaque 500. This
 * turns one into a `GraphQLError` with the translated message, the
 * exception's `code` in `extensions`, and a matching HTTP status
 * (`UNAUTHENTICATED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404); a Mongoose error
 * goes through `castError` first, as `createFormatError` does for Apollo.
 * `OryUnavailable` (@nxgt/ory-sdk) becomes a 503 `SERVICE_UNAVAILABLE`, never
 * a denial. A `denial()` — what the directives, `requireUser` and `can` throw
 * — keeps its code and status, and its message is translated with `translate`. Everything else is masked as Yoga's default masks it: a
 * `GraphQLError` thrown on purpose — or raised by validation — passes, and one
 * that only wraps a plain `Error` a resolver threw is replaced by `message`,
 * so an internal message never reaches the client.
 * Each error it builds keeps the `path` and `locations` of the one Yoga
 * handed it, so the client still sees which field failed.
 *
 * `debugMessage` (a `CustomException`'s, an outage's) and an unexpected
 * error's original reach the client only when Yoga's `isDev` is true. Yoga
 * does not derive `isDev` from `NODE_ENV` for a custom `maskError`, so pass it:
 *
 *     createYoga({
 *       maskedErrors: {
 *         maskError: createMaskError(translate),
 *         isDev: process.env.NODE_ENV === 'development',
 *       },
 *     })
 */
export function createMaskError<K extends LocaleKey>(
	translate: Translate<K> = translateBase,
): MaskError {
	return (error, message, isDev) => {
		const original =
			error instanceof GraphQLError && error.originalError
				? error.originalError
				: error;

		if (isOryUnavailable(original))
			return located(serviceUnavailableError(original, isDev === true), error);

		const key = denialMessageKey(original);
		if (key !== undefined) {
			return new GraphQLError(translate(key as K), {
				...locationOf(error),
				extensions: (original as GraphQLError).extensions,
			});
		}

		if (isPolicyRefusal(original))
			return located(refusalError(original, translate, isDev), error);

		if (
			original instanceof CustomException ||
			original instanceof mongoose.MongooseError
		) {
			return located(exceptionError(original, translate, isDev), error);
		}

		if (isOriginalGraphQLError(error)) return error;
		return new GraphQLError(message, {
			...locationOf(error),
			extensions: unexpectedErrorExtensions(original, isDev),
		});
	};
}

function exceptionError<K extends LocaleKey>(
	original: CustomException | mongoose.MongooseError,
	translate: Translate<K>,
	isDev: boolean | undefined,
): GraphQLError {
	const exception =
		original instanceof mongoose.MongooseError
			? MONGO_UTILS.castError(original)
			: original;
	// The exception carries the status itself.
	const status = exception.code;
	return new GraphQLError(
		exception.errorCode === ErrorCode.ValidationError
			? exception.message
			: translate(exception.message as K, exception.options),
		{
			extensions: {
				code: exception.errorCode,
				...(status ? { http: { status } } : {}),
				...(isDev && exception.debugMessage
					? { debugMessage: exception.debugMessage }
					: {}),
			},
		},
	);
}

/** A `@softistx/security` 5.0 `PolicyRefusal`, as the error a client reads. */
function refusalError<K extends LocaleKey>(
	refusal: PolicyRefusalShape,
	translate: Translate<K>,
	isDev: boolean | undefined,
): GraphQLError {
	return new GraphQLError(translate(refusal.messageKey as K), {
		extensions: {
			code: refusal.errorCode,
			http: { status: refusal.status },
			...(isDev && refusal.debugMessage
				? { debugMessage: refusal.debugMessage }
				: {}),
		},
	});
}

/** `masked` again, at the place `error` happened. */
function located(masked: GraphQLError, error: unknown): GraphQLError {
	return new GraphQLError(masked.message, {
		...locationOf(error),
		extensions: masked.extensions,
	});
}

/** Where the masked error happened, kept so the client still sees a `path`. */
function locationOf(error: unknown) {
	if (!(error instanceof GraphQLError)) return {};
	return {
		nodes: error.nodes ?? null,
		source: error.source,
		positions: error.positions,
		path: error.path,
	};
}
