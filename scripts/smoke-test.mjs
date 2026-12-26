// Packs the built package, installs the tarball into a throwaway consumer project and runs
// scripts/smoke-consumer.cjs against it with the current `node`.
//
// This checks what Bun-based unit tests cannot:
// - the published tarball (the `files` field, `main`, CJS output) loads in real Node.js,
// - every runtime dependency accepts this Node version (`--engine-strict` fails the install
//   if a dependency's `engines.node` excludes it), so CI on the lowest supported Node catches
//   a dependency bump that silently raises our Node floor.
//
// Run `bun run build` first. Usage: `node scripts/smoke-test.mjs` (Linux/macOS, as in CI)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

if (!fs.existsSync(path.join(repoRoot, "dist", "index.js"))) {
	console.error("dist/index.js is missing - run `bun run build` first.");
	process.exit(1);
}

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "expo-build-disk-cache-smoke-"));
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit" });

try {
	const packOutput = execFileSync("npm", ["pack", "--json", "--pack-destination", workDir], {
		cwd: repoRoot,
		encoding: "utf8",
	});
	// npm <= 11 prints an array, npm 12 an object keyed by package name.
	const [packed] = Object.values(JSON.parse(packOutput));
	const tarball = path.join(workDir, packed.filename);

	const consumerDir = path.join(workDir, "consumer");
	fs.mkdirSync(consumerDir);
	fs.writeFileSync(
		path.join(consumerDir, "package.json"),
		JSON.stringify({ name: "smoke-consumer", version: "1.0.0", private: true }, null, 2),
	);
	run(
		"npm",
		[
			"install",
			"--engine-strict",
			"--no-audit",
			"--no-fund",
			"--no-package-lock",
			"--ignore-scripts",
			tarball,
		],
		consumerDir,
	);

	fs.copyFileSync(
		path.join(repoRoot, "scripts", "smoke-consumer.cjs"),
		path.join(consumerDir, "smoke-consumer.cjs"),
	);
	run(process.execPath, ["smoke-consumer.cjs"], consumerDir);
	console.log(`Smoke test passed on Node ${process.version}`);
} finally {
	fs.rmSync(workDir, { recursive: true, force: true });
}
