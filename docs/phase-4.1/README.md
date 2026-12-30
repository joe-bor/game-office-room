# Dedicated Workstation View

Open either desk to place its equipment in isolation. The viewer keeps the whole room available for collision checks. **Back to Room** restores your previous camera and shows the same edits in context.

[Editor controls](../../README.md#arrange-the-room) · [Configuration format](../phase-3.6/README.md#json-contract-and-validation) · [Measurements and assumptions](../room-specification.md#workstation-equipment)

## Try it

1. In the header, open **Room View** and choose a desk. Alternatively, select a desk or one of its devices and choose **Open workstation**. The layout selector stays available in both views.
2. Choose **View** to orbit freely. Right-drag or use two fingers to pan. Scroll or pinch to zoom. **Top-down** locks rotation. **Reset camera** fits the current assembly.
3. Choose **Edit** and drag the device. Drag the exposed desktop to orbit or pan. Use the round handle to rotate. Escape cancels a gesture. A second touch cancels the preview and lets the camera take over.
4. For keyboard editing, tab to a device under **Equipment** and press Enter. Use the X, Z and yaw fields and **Apply**, or use the turn buttons. **Reset item** restores one device. The information panel lists available dimensions, stand assumptions and the laptop’s closed dimensions.
5. Enter a provisional height in inches and choose **Apply height**. Clear the field to use the reference height again. Use Room View to change the desk’s floor position or yaw.
6. Check the placement message below the model. Green means the modeled parts fit. Amber permits an edit with a clearance advisory. Red rejects the edit and restores the accepted pose. Return to the room to investigate an obstacle outside the current view.
7. Undo and redo operate on the active layout, including changes to hidden items. Use the header arrows or Ctrl/⌘+Z and Ctrl/⌘+Shift+Z outside text and number fields. **Restore layout defaults** resets the entire arrangement.

### Desktop

The gaming desk is at room X 54, Z 34, turned 45° and raised to 32 inches. The KTC has moved to desk X −4, Z −4 with 15° of local yaw. The tower has moved independently to X 19.

![Main gaming desk with the monitor selected, a 32-inch height and a saved custom layout](main-desk.png)

The current secondary desk faces the opposite direction in its own frame. Its two devices share an inventory entry in the room and have individual selection buttons here. The door advisory remains visible.

![Secondary desk with Dell laptop, Acer display, equipment dimensions and sliding door advisory](secondary-desk.png)

### Mobile

On narrow screens, scroll below the viewer for the height control and device list. These captures follow the same touch edit across an orientation change.

<img src="mobile-portrait.png" width="300" alt="Portrait perspective with monitor turned 15 degrees and touch controls">
<img src="mobile-landscape.png" width="570" alt="Landscape overhead view after sliding the monitor farther left">

## Architecture and shared state

- The [editor](../../src/editor.js) creates one [layout library](../../src/configurations.js). Both views use the same [layout](../../src/layout.js) and active [history](../../src/history.js). Switching views cancels any active gesture and changes visibility, controls and framing. It never commits or calls the library’s layout selector.
- The [workstation module](../../src/workstation.js) resolves a placed adjustable desk with a tabletop by instance ID. [Equipment attachment](../../src/equipment.js) already resolves canonical support through the layout’s parent IDs. The panel follows those registered parents, including separate laptop and monitor IDs for I08. The raycaster starts at the selected desk so invisible objects cannot intercept touches.
- The [camera controller](../../src/camera.js) retains the room cameras, mode and target. It disposes the previous orbit controls before binding the active camera to the shared canvas. The renderer, frame scheduler and pointer handlers live for the viewer’s lifetime. There is no workstation copy of the geometry. Height changes can replace a desk assembly, so the editor reapplies visibility after height validation and history operations.
- A layout switch rebuilds the room from that layout’s active snapshot, clears the device selection and looks up the same desk ID again. An unavailable desk falls back to Room View. **Manage** keeps the existing import, export, duplication and deletion behavior.

### Coordinate transforms

The desk remains at its actual position and yaw. For each visible part, the camera fit uses the inverse desk world matrix times the part’s world matrix. This includes overhanging panels and the inclined laptop lid. The footprint annotation is hidden. The camera centers on local X and Z zero and the midpoint of the visible height range. The default perspective uses the reference equipment directions to choose a viewing side. The overhead camera always shows desk +X to the right and +Z down.

[Pointer handling](../../src/interaction.js) intersects the camera ray at the grabbed height and converts the intersection back through the support’s inverse transform. A drag changes local X and Z in inches. Positive yaw rotates around local +Y. Equipment inherits its parent’s elevation and rotation. The room position is the desk transform applied to the local point (X, tabletop height, Z). Moving the camera never rewrites a pose.

### Validation and persistence

The [placement engine](../../src/placement.js) still receives all furniture and supported devices. It checks local support, equipment height, room bounds and oriented solid collisions, including hidden objects. The existing [clearance rules](../phase-3.5/README.md#interaction-and-validation) still apply. A supported monitor can fail if a second tabletop passes through its stand.

Accepted edits go through the editor’s existing apply and record steps. The first change to a reference transfers its working history to a custom copy. Previews, cancellations, rejections and unchanged submissions leave saved data and redo intact. Undo and redo save the resulting poses. The storage key, conflict and failure warnings, file format and schema version `1.0.0` are unchanged.

## Validation

The baseline was main at `a7381fa`, including Phase 3.6. The production browser suite runs at the GitHub Pages base path `/game-office-room/` with Chromium and SwiftShader.

| Check | Baseline | Phase 4.1 |
| --- | --- | --- |
| Python data and schema tests | 4 passed | 4 passed |
| JavaScript tests | 32 passed | 35 passed |
| Production Playwright tests | 18 passed | 24 passed |
| Vite production build | Passed | Passed |

The [unit tests](../../tests/editor.test.js) check isolated meshes, stable identities, a missing desk, raised and rotated support coordinates, and collisions against a hidden tabletop. The [browser scenarios](../../tests/browser/workstation.spec.js) cover both desks, camera restoration, touch edits, automatic copies, rejected and cancelled gestures, layout switching, a storage conflict and cross-view history. The desktop round trip above undoes and redoes changes across views and reloads the saved layout. The build retains Vite’s chunk-size advisory. Canonical JSON and schemas are unchanged.

To reproduce the screenshots after [installing dependencies](../../README.md#development-and-tests), run these commands from the repository root. The files appear in `../captures/phase-4.1/`.

```sh
npm run build
ROOM_CAPTURE_DIR=../captures TEST_PRODUCTION_BUILD=1 npm run test:browser -- workstation.spec.js
```

## Known limitations

- Reload restores the saved layout and accepted poses in Room View. Camera, selection, active view and undo stacks are session-only. Storage remains local to the browser profile. Export a backup before switching devices.
- Height settings are provisional. Actual travel, the secondary frame, some equipment dimensions and stand geometry remain unverified. Validation covers the modeled parts and cannot certify access, ergonomics or cable clearance.
- The browser checks use Chromium touch emulation. Physical phones and other browser engines have not been verified.

## Recommended next phase

Add a clearance inspection tool that identifies the other object in a rejected placement and highlights it in Room View. Show support margins in inches and distinguish measured dimensions from assumptions. This can reuse the current support graph and version 1 files. Confirm the outstanding desk and stand measurements before extending the model to new mounts.
