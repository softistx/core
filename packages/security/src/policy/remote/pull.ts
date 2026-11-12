import { RemotePolicyError } from './errors';

export type Pulled =
	| { notModified: true }
	| { notModified: false; jws: string; etag?: string };

export interface PullOptions {
	url: string;
	token?: string | (() => string | Promise<string>);
	etag?: string;
	fetch: typeof fetch;
	/** Aborts the request: the timeout, or `stop()`. */
	signal: AbortSignal;
}

/** Rejects when `signal` aborts, even if the fetch implementation ignores it. */
function raceAbort<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
	const aborted = new Promise<never>((_, reject) => {
		if (signal.aborted) return reject(signal.reason);
		signal.addEventListener('abort', () => reject(signal.reason), {
			once: true,
		});
	});
	aborted.catch(() => {});
	return Promise.race([work, aborted]);
}

/** One conditional GET of the signed rules. */
export async function pullSigned(options: PullOptions): Promise<Pulled> {
	const headers: Record<string, string> = {
		accept: 'application/jwt, text/plain',
	};
	try {
		const { token: source } = options;
		const token =
			typeof source === 'function'
				? await raceAbort(
						Promise.resolve().then(() => source()),
						options.signal,
					)
				: source;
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
		const { signal } = options;
		response = await raceAbort(
			options.fetch(options.url, { headers, signal }),
			signal,
		);
		if (response.status === 200) {
			body = (await raceAbort(response.text(), signal)).trim();
		}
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
