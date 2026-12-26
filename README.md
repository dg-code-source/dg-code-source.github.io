# dg-code-source.github.io

Unified landing page linking all four public GitHub Pages archives:

- [Spiritual Translations](https://dg-code-source.github.io/spiritual-translations/)
- [Mystic Poetry Archive](https://dg-code-source.github.io/mystic-poetry/)
- [Religious Songs & Gurbani Archive](https://dg-code-source.github.io/religious-songs/)
- [The Sikh Religion, Vol. 1 — Guru Nanak (Max Arthur Macauliffe)](https://dg-code-source.github.io/GuruNanak/)

Live at: https://dg-code-source.github.io/

## Whole-site offline app (PWA)

The root site is installable as a single offline app covering the hub and all four libraries (~52 MB, including fonts).

- `manifest.json` and `assets/icons/` define the installable app.
- `sw.js` precaches the hub, all four libraries' runtime files, and the Google Fonts used by them. It serves online requests network-first and falls back to the cached offline copy.
- `assets/pwa.js` registers the service worker, shows offline-cache progress/status on the hub, and enables the **Install App** button once the offline snapshot is ready and the browser offers installation.

### How to install

1. Open https://dg-code-source.github.io/ online (Chrome/Edge on Android or desktop).
2. Wait for **“Offline ready — works without internet”** and tap **Install App** (or use the browser menu → Install app / Add to Home screen).
3. Open the installed app without internet: texts, search, glossaries, bookmarks, themes and fonts work offline. External YouTube videos, MP3 audio on GitHub Releases, and GitHub source links need internet.

### Updating offline content

When files in the hub or any library change, bump `CACHE_VERSION` in `sw.js` and add/remove paths in `PRECACHE_URLS` if the runtime file list changed. The new service worker downloads a fresh snapshot and discards the old cache on activation.
