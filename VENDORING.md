# Vendored browser dependencies

The website keeps security-sensitive browser dependencies in this repository instead of loading moving `@latest` targets at runtime.

| File | Upstream source | SHA-256 |
|---|---|---|
| `js/vendor/anime-4.5.0.umd.min.js` | `https://unpkg.com/animejs@4.5.0/dist/bundles/anime.umd.min.js` (Anime.js v4.5.0, MIT, 118,043 bytes) | `8d5b3a58a1f64023a04a4cedeef135a2263b18da04b35177ac13438a0bad033b` |
| `js/vendor/anime-4.5.0.LICENSE.txt` | Anime.js v4.5.0 MIT license, copyright Julian Garnier | `3f3e835a9952cfc2a6ca836fb95b3257c981f24fa3ef51249055acb09931897b` |
| `js/marked.min.js` | `https://github.com/markedjs/marked` (v15.0.12) | `3e7e7d7feb3e5d58cb6c804f68ab5c24cc7e5eb6270fd6e5cbb9124739217d0c` |
| `js/vendor/purify-3.4.17.min.js` | `https://unpkg.com/dompurify@3.4.17/dist/purify.min.js` | `cd37898f9782adf54820c413191b5691803f0f137c799d6edcfd38523b4c2c31` |
| `admin/vendor/sveltia-cms-0.248.0.js` | `https://unpkg.com/@sveltia/cms@0.248.0/dist/sveltia-cms.js` (font URLs rewritten to the local files below) | `206e748406fa73bdb5a5b8968e07c37d1fc53d42338c2c43c53d5c26c073f8cd` |
| `admin/vendor/fonts/source-sans-3-vf-5.3.1-latin-wght-normal.woff2` | `https://cdn.jsdelivr.net/fontsource/fonts/source-sans-3:vf@5.3.1/latin-wght-normal.woff2` | `19143dca075972bc84e3fd9eab7416dd40cc565dccb2435a044bdfabe060c7d5` |
| `admin/vendor/fonts/noto-mono-5.3.0-latin-400-normal.woff2` | `https://cdn.jsdelivr.net/fontsource/fonts/noto-mono@5.3.0/latin-400-normal.woff2` | `2787a2983d94072a2c6262b1992a2642519800a889bd90ca1042d04a89852d58` |
| `admin/vendor/fonts/material-symbols-outlined-vf-5.3.9-latin-wght-normal.woff2` | `https://cdn.jsdelivr.net/fontsource/fonts/material-symbols-outlined:vf@5.3.9/latin-wght-normal.woff2` | `4c3d64af8aaefc068020112f7c84f00a9f567c6059aeb539d74417cfaccbccaf` |
| `assets/fonts/ibm-plex-sans-latin-500-normal.woff2` | npm `@fontsource/ibm-plex-sans@6.0.0` (SIL OFL 1.1; see `assets/fonts/ibm-plex-sans-OFL.txt`) | `4de9ce01754216e783ba4093a152a013dce4bf7dd7948cd5d1cc08f875754d71` |
| `assets/fonts/ibm-plex-sans-latin-600-normal.woff2` | npm `@fontsource/ibm-plex-sans@6.0.0` (SIL OFL 1.1; see `assets/fonts/ibm-plex-sans-OFL.txt`) | `125b404fc51b8a9ff17b050c8c5b2560c17f70fc72938bb1e91ba407ecba2212` |
| `assets/fonts/ibm-plex-sans-latin-700-normal.woff2` | npm `@fontsource/ibm-plex-sans@6.0.0` (SIL OFL 1.1; see `assets/fonts/ibm-plex-sans-OFL.txt`) | `3379787ef917400c8065dd13e08e41541908a848358482f6fe84ace5f4ae16f9` |
| `assets/fonts/ibm-plex-sans-OFL.txt` | npm `@fontsource/ibm-plex-sans@6.0.0` (SIL OFL 1.1) | `37784b44044a4ffd9256702b7c0982c37e5c8887ba90c6dca0479aea93dc898d` |
| `assets/fonts/jetbrains-mono-latin-400-normal.woff2` | `@fontsource/jetbrains-mono` (SIL OFL 1.1; see `assets/fonts/jetbrains-mono-OFL.txt`) | `3fe4453ed73fca8f94de7261a605f10019667ed2ecc4433cd9bf8cce852c9eae` |
| `assets/fonts/jetbrains-mono-latin-500-normal.woff2` | `@fontsource/jetbrains-mono` (SIL OFL 1.1; see `assets/fonts/jetbrains-mono-OFL.txt`) | `b0d1e4e0ca5bb532503dee2244f8706073d154d3050d07d5a3f15b10839318c2` |
| `assets/fonts/jetbrains-mono-latin-700-normal.woff2` | `@fontsource/jetbrains-mono` (SIL OFL 1.1; see `assets/fonts/jetbrains-mono-OFL.txt`) | `3e5735af534a7c8c43e2b7b1ea37316d62a1ae8118bb64ced3b1a830f64a8295` |
| `assets/fonts/jetbrains-mono-OFL.txt` | `@fontsource/jetbrains-mono` (SIL OFL 1.1) | `b2fe5e8987594e9ffd1d2ca52a2f5d73eb8335243893c5d6254b5ad69269591d` |
| `assets/fonts/misans.css` | MiSans 4.009 / npm `misans@5.0.0` unicode-range slices + full CJK fallback stylesheet (Xiaomi MiSans License; see `assets/fonts/misans-LICENSE.txt`) | `71e742657e3f0fed330802ded7fd2d1e249ce82cecd716477d421fa400a4bc45` |
| `assets/fonts/misans-LICENSE.txt` | Xiaomi MiSans Font Intellectual Property License Agreement | `d71cf13d12e31aee4df85a16989bfc983046e348ccfb3b019877cddbdbd4b0b6` |
| `assets/fonts/MiSans-Regular.woff2` | MiSans 4.009 static weight 400 (rare-CJK fallback; Xiaomi MiSans License) | `d704c1a932c0bd7e8a071d276cd81c0ed0c9fecfa26ac234f4bed0559fe1cb2d` |
| `assets/fonts/MiSans-Medium.woff2` | MiSans 4.009 static weight 500 (rare-CJK fallback; Xiaomi MiSans License) | `44e28ca6c2f0ca79829f192831ef87b5eec7c464f5cfb7a83467f57bb6e58114` |
| `assets/fonts/MiSans-Semibold.woff2` | MiSans 4.009 static weight 600 (rare-CJK fallback; Xiaomi MiSans License) | `78227c6ec59566785c65ac0b5312328bfa2f879918f3d7403725785615a9a8f6` |
| `assets/fonts/MiSans-Bold.woff2` | MiSans 4.009 static weight 700 (rare-CJK fallback; Xiaomi MiSans License) | `1c5a7515b61bc82baaa2e2c2fdae2032479fb9a99e09d4d021dc17314fc5939b` |
| `assets/fonts/MiSans-Regular.3a6e471c7bda67a3.0.woff2` | npm `misans@5.0.0` weight 400 first-paint slice `.0` (Xiaomi MiSans License) | `3a6e471c7bda67a3f0395d0e33421e2aa12304b4cb966fcab14ef03c6531615a` |
| `assets/fonts/MiSans-Medium.cc66f9eab319ae91.0.woff2` | npm `misans@5.0.0` weight 500 first-paint slice `.0` (Xiaomi MiSans License) | `cc66f9eab319ae91e19d6a01dbe9c36699dfea2c2cb95863ee02b9e75e4f2cd7` |
| `assets/fonts/MiSans-Semibold.8050c74f59c8b207.0.woff2` | npm `misans@5.0.0` weight 600 first-paint slice `.0` (Xiaomi MiSans License) | `8050c74f59c8b207035ebd8d33d0f75c8fb813f8365aec8c9ae7a8db32dc5ad3` |
| `assets/fonts/MiSans-Bold.1e0c5833949db956.0.woff2` | npm `misans@5.0.0` weight 700 first-paint slice `.0` (Xiaomi MiSans License) | `1e0c5833949db9561bbff02720643eece8ddafffde3dfdcfa98fa2a892b98779` |
| `assets/fonts/MiSans-{Regular,Medium,Semibold,Bold}.*.woff2` (224 slices) | npm `misans@5.0.0` progressive unicode-range slices `0..55` × 4 weights (Xiaomi MiSans License) | manifest SHA-256 `24f2c0312c92f11488a8dfc36c57039936f9c72824456cf0487963a1bf087ef7` |

The checksums for Marked, the two OFL notices, the MiSans stylesheet and the MiSans license describe the Git blobs (LF). Normalize CRLF to LF for those five text files when verifying a Windows checkout. With CRLF checkout conversion, `js/marked.min.js` has SHA-256 `742ee84b0d5a1f6376aeda1bb495c3bf35ddfc7e332f20d3698e9e676b99f714`.

The 224-slice MiSans manifest SHA-256 above is computed by sorting the 224 slice basenames lexically (`MiSans-{Regular,Medium,Semibold,Bold}.*.woff2`), formatting each row as `<basename> <lowercase-sha256>\n` (UTF-8, LF including trailing LF), and hashing the resulting manifest.

## Anime.js 4.5.0

The bundle matches `dist/bundles/anime.umd.min.js` from the approved npm archive and the pinned distribution URL above. The accompanying MIT notice is 1,075 bytes and names Julian Garnier (2025). Retain the notice on redistribution. Compare both files as raw bytes, without newline conversion or formatting.

Classic, the standalone reader and Desk load the local UMD before `js/motion.js` and their consuming controllers. Mobile Stage uses only the shared stylesheet in its parent document. The helper settles effects synchronously when Anime is absent, motion is reduced or the page is hidden.

The Chromium CSP probe covered animation, spring, timeline, stagger and SVG drawing under same-origin script and style policies. The intro also exercises `svg.createDrawable`, cancellation and attribute restoration under the page policy. Eight upstream style serialization references belong to optional debug and text helpers outside these tested calls. Keep the exact bundle intact and rerun the CSP checks when changing the APIs in use.

## Updates

When updating a dependency, review the upstream release, replace the pinned file, preserve the local font URL rewrites where applicable, update the HTML cache-busting reference, and record the new hash here.
