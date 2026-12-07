---
"expo-build-disk-cache": patch
---

Your build cache is now safe from interrupted saves. Hit Ctrl+C mid-save, run out of disk space, or have your machine crash, and the next `expo run` still only ever installs a complete build. Each build is now saved in full first and only then added to the cache, all in one step.

Also in this release:

- Run `expo run` in two terminals at once without worrying: when both save the same build, both succeed.
- Leftovers from interrupted saves are cleaned up automatically after a day, even if you keep old builds forever (`cacheGcTimeDays: -1`).
- Your existing cache keeps working as it is. Nothing needs rebuilding.

One tip: older versions could leave a half-saved build behind. If a cached build ever crashes at launch, delete it from your cache directory (turn on `debug: true` to see its path) and the next run will save a fresh, complete copy.
