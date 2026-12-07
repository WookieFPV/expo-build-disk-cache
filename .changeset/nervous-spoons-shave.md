---
"expo-build-disk-cache": patch
---

Fix two bugs in saving builds to the cache and cleaning it up:
- `expo run` failed after a successful native build when the project had no readable `package.json`. Saving to the cache now falls back to a cache miss on any error instead of failing the command.
- Cache cleanup (`cacheGcTimeDays`) stopped at the first unreadable entry in the cache directory (for example a broken symlink), leaving all later stale builds on disk. Cleanup also no longer measures the size of every cached iOS `.app` bundle unless debug logging is on, which makes it faster on large caches.
