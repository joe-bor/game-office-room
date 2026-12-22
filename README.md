# Game/Office Room

A standalone Three.js viewer for the current room and proposed dual-workstation layout. Canonical measurements, layouts, and provenance live in [data](data/), [schemas](schemas/), and [docs](docs/). Read [AGENTS.md](AGENTS.md) before changing them.

## Open the viewer

[Open the Game/Office Room viewer](https://joe-bor.github.io/game-office-room/) in a desktop or mobile browser with WebGL 2 support. The site is public and free to access.

## Deployment

In [Settings → Pages](https://github.com/joe-bor/game-office-room/settings/pages), set **Build and deployment → Source** to **GitHub Actions**. This is a one-time repository setting.

The [Validate and deploy room viewer workflow](.github/workflows/validate.yml) checks the canonical data, tests the viewer, and runs desktop and mobile Chromium checks against the production build. Pushes to `main`, including merged pull requests, publish `dist/` after validation passes. Vite builds assets under `/game-office-room/`. Check the [Actions tab](https://github.com/joe-bor/game-office-room/actions/workflows/validate.yml) for deployment status.

## Development and tests

Use Node.js 22 and Python 3.10 or newer. From the repository root:

```sh
npm ci
python -m pip install -r requirements.txt
npm run dev -- --port 3000 --strictPort
```

Run these checks from the same checkout:

```sh
python -m unittest discover -s tests -v
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Playwright starts Vite on port 3000 if it is free. Outside CI it reuses an existing server on that port, so check that it is serving this checkout. On a Cloud computer with compatible Chromium already installed, set `CHROMIUM_PATH` to its executable path to reuse it. Set `ROOM_CAPTURE_DIR` to a writable directory to capture both layouts in both camera modes during the browser suite. Set `TEST_PRODUCTION_BUILD=1` after building to test Vite preview at the Pages path, or set `ROOM_TEST_URL` to the full live URL with a trailing slash to test the deployed site. The Chromium tests use SwiftShader for reproducible WebGL rendering on hosts without a hardware GPU.

## Viewer behavior and limits

- Perspective supports drag to orbit, right-drag or two-finger drag to pan, and wheel or pinch to zoom. Top-down locks rotation and uses drag to pan. Reset Camera fits the room to the current viewport. The top-down orientation key follows the canonical axes, with wall A above and wall C on the left.
- One scene unit equals one inch. The tile floor, wall faces, flat ceiling, and glazing spans follow the canonical room data. Perspective automatically cuts away nearby solid wall faces. Use **Walls** to hide the wall and glazing assemblies or **Ceiling** to show the overhead surface. The viewer draws on demand with the drawing buffer capped at twice the CSS resolution. See the [architecture specification](docs/room-specification.md#architectural-model) for survey details and display assumptions.
- The inventory identifies unplaced items and provisional measurements or transforms. The FlexiSpot E7 defaults to a photo-derived 25¾ in tabletop height and has a separately modeled tabletop, legs, and feet. The IKEA MALM has two drawer fronts. The secondary desk uses an assumed 29½ in elevation. All four devices have [estimated placements](docs/room-specification.md#phase-34-placement). Expand their inventory entries for previews and temporary desk-local edits. Clearing a temporary height restores the default depiction in that layout. See the [furniture specification](docs/room-specification.md#furniture-models) for provenance and assumptions.
- Expand a placed item to edit its X, Z, yaw, or provisional height. Edits are held in memory per layout and clear on reload. Restore Layout Defaults clears edits for the selected layout. Edits check room bounds, support and equipment collisions. Furniture fit, door travel and operating clearances still require verification.

Keep private imagery and any sensitive source material outside this public repository. Persist changes through GitHub branches and pull requests.
