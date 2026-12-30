import { describe, expect, it } from 'bun:test';
import { resources } from './resources';

const messages = (node: unknown, path = ''): [string, string][] =>
	typeof node === 'string'
		? [[path, node]]
		: Object.entries(node as object).flatMap(([key, value]) =>
				messages(value, path ? `${path}.${key}` : key),
			);

describe('French typography', () => {
	const french = messages(resources.fr);

	it('has no breakable space before ? ! : ;', () => {
		expect(french.filter(([, text]) => / [?!:;]/.test(text))).toEqual([]);
	});

	it('has no doubled space, nor one before a full stop', () => {
		expect(french.filter(([, text]) => / {2}|'' \./.test(text))).toEqual([]);
	});
});
