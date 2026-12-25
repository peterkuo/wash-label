# Can I Dry It? (`wash-label`)

Live app: **https://peterkuo.github.io/wash-label/**
More tools: https://peterkuo.github.io/webApps/

**Can I Dry It?** (繁體中文：**這件能烘嗎？**) is an instant laundry care label translator and 1080px PNG reminder card generator. Built with calm, minimal line-art SVG care symbols aligned with ISO 3758 and Taiwan CNS 8148 standards — **no camera scanning required**.

## Features
- **Zero camera scanning**: Tap 2–4 care symbols matching the garment tag across 5 categories (Tumble Dry, Wash & Temp, Natural Drying, Bleaching, Iron & Dry Clean).
- **Instant plain-language verdict**: Clear red / amber / green traffic-light judgment (e.g. *Do Not Tumble Dry*, *Low Heat Dry Only*, *Tumble Dry Safe*) plus conflict detection when incompatible symbols are picked.
- **1080px family reminder card PNG**: Optionally add a garment nickname, a short note, and a local-only photo thumbnail to export a clean 1080px PNG card ready to drop into LINE or family chats.
- **Text copy & Web Share**: Copy a plain-text summary or share the PNG directly on supported mobile browsers.
- **Offline & private**: Zero external CDNs, zero account, zero uploads. Works offline and ships as a single-file portable HTML (`offline.html`, shortcut `Ctrl+S` / `⌘S`).
- **Languages**: Traditional Chinese (`zh-TW`, primary) and English (`en`) in `v001 · Beta`.

## Add to Home Screen
- **iPhone / iPad (Safari)**: Share → Add to Home Screen → Add.
- **Android (Chrome)**: Menu (`⋮`) → Install or Add to Home screen.

## Privacy & Analytics
- All selected tags, nicknames, notes, and optional photo thumbnails stay strictly in your browser (`localStorage` / local Canvas). Nothing is uploaded.
- Only the live GitHub Pages site (`https://peterkuo.github.io/wash-label/`) sends a single anonymous page view ping to [GoatCounter](https://taione.goatcounter.com/) with fixed path `/wash-label/` (no query parameters, no inputs, no offline/local pings).

## Development & Verification
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## License & Author
I write under the pen name **TaiOne**, which sounds like Taiwan. Released under the [MIT License](./LICENSE).
