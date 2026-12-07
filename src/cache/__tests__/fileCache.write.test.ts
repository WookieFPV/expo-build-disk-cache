import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Config } from "../../config/config.ts";
import { fileExists } from "../../file/fileExists.ts";
import type { ResolveBuildCacheProps } from "../../types/buildCacheProvider.ts";
import { fileCacheFactory, stagingDirName } from "../fileCache.ts";

const DAY_MS = 1000 * 60 * 60 * 24;

const baseArgs = {
	platform: "ios",
	projectRoot: process.cwd(),
	runOptions: {},
	fingerprintHash: "test",
} satisfies ResolveBuildCacheProps;

const makeConfig = (cacheDir: string, appPath: string): Config => ({
	cacheDir,
	enable: true,
	debug: false,
	cacheGcTimeDays: 7,
	getPath: () => appPath,
});

/** A fake `.app` bundle: a directory tree, like the real thing. */
const makeAppBundle = async (dir: string, files: Record<string, string>) => {
	for (const [name, content] of Object.entries(files)) {
		await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true });
		await fs.writeFile(path.join(dir, name), content);
	}
	return dir;
};

/** What is left in the staging folder of a cache directory (none of it a usable build). */
const stagedIn = async (cacheDir: string) =>
	fs.readdir(path.join(cacheDir, stagingDirName)).catch(() => []);

// chmod 000 does not block reads for root, and does nothing on Windows.
const cannotMakeUnreadable = process.getuid?.() === 0 || process.platform === "win32";

describe("fileCache write — atomic", () => {
	let workDir: string;
	let cacheDir: string;
	let appPath: string;

	beforeEach(async () => {
		workDir = await fs.mkdtemp(path.join(os.tmpdir(), "disk-cache-write-"));
		cacheDir = path.join(workDir, "cache");
		appPath = path.join(cacheDir, "fingerprint.test.app");
	});

	afterEach(async () => {
		// Undo the chmod of the interrupted-copy test, or rm cannot remove the file on some platforms.
		await fs.chmod(path.join(workDir, "build.app", "unreadable"), 0o644).catch(() => {});
		await fs.rm(workDir, { recursive: true, force: true });
	});

	it("copies an .app bundle into place and leaves nothing in the staging folder", async () => {
		const build = await makeAppBundle(path.join(workDir, "build.app"), {
			Info: "plist",
			"Frameworks/lib": "binary",
		});

		const cache = fileCacheFactory(baseArgs, makeConfig(cacheDir, appPath));
		await cache.write(build);

		expect(await fs.readFile(path.join(appPath, "Frameworks/lib"), "utf8")).toBe("binary");
		expect(await cache.has()).toBe(true);
		expect(await stagedIn(cacheDir)).toEqual([]);
	});

	it.skipIf(cannotMakeUnreadable)(
		"leaves no cache entry when the copy fails halfway (no partial build served as a hit)",
		async () => {
			// Regression test: the build used to be copied straight to its final path, so an
			// interrupted copy left a partial bundle there that the next run treated as a cache hit.
			const build = await makeAppBundle(path.join(workDir, "build.app"), {
				Info: "plist",
				unreadable: "secret",
			});
			await fs.chmod(path.join(build, "unreadable"), 0o000);

			const cache = fileCacheFactory(baseArgs, makeConfig(cacheDir, appPath));
			await expect(cache.write(build)).rejects.toThrow();

			expect(await cache.has()).toBe(false);
			expect(await stagedIn(cacheDir)).toEqual([]);
		},
	);

	it("lets concurrent writes of the same entry both succeed with a complete result", async () => {
		const build = await makeAppBundle(path.join(workDir, "build.app"), {
			Info: "plist",
			"Frameworks/lib": "binary",
		});

		const config = makeConfig(cacheDir, appPath);
		await Promise.all([
			fileCacheFactory(baseArgs, config).write(build),
			fileCacheFactory(baseArgs, config).write(build),
			fileCacheFactory(baseArgs, config).write(build),
		]);

		expect(await fs.readFile(path.join(appPath, "Frameworks/lib"), "utf8")).toBe("binary");
		expect(await stagedIn(cacheDir)).toEqual([]);
	});

	it("rejects without creating an entry when the build path does not exist", async () => {
		const cache = fileCacheFactory(baseArgs, makeConfig(cacheDir, appPath));

		await expect(cache.write(path.join(workDir, "missing.app"))).rejects.toThrow();

		expect(await fileExists(appPath)).toBe(false);
		expect(await stagedIn(cacheDir)).toEqual([]);
	});
});

describe("fileCache cleanup — abandoned writes", () => {
	let cacheDir: string;

	beforeEach(async () => {
		cacheDir = await fs.mkdtemp(path.join(os.tmpdir(), "disk-cache-abandoned-"));
	});

	afterEach(async () => {
		await fs.rm(cacheDir, { recursive: true, force: true });
	});

	const makeStagedEntry = async (name: string, ageDays: number) => {
		const entry = path.join(cacheDir, stagingDirName, name);
		await fs.mkdir(path.join(entry, "nested"), { recursive: true });
		await fs.writeFile(path.join(entry, "nested", "binary"), "partial");
		const t = new Date(Date.now() - ageDays * DAY_MS);
		await fs.utimes(entry, t, t);
		return entry;
	};

	it("removes a staged copy older than a day and keeps a recent one (a write still in progress)", async () => {
		const abandoned = await makeStagedEntry("fingerprint.old.app-123-abcd1234", 2);
		const inProgress = await makeStagedEntry("fingerprint.new.app-456-abcd1234", 0);

		const inUse = path.join(cacheDir, "fingerprint.in-use.app");
		const result = await fileCacheFactory(baseArgs, makeConfig(cacheDir, inUse)).cleanup();

		expect(await fileExists(abandoned)).toBe(false);
		expect(await fileExists(inProgress)).toBe(true);
		// Staged copies are not cache entries, so they do not count as deleted builds.
		expect(result.deletedCount).toBe(0);
	});

	it("removes abandoned staged copies even when cleanup of old builds is disabled", async () => {
		// cacheGcTimeDays: -1 keeps every build. A staged copy is not a build: it can never be served.
		const abandoned = await makeStagedEntry("fingerprint.old.app-123-abcd1234", 30);

		const inUse = path.join(cacheDir, "fingerprint.in-use.app");
		await fileCacheFactory(baseArgs, {
			...makeConfig(cacheDir, inUse),
			cacheGcTimeDays: -1,
		}).cleanup();

		expect(await fileExists(abandoned)).toBe(false);
	});
});
