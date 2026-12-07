---
"expo-build-disk-cache": patch
---

Fix `expo run` failing after a successful native build when the project has no readable `package.json`. Saving to the cache now falls back to a cache miss on any error instead of failing the command.
