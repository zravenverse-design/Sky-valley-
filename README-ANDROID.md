# SKY VALLEY — Android APK build

This project is a React + Vite game. The ZIP contains the game source and an automated Android APK build workflow.

## Build the APK from an Android phone

1. Create/sign in to a GitHub account and create a **public or private** empty repository.
2. Upload the contents of this ZIP to the repository (not the ZIP file itself). Keep the `.github/workflows/android-apk.yml` file and its folders.
3. Open the repository on GitHub → **Actions** → **Build Sky Valley Android APK** → **Run workflow**.
4. Wait for the workflow to finish successfully.
5. Open the completed workflow run → **Artifacts** → download `sky-valley-debug-apk`.
6. Extract the downloaded artifact ZIP; install `app-debug.apk` on Android. Allow installation from that browser/files app if Android asks.

## Notes
- The workflow builds a debug APK, suitable for testing and personal installation, not Play Store publishing.
- The game itself is bundled into the app, so its existing local game content can load offline. Any externally hosted fonts or future online services still require internet.
- Multiplayer is not included; offline single-player is the target for this build.
- The APK is not included in this source ZIP. GitHub Actions must run to produce it.
