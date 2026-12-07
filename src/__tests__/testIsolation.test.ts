import { describe, expect, it } from "bun:test";
import os from "node:os";
import envPaths from "env-paths";
import { getDefaultCacheDir } from "../cache/cacheDirectory.ts";
import { getConfig, packageName } from "../config/config.ts";
import { xdgConfig } from "../utils/npmXdgBasedir.ts";
import { testRoot } from "./test-setup.ts";

/**
 * Guards test-setup.ts: if any of these stop resolving into testRoot, tests start writing to
 * the developer's real cache dirs or reading their config again.
 */
describe("test isolation", () => {
	it("redirects machine paths into the test root", () => {
		expect(os.tmpdir()).toStartWith(testRoot);
		expect(os.homedir()).toStartWith(testRoot);
		expect(require("node:os").homedir()).toStartWith(testRoot);
		expect(process.cwd()).toStartWith(testRoot);
		expect(xdgConfig).toStartWith(testRoot);
	});

	it("resolves the library's default and config paths into the test root", () => {
		const paths = envPaths(packageName, { suffix: "" });
		expect(paths.temp).toStartWith(testRoot);
		expect(paths.config).toStartWith(testRoot);
		expect(getDefaultCacheDir()).toStartWith(testRoot);
		expect(getConfig().cacheDir).toStartWith(testRoot);
	});

	it("clears DISK_CACHE_* env vars", () => {
		expect(Object.keys(process.env).filter((name) => name.startsWith("DISK_CACHE_"))).toEqual([]);
	});
});
