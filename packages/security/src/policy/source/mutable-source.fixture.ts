import type { CompiledPolicy } from '../compile';
import { parseRules } from '../load-rules';
import { type PolicySource, policySource } from './policy-source';

/** A source whose policy a spec swaps by hand; `set(null)` withdraws it. */
export function mutableSource(rules: unknown | null) {
	let policy: CompiledPolicy | null = rules ? parseRules(rules) : null;
	const listeners = new Set<(p: CompiledPolicy | null) => void>();
	const source: PolicySource = policySource({
		current: () => policy,
		subscribe: (listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	});
	return {
		source,
		set(next: unknown | null) {
			policy = next ? parseRules(next) : null;
			for (const listener of listeners) listener(policy);
		},
	};
}
