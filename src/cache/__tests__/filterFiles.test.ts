import { describe, expect, it } from "bun:test";
import { devClientSuffix, filePrefix } from "../../buildCache";
import { isTempEntry, isValidFile, tempMarker } from "../filterFiles";

describe("isValidFile", () => {
	const uuid = "6c0f0807-f9e0-4ef0-8db9-6f624e288e60";
	it.each([
		// Valid cases
		[[filePrefix, uuid, ".apk"].join(""), true],
		[[filePrefix, uuid, devClientSuffix, ".apk"].join(""), true],

		[[filePrefix, uuid, ".app"].join(""), true],
		[[filePrefix, uuid, devClientSuffix, ".app"].join(""), true],

		// Invalid cases
		[[filePrefix, uuid, ".txt"].join(""), false],
		[[filePrefix, uuid, devClientSuffix, ".txt"].join(""), false],
		[[uuid, ".apk"].join(""), false],
		// An in-progress write is never a cache entry
		[[filePrefix, uuid, ".app", tempMarker, "123-abcd1234"].join(""), false],
	] satisfies Array<[string, boolean]>)("isValidFile %s should return %p", (file, expected) => {
		expect(isValidFile(file)).toBe(expected);
	});
});

describe("isTempEntry", () => {
	it.each([
		[`${filePrefix}abc.app${tempMarker}123-abcd1234`, true],
		[`${filePrefix}abc.apk${tempMarker}123-abcd1234`, true],
		[`${filePrefix}abc.app`, false],
		[`unrelated.app${tempMarker}123`, false],
	] satisfies Array<[string, boolean]>)("isTempEntry %s should return %p", (file, expected) => {
		expect(isTempEntry(file)).toBe(expected);
	});
});
