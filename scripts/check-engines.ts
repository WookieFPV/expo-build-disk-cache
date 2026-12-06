// Fails if any runtime dependency (direct or transitive) declares an `engines.node` range that
// excludes a Node.js version this package claims to support in its own `engines.node`.
//
// Without this, a dependency bump can silently raise our Node floor: users on an older (but
// still "supported") Node get EBADENGINE install failures under Yarn 1 / engine-strict.
//
// Usage: `bun scripts/check-engines.ts` (after `bun install`)
import fs from "node:fs";
import path from "node:path";
import { semver } from "bun";

type PackageJson = {
	name: string;
	version: string;
	dependencies?: Record<string, string>;
	optionalDependencies?: Record<string, string>;
	engines?: { node?: string };
};

const repoRoot = path.resolve(import.meta.dir, "..");
const readJson = (file: string) => JSON.parse(fs.readFileSync(file, "utf8")) as PackageJson;
const rootPkg = readJson(path.join(repoRoot, "package.json"));

const ownRange = rootPkg.engines?.node;
if (!ownRange) throw new Error("package.json has no engines.node");

// One probe per Node major: its first release and a late patch. Every probe that falls inside
// our own range must also satisfy each dependency's range.
const LATEST_MAJOR_TO_CHECK = 40;
const probes: string[] = [];
for (let major = 0; major <= LATEST_MAJOR_TO_CHECK; major++) {
	for (const version of [`${major}.0.0`, `${major}.99.99`]) {
		if (semver.satisfies(version, ownRange)) probes.push(version);
	}
}
if (probes.length === 0) throw new Error(`No Node versions match engines.node "${ownRange}"`);

/** Node's resolution: look in node_modules of `fromDir` and each parent directory. */
function findPackageDir(name: string, fromDir: string): string | null {
	let dir = fromDir;
	while (true) {
		const candidate = path.join(dir, "node_modules", name);
		if (fs.existsSync(path.join(candidate, "package.json"))) return candidate;
		const parent = path.dirname(dir);
		if (parent === dir) return null;
		dir = parent;
	}
}

const problems: string[] = [];
const visited = new Set<string>();

function visit(pkgDir: string, via: string[]) {
	const realDir = fs.realpathSync(pkgDir);
	if (visited.has(realDir)) return;
	visited.add(realDir);

	const pkg = readJson(path.join(realDir, "package.json"));
	const chain = [...via, `${pkg.name}@${pkg.version}`];
	const depRange = pkg.engines?.node;
	if (depRange && pkgDir !== repoRoot) {
		const unsupported = probes.filter((v) => !semver.satisfies(v, depRange));
		if (unsupported.length > 0) {
			problems.push(
				`${chain.join(" > ")} requires node "${depRange}", but ${rootPkg.name} declares "${ownRange}" (fails for: ${unsupported.join(", ")})`,
			);
		}
	}

	const required = Object.keys(pkg.dependencies ?? {});
	const optional = new Set(Object.keys(pkg.optionalDependencies ?? {}));
	for (const name of new Set([...required, ...optional])) {
		const depDir = findPackageDir(name, realDir);
		if (depDir) visit(depDir, chain);
		else if (!optional.has(name)) problems.push(`${chain.join(" > ")}: cannot find "${name}"`);
	}
}

visit(repoRoot, []);

if (problems.length > 0) {
	console.error(`Runtime dependencies incompatible with engines.node "${ownRange}":\n`);
	for (const problem of problems) console.error(`- ${problem}`);
	process.exit(1);
}
console.log(
	`OK: ${visited.size - 1} runtime packages are compatible with engines.node "${ownRange}".`,
);
