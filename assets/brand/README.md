# Nest of Names icon

Three eggs (sage, cream, terracotta) in an ivory woven nest on olive `#414A37`.
Colors come from `src/theme/colors.ts`.

These SVGs are the sources for the PNGs the app ships:

| Source | Used for |
| --- | --- |
| `icon.svg` | `assets/icon.png` (1024, no transparency), `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` (180) |
| `foreground.svg` | `assets/android-icon-foreground.png` (512, transparent; art kept inside the adaptive-icon safe zone) |
| `monochrome.svg` | `assets/android-icon-monochrome.png` (432, white silhouette for Android themed icons; black areas become transparent) |
| `maskable.svg` | `public/icon-maskable-512.png` (art inside the 80% maskable safe zone) |
| `favicon.svg` | `assets/favicon.png` (48, art enlarged so it reads in a browser tab) |
| `splash.svg` | `assets/splash-icon.png` (1024, rounded tile, works on light and dark splash backgrounds) |

`assets/android-icon-background.png` is solid olive. `public/og-image.png` shows the splash tile above the name.
