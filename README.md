# CA Final Study

One codebase, three things:

1. **Website** – published automatically to GitHub Pages (`.github/workflows/website.yml`).
2. **Android app** – a shell that opens the website, built into an APK by GitHub (`.github/workflows/android.yml`).
3. **Sync** – email + password login (Firebase) inside *Data Manager → Cloud Sync*. Sign in with the same email on the app and the website and data stays identical.

Change any file in `src/`, upload it to GitHub, and both the website and the app update. No new APK needed.

## Updating the Android app from inside the app

When a new APK is built (Actions → *Build Android app*), open the app: an **Update** button appears at the top. One tap downloads the APK and opens Android's installer. Set it up once in *Data Manager → App updates* by pasting a read-only GitHub token (needed because the repo is private). Everyday changes in `src/` still reach the app through the website and don't need a new APK.
