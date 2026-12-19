# Room specification

All dimensions are in inches. The room survey comes from the user foundation brief dated 2026-12-08. Canonical values and provenance are recorded in `data/`. The interior measures 216 X × 95 Y × 67 Z, with beige tile and a flat ceiling.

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
| F01 | FlexiSpot E7 | 54 × 28 × 25.75 (provisional render) | Bamboo, white frame, adjustable, 0.7 tabletop. Lowest display reading 23.8. Actual minimum elevation unknown. |
| F02 | IKEA MALM 2-drawer | ~18.9 × ~15.75 × ~21.6 | Wood finish; toward A, partly under desk; confirmed fit at lowest setting |
| F03 | Secondary standing desk | 42 × 27 × unknown | Bamboo-colored, white frame; currently B, planned D |
| F04 | Office chair | ~26 × ~26 × unknown | Temporary |
| F05 | Esthetician chair | ~22 × ~22 × unknown | Temporary |

F06–F08 have individual [workstation models](#workstation-equipment). F09–F14 remain unsized (Govee hygrometer, plant and stand, whiteboard easel, tower fan, exercise equipment and curtains).

### Furniture models

- **FlexiSpot E7.** The bamboo tabletop, white posts, and floor feet are separate meshes. The tabletop renders at the approximate photographed elevation of 25¾ in. The retained 0.7 in thickness yields a 25.05 in rendered underside. The 3¾ in foot width is provisional and the tape may include a gap. Both feet use that width. Foot length and height, leg profile and inset, and the frame depth offset are configurable provisional geometry. A temporary tabletop height adjusts the posts. At very low temporary heights the feet also shorten to fit the space beneath the tabletop. The crossbar and controls are omitted.
- **IKEA MALM.** The wood-finish cabinet retains the approximate 18.9 × 15.75 × 21.6 in envelope, with two drawer fronts facing local +Z. Front thickness, edge reveals, and the gap between drawers are configurable provisional geometry. No drawer interiors or hardware are modeled.
- **Secondary desk.** The 42 × 27 in footprint uses the bamboo tone of the tabletop. An optional temporary height adds a tabletop plane. The tabletop elevation and thickness, legs, and feet await measurements.

Provisional geometry lives in [furniture-presentation.js](../src/furniture-presentation.js). The modeled tabletop underside sits about 3.45 in above the modeled cabinet top where the two envelopes overlap. The user observed about 3 in at the photographed edge. Minimum clearance beneath the E7 frame or crossbar is unknown. See the [measurement log](measurement-log.md#phase-32-photo-derived-readings-2026-12-11) for tape uncertainty and provenance.

To refine the E7, measure the floor-to-top and floor-to-underside elevations with tape zero on the floor and the display reading recorded, including at its lowest stop. Measure clear space beneath the frame and crossbar, the foot width without an adjacent gap, foot length and height, post sections, and the distances from each foot and post to the tabletop edges. Record the cabinet's exact envelope, its offset from the desk, and its drawer-front profile. Record the secondary tabletop height and thickness and the frame and foot dimensions and offsets.

### Phase 3.2 validation

The baseline suite passed on Phase 3.1 main at `c4b6a5a` before editing. Phase 3.2 passed three Python data checks, ten JavaScript tests, and four Chromium browser checks against the production build at `/game-office-room/`. Geometry checks cover components, elevation, and placement in both layouts. Browser checks cover desktop camera and visibility controls, mobile portrait and landscape touch behavior, and temporary edits and resets. Captures cover both layouts in perspective and top-down views, plus mobile portrait and landscape. Vite reports the existing chunk-size warning.

## Layout and unresolved assumptions
The current layout uses illustrative desk and cabinet positions. The proposed secondary desk is centered along D, leaving the longitudinal middle open in the desk-only view. Positions of chairs and accessories, plant and whiteboard relocation, desk travel ranges, actual overlap depth, fixture and outlet coordinates, and the glass opening and operating clearances remain unknown. Proposed power routing and walkability await verification. The user confirmed the cabinet fits at the lowest displayed setting. The 23.8 in display reading does not establish minimum tabletop elevation or clearance. The enclosed terrace is cold with occasional exterior window and frame condensation. The Govee monitors conditions.

## Workstation equipment

Expand the three equipment entries in Layout inventory for independently scaled previews. The sources below give width × height × depth. The viewer labels its inventory in width × depth × height order. [Equipment data](../data/equipment.json) stores inches, converting millimeters by dividing by 25.4 and rounding to six decimals.

| Inventory | Configuration and evidence | Limits |
|---|---|---|
| F06 | White [PowerSpec G541](https://powerspec.com/product/714627), vertical X5 Mesh RGB case. [Micro Center SKU 076893](https://www.microcenter.com/product/714627/g541-gaming-pc) lists 8.50 × 19.53 × 18.98 in under Physical Specifications. | Manufacturer envelope excludes packaging. Window, grille and fan details are illustrative. |
| F07 | [KTC M27P6](https://us.ktcplay.com/products/27-inch-4k-hdr1400-miniled-gaming-monitor), landscape, stock base assumed. With base 617 × 548 × 211 mm. Without base 617 × 364 × 72 mm. | Installed adjustment and separate base footprint unknown. The illustrative stem and base show the assembled envelope only. |
| F08 | Dell G7 family confirmed. [G7 15 7588 setup and specifications](https://www.dell.com/support/manuals/en-us/g-series-15-7588-laptop/g7-7588-setupandspecs/dimensions-and-weight?guid=guid-51dfadd3-f84e-4e20-9506-a918bccbcb30&lang=en-us) gives 389 × 24.95 × 274.70 mm closed. | Variant is a provisional proxy. Lid split, rear hinge, keyboard and 110° opening from closed are illustrative. The open lid projects beyond the chassis. |
| F08 | Acer, user-supplied provisional 21 in diagonal. Assumed 16:9 active area. | Screen plane only. Model, bezel, assembled size, support height and stand footprint unknown. |

The inventory records retain their existing IDs. Individual dimensions live separately from the generic furniture fields because an entry can group multiple devices. [Equipment placements](../data/equipment-placements.json) are keyed by layout and device. A supported placement uses a value of `{x, z, yaw}` in inches from tabletop center and degrees about local +Y. Local +Z faces forward. The layout's parentId selects the desk. Its rendered elevation supplies local Y. Temporary desk edits rebuild these transforms without changing saved data.

Both layouts lack offsets and yaw for every device. I01 has a provisional photo height. I03 needs a tabletop elevation even after positions are supplied. The Acer also needs a supported screen elevation or assembled model before room placement. Obtain these details when evaluating placement. Check actual base footprints and laptop variant only if clearance depends on them.
