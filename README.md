# Classic Wooden Backgammon

A top-view pseudo-3D classic wooden Backgammon web app built for offline and fullscreen play on Android and desktop browsers against an adjustable computer opponent.

## Features

- **Classic Wooden Board (Pseudo-3D Top View):** Mahogany frame, brass center hinges, recessed maple playfield, inlaid triangular points, lathe-turned ivory and ebony stones, middle bar for knocked-out stones, right bear-off trays, and a left wooden compartment for the doubling cube.
- **Adjustable Computer Opponent:** Choose between **Easy**, **Medium**, and **Hard** (1-ply expectimax lookahead across reply dice rolls) in **Setup**.
- **Computer Speed:** Set the computer's turn to **Slow**, **Normal**, or **Fast** in **Setup**.
- **Official Backgammon Rules:** Opening roll-off, forced maximum-dice and higher-die rules, bar re-entry priority, automatic closed-out turn skipping without rolling, doubling cube offers and take/drop logic, and Gammon/Backgammon detection.
- **Auto-finish:** The game offers to roll and play the rest for both sides once the stones can no longer hit each other, and again when the winner is certain. After **Keep Playing**, the **Auto-finish** button stays available before each of your rolls. It plays at the computer's Normal speed. Drag the **Speed** slider to go up to 8× faster, before or during the ending.
- **Trial Moves & Confirmation:** Move stones freely with **Undo**, confirm immediately with **Confirm**, or let the optional **4-second auto-confirm** finish your turn.
- **Synthesized Wooden Audio:** Procedural Web Audio wooden stone clacks, hits, doubling cube slides, and randomized trickling dice rolls with a volume slider and mute toggle (no background music).
- **Android Fullscreen PWA & Portable HTML Export:** Install to your Android home screen as a fullscreen app, or tap **HTML** to download the same game as one `backgammon.html` file.
- **Landscape and Portrait:** Controls sit on the right in landscape and at the bottom in portrait. On short screens they shrink to a compact grid.

## Hosting on GitHub Pages

This repository includes an automatic deployment workflow at `.github/workflows/deploy-pages.yml`.

1. Push your latest changes to the `main` branch on GitHub.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Wait ~1 minute for the **Deploy to GitHub Pages** workflow under the **Actions** tab to finish.
5. Open your published URL (`https://<your-username>.github.io/<your-repo-name>/`).

## Installing Fullscreen on Android

1. Open your GitHub Pages URL in **Chrome** on Android.
2. Tap **Setup → Install App** (or Chrome's `⋮` menu → **Add to Home screen** → **Install**).
3. Launch **Backgammon** from your home screen — it opens fullscreen, follows your phone's rotation and works offline.

## Local Development

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

The build also writes `dist/backgammon.html`, the single-file version behind the **HTML** button. `portableHtmlPlugin.ts` makes it from the same code, so there is no second copy to maintain. The button does not work under `npm run dev`.

To build for a custom subpath (such as GitHub Pages):

```bash
VITE_BASE_PATH="/your-repo-name/" npm run build
```

## License

This project is licensed under the [MIT License](LICENSE).

