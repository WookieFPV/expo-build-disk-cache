// Changelog generator: @changesets/changelog-github (PR + commit links, "Thanks @author!"), except
// that the maintainers listed in `maintainers` are not thanked. External contributors still are.
//
// Configured in .changeset/config.json:
//   "changelog": ["./changelog.mjs", { "repo": "org/repo", "maintainers": ["login"] }]
import github from "@changesets/changelog-github";

// Matches one markdown user link as rendered by changelog-github: [@login](https://github.com/login)
const USER_LINK = /\[@([^\]]+)\]\([^)]*\)/g;
const THANKS = / Thanks ((?:\[@[^\]]+\]\([^)]*\)(?:, )?)+)!/;

/** Removes maintainers from the " Thanks …!" part of a release line, or the whole part if empty. */
export const stripMaintainerThanks = (line, maintainers) => {
	if (maintainers.length === 0) return line;
	const isMaintainer = (login) => maintainers.some((m) => m.toLowerCase() === login.toLowerCase());

	// Only look at the prefix before the summary (" - "), so a summary that happens to contain
	// "Thanks [@x](…)!" is never rewritten.
	const summaryStart = line.indexOf(" - ");
	const prefix = summaryStart === -1 ? line : line.slice(0, summaryStart);
	const rest = summaryStart === -1 ? "" : line.slice(summaryStart);

	const newPrefix = prefix.replace(THANKS, (_match, users) => {
		const kept = [...users.matchAll(USER_LINK)]
			.filter(([, login]) => !isMaintainer(login))
			.map(([link]) => link);
		return kept.length > 0 ? ` Thanks ${kept.join(", ")}!` : "";
	});
	return newPrefix + rest;
};

const splitOptions = (options) => {
	const { maintainers = [], ...githubOptions } = options ?? {};
	return { maintainers, githubOptions };
};

export default {
	getDependencyReleaseLine: (changesets, dependenciesUpdated, options) =>
		github.getDependencyReleaseLine(
			changesets,
			dependenciesUpdated,
			splitOptions(options).githubOptions,
		),
	getReleaseLine: async (changeset, type, options) => {
		const { maintainers, githubOptions } = splitOptions(options);
		const line = await github.getReleaseLine(changeset, type, githubOptions);
		return stripMaintainerThanks(line, maintainers);
	},
};
