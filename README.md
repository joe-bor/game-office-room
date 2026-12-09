# Game/Office Room

A standalone Three.js viewer for the current room and proposed dual-workstation layout. Canonical measurements, layouts, and provenance live in [data](data/), [schemas](schemas/), and [docs](docs/). Read [AGENTS.md](AGENTS.md) before changing them.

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

Playwright starts Vite on port 3000 if it is free. Outside CI it reuses an existing server on that port, so check that it is serving this checkout. On a Cloud computer with compatible Chromium already installed, set `CHROMIUM_PATH` to its executable path to reuse it. Set `ROOM_CAPTURE_DIR` to a writable directory to capture both layouts in both camera modes during the browser suite. The Chromium tests use SwiftShader for reproducible WebGL rendering on hosts without a hardware GPU.

## Private phone preview

Use an owner-only HTTP preview on port 3000 in the Codex Cloud environment. If the port needs configuring, add it under **Edit Environment → HTTP Previews** and apply the change to the chat. Start Vite on that port with the exact hostname assigned by Cloud:

```sh
__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS='<hostname from the HTTP preview URL>' \
  npm run dev -- --port 3000 --strictPort
```

Use only the hostname in the environment variable, omitting the scheme and path. Open the hosted HTTPS preview URL on your phone while signed into the owning ChatGPT account. The server and Cloud environment must be running. Cloud localhost is internal to the Cloud computer.

## Viewer behavior and limits

- Perspective supports drag to orbit, right-drag or two-finger drag to pan, and wheel or pinch to zoom. Top-down locks rotation and uses drag to pan. Reset Camera fits the room to the current viewport. The top-down orientation key follows the canonical axes, with wall A above and wall C on the left.
- One scene unit equals one inch. Walls are schematic planes, with wall B shown closed and divided into four nominal glass panels. The model omits the ceiling, frame thickness, and unsurveyed fixture locations. Perspective framing uses the room bounds. Rendering runs when the scene changes, with the drawing buffer capped at twice the CSS resolution.
- The inventory identifies unplaced items and provisional measurements or transforms. Unplaced items have no mesh. Unknown desk heights appear as flat footprints. Enter an optional provisional height to see a tabletop plane or its measured slab thickness when available.
- Expand a placed item to edit its X, Z, yaw, or provisional height. Edits are held in memory per layout and clear on reload. Restore Layout Defaults clears edits for the selected layout. Bounds checks cover room extents. Collision, door travel, operating clearance, and true furniture fit still require measurements and validation.

Keep repository data and imagery private. Persist changes through GitHub branches and pull requests.
