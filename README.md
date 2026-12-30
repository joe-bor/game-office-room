# Game/Office Room

A standalone Three.js layout editor for the current room and proposed dual-workstation layout. Canonical measurements, layouts, and provenance live in [data](data/), [schemas](schemas/), and [docs](docs/). Read [AGENTS.md](AGENTS.md) before changing them.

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

## Arrange the room

[Watch an edit](docs/phase-3.5/editor.gif) or see the [desktop and mobile walkthrough](docs/phase-3.5/README.md). Try **Top-down → Edit** and drag an exposed part of the gaming desk toward the middle of the room. Leave room around it before turning it. Its monitor and tower follow. Drag the monitor itself to reposition it on the desk.

| Task | Mouse, touch or keyboard |
| --- | --- |
| Select | Click or tap a model in either mode, or expand a placed inventory entry. The laptop and Acer share an entry with separate selection buttons. Click empty space, use × or press Escape to deselect. |
| Navigate | **View** reserves dragging for the camera. In **Edit**, drag empty space to orbit in perspective or pan overhead. Right-drag or use two fingers to pan. Scroll or pinch to zoom. A second finger cancels an object drag and returns control to the camera. |
| Move | In **Edit**, drag with the left button or one finger. Furniture moves along the floor. Each device stays on its original desk. The cabinet moves independently. Hide **Walls** or zoom in for a clearer pick. |
| Turn | Drag the round arrow around the selection in **Edit**. The ↺ and ↻ buttons turn to the next angle step, or by 15° in Free. Positive yaw is counterclockwise from above. |
| Set exact values | Enter X, Z and yaw in the inspector and choose **Apply**. Furniture uses room inches from A/C. Devices use inches from their desk center and yaw relative to the desk. Expand a desk to edit its provisional height. Clear the height and apply to restore its depicted elevation. |
| Undo or redo | Use the header arrows, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y. Text and number fields retain their native shortcuts. A continuous drag or turn counts once. Escape during a gesture cancels it. |
| Reset | **Reset item** restores just the selection if it still fits. Independent device edits survive a desk reset. **Restore layout defaults** resets the active layout. Both actions can be undone. **Reset camera** only changes the view. |

**Snapping** starts off. Grid rounds the center in the active coordinate system to 1, 3, 6 or 12 inches. Angle snaps the handle to 15°, 45° or 90° increments. **Align edges & centers** attracts nearby projected edges and centers on the same support, including walls or tabletop limits. Blue dashed guides show the match. Alignment takes priority over grid on a matched axis. Choose **Free** for both selectors and clear alignment to disable all snapping. Numeric entry bypasses snapping. The inspector shows up to three decimal places and retains the precision of untouched values.

**Placement feedback** distinguishes ✓ valid, △ check clearance, and × invalid. Warnings about door access and small base margins permit a drop. You can cross obstacles while dragging. Releasing outside the room, without full base support, or intersecting modeled solids restores the previous pose. A monitor panel or open lid can extend beyond a desk if it clears other geometry. Floor plans alone cannot establish clearance. The current wall B position and the documented cabinet overlap remain available.

## Workstation View

Choose **Main gaming desk** or **Secondary desk** from the **Room View** selector in the header. You can also select a desk or device in the room and choose **Open workstation**.

- Use **Perspective** to orbit, or **Top-down** for precise placement. In **Edit**, drag a device to move it. Drag the exposed desktop to move the camera. **Reset camera** fits the desk and its equipment. **Back to Room** restores the room camera.
- Pick a device on the canvas or from **Equipment**. Use the round handle, rotation buttons, or X, Z and yaw fields. In the overhead view, +X points right and +Z points down, even if you rotated the desk in the room. **Reset item** restores just that device.
- Use **Apply height** to adjust the desk. Clear the field and apply to return to its reference height. On phones, scroll below the viewer for height and device details. Move or turn the desk itself in Room View.
- Placement checks include hidden furniture, walls and ceiling. Both views edit the selected layout and share undo, redo and autosave. **Restore layout defaults** affects the whole layout. Changing views alone leaves your layout untouched.

See the [desktop and mobile walkthrough](docs/phase-4.1/README.md) for examples and implementation notes.

## Save and reuse layouts

**Current** and **Dual workstation (proposed)** are permanent references. Your first accepted change to either creates and selects a custom copy. The editor automatically saves each accepted edit and the last selection in this browser. Switching layouts keeps each layout’s undo and redo history until you reload.

Choose **Manage** beside the layout selector on desktop or mobile.

- **New layout** starts from either reference. **Duplicate** starts from the selected arrangement, including edits. Give the new layout a unique name. **Rename** changes a custom layout’s name.
- **Export JSON** backs up one custom layout. **Import JSON** checks an exported file and opens it as a new custom layout. A matching name gets a numbered suffix. Invalid files leave your current layout intact.
- **Delete** asks for confirmation and returns to the source reference. Deletion is permanent. To keep the name and start over, use **Restore layout defaults** in the inventory. This reset is undoable.

Browser storage is specific to this site and browser profile. Clearing site data or ending a private session can remove layouts. Check the save message below the viewer and export important layouts before changing browsers. See the [screenshots, file format and recovery notes](docs/phase-3.6/README.md) and [placement checks](docs/phase-3.5/README.md#interaction-and-validation).

## Viewer behavior and limits

- Perspective supports drag to orbit, right-drag or two-finger drag to pan, and wheel or pinch to zoom. Top-down locks rotation and uses drag to pan. In Room View, Reset camera fits the room to the current viewport. The room’s top-down orientation key follows the canonical axes, with wall A above and wall C on the left.
- One scene unit equals one inch. The tile floor, wall faces, flat ceiling, and glazing spans follow the canonical room data. Perspective automatically cuts away nearby solid wall faces. Use **Walls** to hide the wall and glazing assemblies or **Ceiling** to show the overhead surface. The viewer draws on demand with the drawing buffer capped at twice the CSS resolution. See the [architecture specification](docs/room-specification.md#architectural-model) for survey details and display assumptions.
- The inventory identifies unplaced items and provisional measurements or transforms. The FlexiSpot E7 defaults to a photo-derived 25¾ in tabletop height and has a separately modeled tabletop, legs, and feet. The IKEA MALM has two drawer fronts. The secondary desk uses an assumed 29½ in elevation. All four devices have [estimated placements](docs/room-specification.md#phase-34-placement). Expand their inventory entries for previews and desk-local edits. Clearing a custom height restores the default depiction in that layout. See the [furniture specification](docs/room-specification.md#furniture-models) for provenance and assumptions.

Keep private imagery and any sensitive source material outside this public repository. Persist changes through GitHub branches and pull requests.
