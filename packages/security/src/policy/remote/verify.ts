import {
	decodeJwt,
	errors,
	type JWTPayload,
	type JWTVerifyGetKey,
	jwtVerify,
} from 'jose';
import type { CompiledPolicy } from '../compile';
import { parseRules } from '../load-rules';
import { RemotePolicyError } from './errors';

/** Asymmetric only: a shared secret cannot tell a publisher from a reader. */
export const ALGORITHMS = ['RS256', 'PS256', 'ES256', 'EdDSA'];

export interface VerifyOptions {
	typ: string;
	audience: string;
	issuer?: string;
	now: number;
	/**
	 * Verify as of the token's own `iat`, so `exp` cannot refuse it: a stored
	 * copy outlives its expiry. The caller reports an expired one.
	 */
	ignoreExpiry?: boolean;
}

export interface Verified {
	ver: number;
	iat: number;
	schema?: string;
	/** `exp` in seconds, when the token has one. */
	exp?: number;
	expired: boolean;
	policy: CompiledPolicy;
}

function mapJoseError(error: unknown): RemotePolicyError {
	const message = error instanceof Error ? error.message : String(error);
	if (
		error instanceof errors.JWTExpired ||
		error instanceof errors.JWTClaimValidationFailed
	) {
		return new RemotePolicyError('CLAIMS', message, { cause: error });
	}
	if (
		error instanceof errors.JOSEError &&
		error.code !== 'ERR_JOSE_GENERIC' &&
		error.code !== 'ERR_JWKS_TIMEOUT'
	) {
		return new RemotePolicyError('SIGNATURE', message, { cause: error });
	}
	return new RemotePolicyError('FETCH_FAILED', message, { cause: error });
}

function claims(payload: JWTPayload): {
	ver: number;
	iat: number;
	rules: object;
} {
	const { ver, iat, rules } = payload;
	if (typeof ver !== 'number' || !Number.isInteger(ver) || ver < 1) {
		throw new RemotePolicyError('CLAIMS', '`ver` must be a positive integer');
	}
	if (typeof iat !== 'number') {
		throw new RemotePolicyError('CLAIMS', '`iat` is required');
	}
	if (typeof rules !== 'object' || rules === null) {
		throw new RemotePolicyError('CLAIMS', '`rules` must be an object');
	}
	return { ver, iat, rules };
}

/** Verifies a compact JWS and compiles its rules under the restricted profile. */
export async function verifyPolicyToken(
	jws: string,
	getKey: JWTVerifyGetKey,
	options: VerifyOptions,
): Promise<Verified> {
	let asOf = options.now;
	if (options.ignoreExpiry) {
		try {
			const { iat, nbf } = decodeJwt(jws);
			if (nbf !== undefined && nbf * 1000 > options.now) {
				throw new RemotePolicyError('CLAIMS', '"nbf" claim is in the future');
			}
			asOf = Math.max(iat ?? 0, nbf ?? 0) * 1000;
		} catch (error) {
			throw error instanceof RemotePolicyError ? error : mapJoseError(error);
		}
	}
	let payload: JWTPayload;
	try {
		({ payload } = await jwtVerify(jws, getKey, {
			algorithms: ALGORITHMS,
			typ: options.typ,
			audience: options.audience,
			...(options.issuer ? { issuer: options.issuer } : {}),
			requiredClaims: ['iat', 'exp'],
			currentDate: new Date(asOf),
		}));
	} catch (error) {
		throw mapJoseError(error);
	}
	const { ver, iat, rules } = claims(payload);
	const { schema } = payload;
	let policy: CompiledPolicy;
	try {
		policy = parseRules(rules, { profile: 'restricted' });
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		throw new RemotePolicyError('RULES_REFUSED', message, { cause: error });
	}
	return {
		ver,
		iat,
		policy,
		expired:
			typeof payload.exp === 'number' && payload.exp * 1000 <= options.now,
		...(typeof payload.exp === 'number' ? { exp: payload.exp } : {}),
		...(typeof schema === 'string' ? { schema } : {}),
	};
}
