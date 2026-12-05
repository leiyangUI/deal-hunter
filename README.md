# Deal Hunter

Deal Hunter is a browser-based street-running game prototype. It is built with
plain HTML, CSS, and JavaScript and can be served without a build step or runtime
packages.

## Run locally

From the project root, start a local HTTP server:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000/>. The game entry point is `index.html`.

## Deploy with GitHub Pages

1. Push this project directory to a GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the
   branch containing the project (usually `main`) and the repository root (`/`),
   then save.
4. Open the URL GitHub Pages shows. It follows the form
   `https://<username>.github.io/<repository>/` for a project site.

All app styles, scripts, manifest, and artwork use relative paths so they work
from the repository root or its GitHub Pages project subpath.

## Project layout

- `index.html` — document structure, accessible controls, and app entry point.
- `manifest.json` — installable app metadata and launch URL.
- `styles/base.css` — shared tokens and foundational styles.
- `styles/components.css` — HUD, profile, dialog, and challenge components.
- `styles/onboarding.css` — welcome screen composition.
- `styles/responsive.css` — viewport and orientation adaptations.
- `scripts/assets.js` — local art catalog and SVG/PNG loading.
- `scripts/artwork.js` — canvas rendering for characters, coins, shops, and effects.
- `scripts/game.js` — game state, input, gameplay, tickets, and profile interactions.
- `scripts/qr-code.js` — QR code generation for ticket details.
- `assets/` — local PNG, SVG, and sprite-sheet artwork.

## License and assets

This prototype uses the artwork bundled in `assets/`. Confirm asset rights before
redistributing the project publicly.
