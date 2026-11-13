import type { GraphQLError } from 'graphql';

/** The rule's reason a refusal keeps off the wire, as `debugMessage`. */
export function reasonOf(error: GraphQLError | undefined): string | undefined {
	return (error?.originalError as { debugMessage?: string } | undefined)
		?.debugMessage;
}
