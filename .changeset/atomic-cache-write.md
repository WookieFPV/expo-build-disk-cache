---
"expo-build-disk-cache": patch
---

Fix a broken build being used from the cache after an interrupted save. If saving a build to the cache was cut short (for example with Ctrl+C or a full disk), the partial copy was left in the cache, and the next `expo run` installed it as a cached build. Builds are now copied into a `.staging` folder inside the cache directory and only moved into the cache once complete. Two `expo run` processes saving the same build at the same time no longer fail. Leftover staged copies older than a day are removed during cache cleanup.

A partial build saved by an earlier version cannot be detected. If a cached build crashes at launch, delete it from the cache directory (see `debug: true` logs for its path).
