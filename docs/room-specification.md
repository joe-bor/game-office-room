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
| F03 | Secondary standing desk | 42 × 27 × 29.5 (assumed) | Bamboo-colored, white frame; currently B, planned D |
| F04 | Office chair | ~26 × ~26 × unknown | Temporary |
| F05 | Esthetician chair | ~22 × ~22 × unknown | Temporary |

F06–F08 have individual [workstation models](#workstation-equipment). F09–F14 remain unsized (Govee hygrometer, plant and stand, whiteboard easel, tower fan, exercise equipment and curtains).

### Furniture models

- **FlexiSpot E7.** The bamboo tabletop, white posts, and floor feet are separate meshes. The tabletop renders at the approximate photographed elevation of 25¾ in. The retained 0.7 in thickness yields a 25.05 in rendered underside. The 3¾ in foot width is provisional and the tape may include a gap. Both feet use that width. Foot length and height, leg profile and inset, and the frame depth offset are configurable provisional geometry. A custom tabletop height adjusts the posts. At very low custom heights the feet also shorten to fit the space beneath the tabletop. The crossbar and controls are omitted.
- **IKEA MALM.** The wood-finish cabinet retains the approximate 18.9 × 15.75 × 21.6 in envelope, with two drawer fronts facing local +Z. Front thickness, edge reveals, and the gap between drawers are configurable provisional geometry. No drawer interiors or hardware are modeled.
- **Secondary desk.** The 42 × 27 in footprint uses the bamboo tone of the tabletop. The tabletop plane starts at an assumed seated elevation of 29.5 in. The tabletop elevation and thickness, legs, and feet await measurements.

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
| F07 | [KTC M27P6](https://us.ktcplay.com/products/27-inch-4k-hdr1400-miniled-gaming-monitor), landscape, stock base assumed. With base 617 × 548 × 211 mm. Without base 617 × 364 × 72 mm. | Installed adjustment and separate base footprint unknown. The support estimate below uses the assembled envelope and product image. |
| F08 | Dell G7 family confirmed. [G7 15 7588 setup and specifications](https://www.dell.com/support/manuals/en-us/g-series-15-7588-laptop/g7-7588-setupandspecs/dimensions-and-weight?guid=guid-51dfadd3-f84e-4e20-9506-a918bccbcb30&lang=en-us) gives 389 × 24.95 × 274.70 mm closed. | Variant is a provisional proxy. Lid split, rear hinge, keyboard and 110° opening from closed are illustrative. The open lid projects beyond the chassis. |
| F08 | Acer, user-supplied provisional 21 in diagonal. Assumed 16:9 active area. | Model unknown. The bezel, support and assembled dimensions below are provisional. |

The inventory records retain their existing IDs. Individual dimensions live separately from the generic furniture fields because an entry can group multiple devices. [Equipment placements](../data/equipment-placements.json) are keyed by layout and device. A supported placement uses a value of `{x, z, yaw}` in inches from tabletop center and degrees about local +Y. Local +Z faces forward. The layout's parentId selects the desk. Its rendered elevation supplies local Y. Desk edits carry the child groups while preserving their local poses in the [saved configuration](phase-3.6/README.md). See the [Phase 3.5 editor notes](phase-3.5/README.md#interaction-and-validation) for coordinate conversion, support, collisions and edit history.

### Dedicated workstation rendering

[Workstation View](phase-4.1/README.md) uses the existing desk and device meshes. I01 supports the PowerSpec tower and KTC monitor. I03 supports both devices registered through I08, the Dell laptop and Acer display. The viewer resolves these relationships for each layout and uses the same placed objects for editing and room-wide collision checks.

The [workstation frame](../src/workstation.js) expresses each visible part in desk-local inches for camera fitting. The desk center defines the XZ origin. The height of the visible assembly determines vertical framing. The secondary desk remains a surface at the selected height because its supporting structure is unknown. Isolating a desk hides the floor annotation and does not change the physical model, support elevation or placement assumptions.

## Phase 3.4 placement

Both layouts use independent desk-local poses. Y is the rendered tabletop height above the desk origin. Confidence describes fit under the assumptions in the proposed plan and fidelity to the actual setup in the current plan. No pose is confirmed. The recorded E7 readings and the inventory relationships were available, but no room photographs were accessible.

### Current

| Device | Parent | X | Y | Z | Yaw (°) | Confidence |
|---|---|---:|---:|---:|---:|---|
| G541 | I01 | 21 | 25.75 | −2 | 0 | Low |
| KTC | I01 | 0 | 25.75 | −7 | 0 | Low |
| Dell | I03 | 8 | 29.5 | −5 | 180 | Low |
| Acer | I03 | −11.5 | 29.5 | 4 | 146.98 | Low |

### Proposed

| Device | Parent | X | Y | Z | Yaw (°) | Confidence |
|---|---|---:|---:|---:|---:|---|
| G541 | I01 | 21 | 25.75 | −1.5 | 0 | Medium |
| KTC | I01 | 0 | 25.75 | −7.5 | 0 | Medium |
| Dell | I03 | −7.5 | 29.5 | 5.5 | 0 | Medium |
| Acer | I03 | 11.5 | 29.5 | −4 | −32.35 | Low |

### Support and sight lines

- I01 retains its photographed elevation. The primary seat at local (0, 26) centers the KTC. The front of the display is about 29 in from the eye in plan. Rear base gaps of 2.85 and 2.35 in leave about 17 in of clear depth in front. The [KTC product image](https://us.ktcplay.com/cdn/shop/files/M27P6_9ab76b34-f68f-48c0-b2da-ed6e4f24524d.jpg?v=1782973726&width=2048) suggests a plate about 39% of panel width. Use 9.5 × 8.307087 in, conservatively taking the entire assembled depth.
- Assume a right-hand tower toward A, away from B, with the front parallel to the desk edge. Its center is 27 − 4.25 − 1.75 = 21. The rear gap increases from 2.51 to 3.01 in, keeping the grille accessible, 4.60 in of lateral separation from the panel and an open top. Actual connectors and thermal requirements remain unknown.
- I03 uses the midpoint of the brief's 29–30 in seated range. At B, local +Z faces the glass, so the seat is (8, −26). At D the seat is (−7.5, 26). The Dell stays square to each seat, left of the Acer from the user's perspective. The keyboard chassis sits 3.09 or 2.59 in inside the working edge. Its open lid extends about 3.70 in beyond the rear hinge (10.815 × |cos 110°|), with over 9 in left to the back edge.
- The Acer active area is 21 × (16, 9) / √337. Assume 0.4 in of bezel per edge, a 1.6 in deep housing, a 4 in gap below it and an 8 × 7 in base (about 42% of panel width and 84% of KTC depth). This gives 19.103 × 15.095 × 7 in assembled W × H × D. Both monitors use illustrative stems 7% of width, 55% of height and 16% of depth, with plate thickness 2% of height. The Acer center is about 35–36 in from the seat in plan. Moving it out to 11.5 in keeps its inner edge clear of the lid. Stand shape and installed screen heights are particularly uncertain.

### Fit checks and limits

For each base w × d at yaw θ, use c = |cos θ| and s = |sin θ|. The projected spans are wc + ds and ws + dc. Half the spare tabletop span on each axis must cover the absolute offset plus a 1 in planning margin. Screen faces use degrees(atan2(seatX − x, seatZ − z)), rounded to hundredths. The viewer permits smaller margins for custom edits while retaining full base support. It checks bottom contact, world bounds and oriented boxes for individual solid parts including the inclined lid, stems and bases. Room profiles extend outward. Unknown outlets, light, curtains, cords and chair motion cannot be certified.

The current B desk occupies X 89–131 within the nominal 54–162 opening, leaving segments of 35 and 31 in. A 22 in chair centered at world (118, 27.5) leaves only 16.5 in toward A. This is a potential bottleneck. In the proposal the corresponding center is (176.5, 26). A 26 in primary chair centered at (40, 40) and that secondary chair leave 112.5 in between envelopes along X. Both are hypothetical chair positions. No device requires extra floor space. Power at D and actual passage widths remain unresolved. No furniture or architecture moved.
