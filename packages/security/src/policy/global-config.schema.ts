import { z } from 'zod';

// ---------------------------------------------------------------------------
// Reusable sub-schemas — shared between `global` and per-rule overrides
// ---------------------------------------------------------------------------

export const zCorsConfig = z.object({
	origins: z.array(z.string()).describe('Allowed CORS origins.'),
	methods: z.array(z.string()).describe('Allowed CORS HTTP methods.'),
	allowedHeaders: z.array(z.string()).describe('Allowed CORS request headers.'),
});

export const zRateLimitConfig = z.object({
	windowMs: z.number().describe('Rate-limit window size, in milliseconds.'),
	limit: z.number().describe('Maximum number of requests allowed per window.'),
});
