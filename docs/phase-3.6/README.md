# Saved room layouts

[Using the layout manager](../../README.md#save-and-reuse-layouts) · [Configuration schema](../../schemas/configuration.schema.json) · [Editor and placement rules](../phase-3.5/README.md#interaction-and-validation)

The desktop capture shows a custom copy of the proposed plan after moving the secondary desk. The mobile captures show the same controls in portrait and the confirmation step in landscape. All images come from the production viewer in Chromium.

![Saved custom layout with the secondary desk selected](saved-layout.png)

<img src="mobile-manager.png" width="290" alt="Portrait layout manager with rename, duplicate and JSON actions">
<img src="landscape-confirm.png" width="550" alt="Landscape confirmation to delete the Weekend layout">

## State and persistence

The [configuration library](../../src/configurations.js) owns the active layout and the custom collection. It has no dependency on the DOM or Three.js. The [layout manager](../../src/layout-manager.js) handles browser controls and file transfers. The [editor](../../src/editor.js) supplies placement validation and binds the active history to the [room model](../../src/layout.js).

- Each reference starts with frozen poses derived from the corresponding canonical layout and equipment placements. An accepted change transfers its working history to a new custom layout, preserving the first undo. Selecting the reference again always starts from its defaults.
- A duplicate starts with the selected poses and an independent history. New layouts, duplicates and imports retain a reference ID for item and whole-layout resets. The name survives a reset. A deleted layout cannot be recovered through undo.
- The editor writes the complete collection and selection together to the origin’s localStorage key `game-office-room.layouts`. The envelope has `schemaVersion`, `selectedId` and a `layouts` object mapping local IDs to individual configurations. Only custom layouts are serialized. A change to the committed snapshot triggers a save, including undo, redo and reset. Previews, cancellations, rejected placements and unchanged submissions never trigger a save.
- Reloading restores the selection and committed poses. History, camera, snapping options, open panels and transient selection remain session state. No backend, account, service worker or new dependency is required. The existing Pages path and deployment workflow are unchanged.

## JSON contract and validation

A version `1.0.0` file contains `schemaVersion`, `units` (`in`), `name`, `baseId` (`current` or `dual-workstation`) and one complete `poses` object. Imports are limited to 64 KiB. Names are trimmed, limited to 60 characters and compared case-insensitively. A fresh local ID prevents an import from replacing a saved layout.

| Pose keys | Frame | Fields |
| --- | --- | --- |
| I01, I03 | Floor center in room coordinates | X, Z, yaw and optional provisional tabletop height |
| I02 | Floor center in room coordinates | X, Z and yaw |
| tower, mainMonitor | Local to I01 | X, Z and yaw |
| laptop, secondaryMonitor | Local to I03 | X, Z and yaw |

The JSON keys are lowercase `x`, `z`, `yaw` and optional `height`. Yaw is in degrees about +Y. Furniture Y comes from the reference. Each device inherits its parent’s transform and tabletop elevation. F08 groups two devices with separate stable IDs. The canonical instance relationships determine support. An omitted height uses the reference depiction. Custom heights describe a plan and establish no measured travel limits.

The same decoder checks files and browser records. It requires the exact version, fields and placed IDs, finite numbers and height overrides only for adjustable desks. It rejects extra measurements, parent assignments, geometry, unknown devices and unplaced inventory. The room adapter then builds a temporary assembly outside the visible scene, resolves every ID and checks the complete arrangement against existing support, collision and room limits. It disposes the temporary geometry before switching. This allows simultaneous valid changes that could collide if replayed individually. Existing clearance advisories remain advisory. No imported data updates the survey, definitions or reference files.

## Limits and recovery

- Storage belongs to one origin and browser profile. It can be blocked, cleared or exhausted. Export important layouts for backup or transfer. Files contain the layout name and poses. They exclude private imagery, history and browser IDs.
- A failed write leaves the edit available in memory and displays a warning. Later changes retry the write. Unreadable storage or an unsupported format pauses autosave to avoid overwriting data. Compatible records in a partially invalid collection remain available for export. A missing selection falls back to Current.
- Use one editing tab at a time. The editor checks for a changed stored value before writing and warns if it detects another writer. Simultaneous edits have no locking or merge support. Export unsaved changes before reloading. If storage is disabled, allow site storage before importing backups.
- Writes serialize all custom layouts synchronously. Startup validates each saved layout against the current geometry. This favors small personal collections. Measure startup and save latency before expanding to large libraries. Browser checks use Chromium touch emulation. Physical mobile devices and other engines remain unverified.

## Phase 4.1 recommendation

Start with a **Workstation View** for either desk using the existing devices. Pass the same library instance and active history to both views. Resolve the selected desk by instance ID and its devices through the canonical support relationships. Render the desk in a local frame with a separate camera. Send changes through the same validation and commit path, including room-wide collisions, undo, reset and autosave. Test a round trip between views with a rotated, raised desk and independently repositioned equipment.

Keep version 1 while the support graph is fixed. For interchangeable mounts, arms, risers, trays or additional accessories, introduce a versioned migration before accepting new fields. Give each placed accessory an instance ID and a separate definition ID, with an explicit support or mount point and a parent-local transform. Migrate existing device parents from the matching reference. Validate missing parents, cycles, attachment compatibility and clearance before committing. Keep geometry and dimensions in definitions, preserve an export of the previous version and test both migration and rejection of unknown versions. This phase adds no workstation view or new accessory geometry.

## Validation

Cloud validation ran against the production build at `/game-office-room/` with Chromium and SwiftShader. The [repository test instructions](../../README.md#development-and-tests) describe the environment flags. Set `ROOM_CAPTURE_DIR` to reproduce the screenshots.

| Check | Main at `e2d28fb` | Phase 3.6 |
| --- | --- | --- |
| Python survey and schema tests | 3 passed | 4 passed |
| JavaScript tests | 25 passed | 32 passed |
| Production Playwright tests | 13 passed | 18 passed |
| Vite production build | Passed | Passed with the existing chunk-size warning |

The new checks exercise automatic copies of both references, independent histories, drag rejection and cancellation, precise equipment poses, desk height and yaw, undo and redo, defaults, file transfers, invalid IDs and dimensions, corrupt or blocked storage and competing tabs. Playwright verified restoration after reload and after closing and relaunching Chromium with the same profile. Coverage includes a 1440 × 900 desktop, 390 × 844 and 320 × 650 portrait viewports, and 844 × 390 landscape. All six canonical JSON files matched the baseline byte for byte.
