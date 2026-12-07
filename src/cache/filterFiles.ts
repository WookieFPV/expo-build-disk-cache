import fs from "node:fs/promises";
import path from "node:path";
import { filePrefix } from "../buildCache.ts";

const validExtensions = [".apk", ".app"];

/**
 * Marks an in-progress write: a build is copied to `<entry>.tmp-<id>` and renamed into place once
 * complete. The name never ends in `.apk`/`.app`, so a half-written copy is never a cache hit.
 */
export const tempMarker = ".tmp-";

/**
 * Checks if a file is a valid-cached app artifact
 */
export const isValidFile = (filePath: string): boolean => {
	const fileName = path.basename(filePath);
	return fileName.startsWith(filePrefix) && validExtensions.some((ext) => filePath.endsWith(ext));
};

/** Lists the cached build artifacts in a directory, ignoring anything this package did not write. */
export const readAppFiles = async (directory: string): Promise<string[]> => {
	const files = await fs.readdir(directory);
	return files.filter(isValidFile);
};

/** Whether a cache directory entry is a (possibly abandoned) in-progress write. */
export const isTempEntry = (fileName: string): boolean =>
	fileName.startsWith(filePrefix) && fileName.includes(tempMarker);

/** Lists the in-progress (or abandoned) writes in a directory. */
export const readTempEntries = async (directory: string): Promise<string[]> => {
	const files = await fs.readdir(directory);
	return files.filter(isTempEntry);
};
