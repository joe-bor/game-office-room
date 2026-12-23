# Interactive room editor

The [controls reference](../../README.md#arrange-the-room) covers mouse, keyboard and touch. This recording uses actual Chromium interactions. The desk moves and turns, the monitor slides independently, and three undo operations return the layout to its initial state.

![Animated overhead edit in Chromium](editor.gif)

## Visual walkthrough

| Current | Proposed |
| --- | --- |
| ![Default current room](current-perspective.png) | ![Default dual workstation](proposed-perspective.png) |
| ![Current plan](current-top.png) | ![Proposed plan](proposed-top.png) |

| Action | Result |
| --- | --- |
| ![Select the main gaming desk](perspective-desk.png) | ![Desk with both attached devices after the drag](workstation.png) |
| ![Select the KTC panel](perspective-monitor.png) | ![Reposition its stand on the rotated tabletop](device-moved.png) |
| ![Align the desk to the room centerline](guides.png) | ![Drop the desk with other furniture unchanged](moved.png) |
| ![Turn the desk with a 45 degree step](rotated.png) | ![Invalid monitor support while dragging](invalid.png) |

The touch checks use Chromium device emulation. The portrait example shows a desk rotated with a button. In landscape the secondary desk remains at wall B with an advisory.

<img src="mobile-edit.png" alt="Portrait touch editing" width="300">
<img src="landscape-edit.png" alt="Landscape sliding-door warning" width="600">

## Interaction and validation

- **Ownership.** [Layout construction](../../src/layout.js) registers one selectable root per placed instance or attached device. Equipment uses its individual specification ID, including both devices under F08. The nearest editable ancestor of a raycast mesh owns the hit. A nested display or hinged lid resolves to its device before its parent desk. Architecture, guides and previews are outside the pick group.
- **Coordinates.** [Pointer handling](../../src/interaction.js) converts CSS pixels to normalized device coordinates and casts through the active camera. To keep the grabbed surface under the pointer in perspective, both rays intersect a horizontal plane through the initial hit. The points drop to support elevation and pass through the inverse parent world transform. Add their local XZ difference to the starting center. The floor group is identity. A rotated desktop supplies its own basis. Only local X, Z and Y-axis yaw change. The inherited support Y changes when the desk height changes.
- **Rotation and snapping.** The [overlay](../../src/overlay.js) projects the tabletop or cabinet perimeter, or the hull of the device's solid corners. A screen-space handle uses the signed angular change about the projected footprint center. Positive Three.js yaw turns local +Z toward +X. [Snapping](../../src/snapping.js) works in inches and degrees before conversion to radians. Alignment matches axis-aligned extents of rotated support footprints, within one inch, on each axis independently. This is a UI tolerance. Oblique edges do not magnetically rotate to match.
- **Camera ownership.** OrbitControls captures the pointer. During an object gesture its motion and damping pause. A second touch cancels the preview and uses the already registered pointer for pan and pinch. Release, cancellation, focus loss and lost capture restore navigation. Only the viewport claims touch gestures.
- **Validation.** [Placement checks](../../src/placement.js) use the interior envelope for architecture because the modeled frames, tracks and sill extend outward. A rotated support must fit its desk in local space. This uses stand dimensions for monitors and the chassis for the laptop. World bounds include the panel and open lid. Oriented boxes of distinct assemblies test tabletop, feet, posts, cabinet parts, devices, stems, stands and the pitched lid. Boxes are inset by 0.00001 in for floating-point contact. The secondary tabletop remains a plane of unknown thickness. Decals and floor outlines are excluded. The recorded cabinet overlap needs no collision exemption because its modeled parts clear the E7. Crossing the frame still fails.
- **Advisories.** A supported base with less than the Phase 3.4 one-inch planning margin, or furniture within one inch of B across the nominal opening, prompts a check. Door travel, unknown frames, cabling, unmodeled fixtures, chair motion and circulation are unresolved. A valid drop only establishes modeled fit.
- **Transactions.** [Editor controls](../../src/editor.js) share the layout's validation path. A drag previews the existing mesh and commits at most one snapshot. Cancellation or rejection reapplies the last committed poses. [History](../../src/history.js) shares unchanged pose records across snapshots. A new accepted edit clears redo only for that layout. A height change rebuilds the affected assembly, retaining child poses. Switching layouts disposes the outgoing meshes and reconstructs the destination from its own snapshot. Idle frames remain demand-driven.

New models should expose a support-centered root and separate solid box parts from decorative surfaces. Register the instance or attach the device through the existing layout and equipment records. A different support type or non-box solid needs a corresponding support or collision representation.

## Reproduce the captures

After building, run the production suite with a capture directory outside the repository.

```sh
ROOM_CAPTURE_DIR=../room-captures TEST_PRODUCTION_BUILD=1 npm run test:browser
```

The suite saves PNGs of the default views, previews, editor and mobile interactions. The GIF above is a separate sequence of browser frames. All visuals are generated from the model. No source photographs are included.
