import { afterAll, afterEach, jest, mock } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Test isolation: `bun test` must only touch a temp dir it deletes afterwards, and must not read
 * the developer's DISK_CACHE_* env vars or config files.
 *
 * This preload runs before any test file is loaded, so everything below is in place before
 * env-paths, cosmiconfig and src/config compute their paths. They do that once, at module load.
 * That is also why only node builtins are imported above: ES imports are hoisted.
 */
export const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), "expo-build-disk-cache-test-"));

const home = path.join(testRoot, "home");
const projectRoot = path.join(home, "project");
const tmp = path.join(testRoot, "tmp");
for (const dir of [projectRoot, tmp]) fs.mkdirSync(dir, { recursive: true });

// os.tmpdir() reads $TMPDIR on every call, and env-paths derives its `temp` dir from it.
process.env["TMPDIR"] = tmp;
process.env["HOME"] = home;
process.env["XDG_CONFIG_HOME"] = path.join(home, ".config");
process.env["XDG_CACHE_HOME"] = path.join(home, ".cache");
process.env["XDG_DATA_HOME"] = path.join(home, ".local", "share");
process.env["XDG_STATE_HOME"] = path.join(home, ".local", "state");
// Bun reads $HOME once at startup, so os.homedir() ignores the assignment above. Replace it on
// the shared `os` object, which `import os from "node:os"` and `require("os")` both see (named
// imports would not, and nothing uses one). testIsolation.test.ts checks that this held.
os.homedir = () => home;

for (const name of Object.keys(process.env)) {
	if (name.startsWith("DISK_CACHE_")) delete process.env[name];
}

// cosmiconfig searches from the cwd up to the home dir. Starting below the fake home keeps it
// from reading config files (or a package.json) anywhere on the real machine.
process.chdir(projectRoot);

afterAll(() => {
	fs.rmSync(testRoot, { recursive: true, force: true });
});

export const mockLogger = {
	log: jest.fn(),
	debug: jest.fn(),
	info: jest.fn(),
	warn: jest.fn(),
	error: jest.fn(),
};

afterEach(() => {
	jest.clearAllMocks();
});

mock.module("../logger.ts", () => ({
	logger: mockLogger,
}));
