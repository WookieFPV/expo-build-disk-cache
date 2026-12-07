---
"expo-build-disk-cache": patch
_:
  pr: 139
---

Fix cache cleanup (`cacheGcTimeDays`) stopping at the first unreadable entry in the cache directory (for example a broken symlink), which left all later stale builds on disk. Cleanup also no longer measures the size of every cached iOS `.app` bundle unless debug logging is on, which makes it faster on large caches.
