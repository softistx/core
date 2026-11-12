import { RemotePolicyError } from './errors';

export type Pulled =
	| { notModified: true }
	| { notModified: false; jws: string; etag?: string };

export interface PullOptions {
	url: string;
	token?: string | (() => string | Promise<string>);
	etag?: string;
	fetch: typeof fetch;
}

/** One conditional GET of the signed rules. */
export async function pullSigned(options: PullOptions): Promise<Pulled> {
	const headers: Record<string, string> = {
		accept: 'application/jwt, text/plain',
	};
	try {
		const token =
			typeof options.token === 'function'
				? await options.token()
				: options.token;
		if (token) headers['authorization'] = `Bearer ${token}`;
	} catch (error) {
		throw new RemotePolicyError('FETCH_FAILED', 'the token function threw', {
			cause: error,
		});
	}
	if (options.etag) headers['if-none-match'] = options.etag;
	let response: Response;
	let body = '';
	try {
		response = await options.fetch(options.url, { headers });
		if (response.status === 200) body = (await response.text()).trim();
	} catch (error) {
		throw new RemotePolicyError(
			'FETCH_FAILED',
			`could not reach ${options.url}: ${error instanceof Error ? error.message : String(error)}`,
			{ cause: error },
		);
	}
	if (response.status === 304) return { notModified: true };
	if (response.status !== 200) {
		throw new RemotePolicyError(
			'HTTP_STATUS',
			`${options.url} answered ${response.status}`,
		);
	}
	const etag = response.headers.get('etag') ?? undefined;
	return { notModified: false, jws: body, ...(etag ? { etag } : {}) };
}
