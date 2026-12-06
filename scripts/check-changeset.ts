// Fails a PR that changes what consumers install (runtime dependencies or supported Node range)
// without adding a changeset, so such a change can't reach a release unannounced (see #131,
// which raised the effective Node floor without a changelog entry).
//
// Deliberately narrow: devDependency, CI and docs PRs never need a changeset.
//
// Usage: `bun scripts/check-changeset.ts <base-ref>` (e.g. origin/main)
import { $ } from "bun";

const base = process.argv[2] ?? "origin/main";
const RELEASE_RELEVANT_FIELDS = [
	"dependencies",
	"peerDependencies",
	"optionalDependencies",
	"engines",
] as const;

const mergeBase = (await $`git merge-base ${base} HEAD`.text()).trim();
const readPackageJson = async (ref: string) =>
	JSON.parse(await $`git show ${ref}:package.json`.text()) as Record<string, unknown>;

const before = await readPackageJson(mergeBase);
const after = await readPackageJson("HEAD");
const changedFields = RELEASE_RELEVANT_FIELDS.filter(
	(field) => JSON.stringify(before[field]) !== JSON.stringify(after[field]),
);

if (changedFields.length === 0) {
	console.log("OK: no release-relevant package.json changes.");
	process.exit(0);
}

const addedChangesets = (
	await $`git diff --name-only --diff-filter=A ${mergeBase} HEAD -- .changeset`.text()
)
	.split("\n")
	.filter((file) => file.endsWith(".md") && !file.endsWith("README.md"));

if (addedChangesets.length > 0) {
	console.log(`OK: package.json ${changedFields.join(", ")} changed; changeset added.`);
	process.exit(0);
}

console.error(
	`package.json ${changedFields.join(", ")} changed, which affects every user installing this package, but no changeset was added.\nRun \`bun run changeset\` and commit the file in .changeset/.`,
);
process.exit(1);
