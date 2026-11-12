import { createLocalJWKSet } from 'jose';
import { RemotePolicyError } from './errors';
import type { PolicyStore, RemotePolicyLogger, StoredPolicy } from './types';
import { type Verified, verifyPolicyToken } from './verify';

export interface LoadOptions {
	typ: string;
	audience: string;
	issuer?: string;
	now: () => number;
	logger: RemotePolicyLogger;
	fail: (error: RemotePolicyError) => void;
}

/**
 * Reads the store and verifies the saved token offline against the saved key
 * set. An expired copy is accepted as last known good, with a warning: a
 * publisher outage must not take the service down. Anything else wrong with
 * it is reported as `STORE` and ignored.
 */
export async function loadStored(
	store: PolicyStore,
	options: LoadOptions,
): Promise<{ verified: Verified; etag?: string } | null> {
	try {
		const stored = await store.read();
		if (!stored) return null;
		const verified = await verifyPolicyToken(
			stored.jws,
			createLocalJWKSet(stored.jwks),
			{
				typ: options.typ,
				audience: options.audience,
				now: options.now(),
				ignoreExpiry: true,
				...(options.issuer ? { issuer: options.issuer } : {}),
			},
		);
		if (verified.expired) {
			options.logger.warn(
				'remotePolicy: the stored policy is expired; serving it until a pull succeeds',
				{ ver: verified.ver },
			);
		}
		return { verified, ...(stored.etag ? { etag: stored.etag } : {}) };
	} catch (error) {
		options.fail(
			new RemotePolicyError(
				'STORE',
				`the stored policy was not used: ${error instanceof Error ? error.message : String(error)}`,
				{ cause: error },
			),
		);
		return null;
	}
}

/** Writes an accepted policy; a failure is reported as `STORE` and never thrown. */
export async function saveStored(
	store: PolicyStore,
	value: StoredPolicy,
	fail: (error: RemotePolicyError) => void,
): Promise<void> {
	try {
		await store.write(value);
	} catch (error) {
		fail(
			new RemotePolicyError(
				'STORE',
				`could not write the policy store: ${error instanceof Error ? error.message : String(error)}`,
				{ cause: error },
			),
		);
	}
}
