# Room specification

All dimensions are in inches and come from the user foundation brief dated 2026-12-08. Canonical values and provenance are recorded in `data/`. Interior rectangle 216 X × 95 Y × 67 Z; beige tile, flat ceiling.

| Wall | Plane | Size | Construction |
|---|---|---|---|
| A exterior | z=0 | 216 × 95 | Continuous glass from y=34 to 95 (61 high); solid lower wall 34; curtains and insulation film |
| B house | z=67 | 216 × 95 | Full-height glass, four nominal 54-wide panels; outer fixed, inner slide outward; nominal center opening 108, actual unknown |
| C gaming | x=0 | 67 × 95 | Solid; wall light and only known outlet under main desk, exact coordinates unknown |
| D plant | x=216 | 67 × 95 | Solid; plant, whiteboard, miscellaneous objects; future secondary workstation |

## Architectural model

The viewer builds the architecture with Three.js planes for interior faces and glass, boxes for frames, tracks and sills, and line segments for tile joints. Each assembly has reusable panel components. Coordinates stay in inches, with the floor at Y=0 and all provisional profile depths extending outward from the interior wall planes. The model uses a closed sliding assembly.

| Element | Survey basis | Provisional depiction or unresolved detail |
|---|---|---|
| Envelope | 216 × 67 in inside, 95 in tall. C and D are solid. | Wall, floor and ceiling thicknesses are unknown. Each uses its interior face. Wall and ceiling colors are provisional display choices. |
| Floor and ceiling | Generic beige tile and flat ceiling. | The floor has an illustrative 12 × 4 joint grid without a surveyed tile size or pattern. |
| A exterior glazing | Continuous full-width opening from Y=34 to Y=95. | Four equal panes with 1.5 in frame profiles, 2 in assembly depth, and a 1 × 3 in sill profile. Actual pane divisions, sash types and finishes are unknown. |
| B sliding assembly | Four panels, nominally 54 in wide, with fixed outer panels and inner panels that slide outward. The assembly spans the entire 216 × 95 in face. | Equal-width panels fit to the confirmed span. The 1.75 in frame profile, 1.25 in panel depth, 1.5 in track spacing, and 0.75 in track height are illustrative. The nominal center opening is 108 in. Actual operating clearance remains unknown. |

Display geometry is configurable in [architecture-presentation.js](../src/architecture-presentation.js). Neutral wall finishes, dark frames and lightly tinted transparent glass distinguish materials. Metal frames are reported on the exterior. Their profile and finish, including the glass tint, remain unverified. The camera cuts away solid faces on the camera side in perspective. Walls and ceiling are independently selectable, with the ceiling hidden initially for interior inspection.

Baseboards, trim, fixtures, curtains, and insulation film are omitted. To refine the model, collect straight-on photos of A and B, end-wall and floor photos, and close-ups of the sill, tracks, frames, and any trim. Measure wall thickness where exposed, exterior pane widths, frame and sill sections, track spacing, door travel and clear opening. A measured tile and reference for the floor pattern would resolve the joint spacing.

### Phase 3.1 validation

Baseline checks passed on Phase 2.2 commit `ae3e830`. The Phase 3.1 Cloud run passed all three Python data checks, seven JavaScript tests, and four Chromium browser tests. Browser checks used the production build at the GitHub Pages path and covered both layouts, desktop camera and visibility controls, and mobile portrait and landscape touch behavior. Captures were taken of both layouts in perspective and top-down views, plus mobile portrait and landscape. The production build passed with the existing Vite chunk-size warning. The Pages deployment workflow is unchanged.

## Furniture
| ID | Item | Width × depth × height | Notes |
|---|---|---|---|
| F01 | FlexiSpot E7 | 54 × 28 × unknown | Bamboo, white frame, adjustable, 0.7 tabletop; lowest displayed setting 23.8; at C toward B |
| F02 | IKEA MALM 2-drawer | ~18.9 × ~15.75 × ~21.6 | Wood finish; toward A, partly under desk; confirmed fit at lowest setting |
| F03 | Secondary standing desk | 42 × 27 × unknown | Bamboo-colored, white frame; currently B, planned D |
| F04 | Office chair | ~26 × ~26 × unknown | Temporary |
| F05 | Esthetician chair | ~22 × ~22 × unknown | Temporary |

Other inventory F06–F14: white PowerSpec G541 on main desk, monitor/peripherals, laptop/secondary monitor, Govee hygrometer, plant/stand, whiteboard easel, tower fan, exercise equipment, curtains. Dimensions unknown; no fabricated sizes.

## Layout and unresolved assumptions
The current layout uses illustrative desk/cabinet positions based on descriptions only; photos were not accessible. Proposed secondary desk is centered at D, leaving longitudinal middle open in the simplified desk-only view. Positions of chairs and accessories, plant/whiteboard relocation, true desk heights and travel ranges, leg locations, overlap depth, fixture/outlet coordinates, actual glass opening and operating clearances remain unknown. Proposed power routing and walkability not verified. Cabinet fit is user-confirmed, not established by assumed geometry. At the displayed minimum, nominal underside would be 23.1 if display equals tabletop height; nominal cabinet clearance would be 1.5, not a measured clearance. Environment: cold enclosed terrace, occasional exterior window/frame condensation; Govee monitoring; environmental planning deferred.
