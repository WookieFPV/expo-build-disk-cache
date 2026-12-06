// Runs inside the throwaway consumer project created by scripts/smoke-test.mjs, with the packed
// package installed from its tarball. Uses only Node built-ins so it runs on every supported Node.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// Strip env overrides so the config file below is what gets used.
for (const key of Object.keys(process.env)) {
	if (key.startsWith("DISK_CACHE_")) delete process.env[key];
}

const projectRoot = process.cwd();
const cacheDir = path.join(projectRoot, "cache-from-config-file");

// A YAML config file exercises cosmiconfig's search and its YAML loader.
fs.writeFileSync(path.join(projectRoot, "disk-cache.yml"), `cacheDir: ${cacheDir}\n`);

// Load it the way Expo CLI does: a CommonJS require of the package entry.
const pkg = require("expo-build-disk-cache");
const provider = pkg.default;

assert.equal(typeof provider.resolveBuildCache, "function", "resolveBuildCache export");
assert.equal(typeof provider.uploadBuildCache, "function", "uploadBuildCache export");
assert.deepEqual(pkg.buildDiskCacheProvider({ debug: true }), {
	plugin: "expo-build-disk-cache",
	options: { debug: true },
});

(async () => {
	const fingerprintHash = crypto.randomUUID();
	const props = { projectRoot, platform: "android", runOptions: {}, fingerprintHash };

	assert.equal(await provider.resolveBuildCache(props, undefined), null, "miss before upload");

	const buildPath = path.join(projectRoot, "app-debug.apk");
	fs.writeFileSync(buildPath, "placeholder apk");

	const cachedPath = await provider.uploadBuildCache({ ...props, buildPath }, undefined);
	assert.ok(cachedPath, "upload returns the cached path");
	assert.ok(
		cachedPath.startsWith(cacheDir),
		`cache path ${cachedPath} should be inside the cacheDir from disk-cache.yml (${cacheDir})`,
	);

	const resolvedPath = await provider.resolveBuildCache(props, undefined);
	assert.equal(resolvedPath, cachedPath, "hit after upload");
	assert.equal(fs.readFileSync(resolvedPath, "utf8"), "placeholder apk", "cached content");
})().catch((error) => {
	console.error(error);
	process.exit(1);
});
