#!/usr/bin/env bun

/** SessionStart: put the token-economy rule in Claude's context. */

import { runHook } from '../../lib/hook';
import { buildRule } from '../lib/economy';

await runHook('economy', () => ({
	hookSpecificOutput: {
		hookEventName: 'SessionStart',
		additionalContext: buildRule(process.env),
	},
}));
