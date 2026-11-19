import { appendFile } from 'node:fs/promises';

/**
 * The lines `publish.yml`'s `close-issues` job reads: `published` is
 * `true`/`false`, `published-packages` the JSON `[{name,version}]` of what this
 * run put on npmjs (single line, as `$GITHUB_OUTPUT` needs).
 */
export function githubOutputLines(
	published: readonly { name: string; version: string }[],
): string {
	return `published=${published.length > 0}\npublished-packages=${JSON.stringify(published)}\n`;
}

/** Appends them to the file `$GITHUB_OUTPUT` names. */
export async function writeGithubOutput(
	outputPath: string,
	published: readonly { name: string; version: string }[],
): Promise<void> {
	await appendFile(outputPath, githubOutputLines(published));
}
