# expo-build-disk-cache [![npm][npm-image]][npm-url] ![npm][npm-dl-stats]

> ⚡ **Drastically speed up your `npx expo run:android` or `npx expo run:ios` builds!**

`expo-build-disk-cache` enables **local disk caching** for Expo builds.  
When a cached build is available, it launches almost instantly — skipping the usual compilation step.

---

## 🚀 Quick Start

### Requirements

- Expo SDK 53+
- Node.js 18+

### Installation

```bash
npm install --save-dev expo-build-disk-cache
```

### Add to Your App Config

#### Expo SDK 54+

```jsonc
{
  "buildCacheProvider": {
    "plugin": "expo-build-disk-cache"
  }
}
```

#### Expo SDK 53

```jsonc
{
  "experiments": {
    "buildCacheProvider": {
      "plugin": "expo-build-disk-cache"
    }
  }
}
```


> ⚠️ Only `expo run:android` / `expo run:ios` use Expo's build cache provider. Builds run via `expo prebuild` + Gradle/Xcode/Fastlane/EAS are not cached ([#24](https://github.com/WookieFPV/expo-build-disk-cache/issues/24)).

---

See the full [Configuration Guide](./Configuration.md) for advanced options, cache cleanup, CI setup, and remote caching.

---

## 🤝 Acknowledgments

> Huge thanks to the [Expo](https://expo.dev/) team for making this possible and for their incredible open-source work.

---

[npm-image]: https://img.shields.io/npm/v/expo-build-disk-cache
[npm-url]: https://www.npmjs.com/package/expo-build-disk-cache
[npm-dl-stats]: https://img.shields.io/npm/dm/expo-build-disk-cache
