# Measurement log

All records below originate from the user foundation brief (2026-12-08), unless specified. No independent survey performed. Measured = user-confirmed reported dimension; approximate = user-reported estimate; derived = arithmetic; assumed = provisional layout; unknown = not supplied.

| Record | Value | Status / provenance |
|---|---|---|
| Room interior | 216 × 67 × 95 | Measured, user brief |
| A glazing | 216 × 61; top 95 | Measured, user brief |
| A lower solid | 34 | Derived: 95 − 61 |
| B panels | 4 × ~54 | Count confirmed; width approximate |
| B nominal opening | 108 | Derived: 2 × nominal 54; actual unknown |
| F01 width/depth/thickness | 54 / 28 / 0.7 | Measured, user brief |
| F01 minimum display | 23.8 | Observed display, not verified elevation |
| F02 width/depth/height | ~18.9 / ~15.75 / ~21.6 | Approximate, user brief |
| F01/F02 fit | Fits even at minimum display | Confirmed observation; exact overlap unknown |
| F03 width/depth | 42 / 27 | Measured, user brief |
| F04 footprint | ~26 × ~26 | Approximate |
| F05 footprint | ~22 × ~22 | Approximate |
| Layout transforms | See layout JSON | Assumed, illustrative only; not surveyed |
| Other dimensions/positions | null | Unknown; no evidence supplied |

## Phase 3.2 photo-derived readings (2026-12-11)

The user supplied the following approximate tape readings from private photos. Before this phase, these readings were unrecorded. The originals are kept outside the public repository.

| Record | Reading (in) | Interpretation and uncertainty |
|---|---|---|
| F01 visible foot width | About 3¾ | The tape starts at the cabinet side and may include a small gap. Used as the provisional width for each rendered foot. Foot length and offsets still need measurement. |
| F01 tabletop top | About 25¾ | Visible tabletop edge. Floor-level tape zero and desk setting are unconfirmed. Used as the default rendered elevation. |
| F01 tabletop underside | About 24¾–25 | Visible tabletop edge with the same tape-zero and desk-setting uncertainty. The rendered underside follows the retained 0.7 in slab thickness, which puts it at 25.05 in. |
| F02 cabinet top to F01 tabletop underside | About 3 | Visual reference at the photographed edge. Minimum clearance beneath the frame or crossbar is unknown. |

The 23.8 in minimum display reading and the 0.7 in tabletop thickness retain their foundation provenance. Actual minimum tabletop elevation remains unconfirmed. The [room specification](room-specification.md#furniture-models) describes how the readings inform the model.

Append dated entries when values change. Include the field, prior and new values, status, source, and rationale. Update canonical data and the room specification in the same commit. Keep private originals outside this public repository.

## 2026-12-19 — Phase 3.3 workstation equipment

Previously unsized F06–F08 now reference [device dimensions and sources](room-specification.md#workstation-equipment). F06 uses the published G541 case envelope. The user identified F07 as the KTC M27P6, so its panel and assembled dimensions are derived from KTC millimeters. For F08 the user accepted approximate scaling for the Dell G7 and supplied a provisional Acer diagonal of 21 in. The 7588 reference, 110° opening and Acer aspect ratio are assumptions. No new physical measurements, equipment poses or desk elevations were established.

## 2026-12-22 — Phase 3.4 placement

No new measurements. The [placement tables and calculations](room-specification.md#phase-34-placement) record all eight estimates, including inherited elevations. Sources are the brief's clearance targets, existing manufacturer envelopes, the KTC product image and the Phase 3.2 tape transcription. Room photos were unavailable. All centers and seated positions are design assumptions. The stored poses are derived from those assumptions, with no claim of survey precision.

| Previously unknown | New estimate in inches | Basis and uncertainty |
|---|---|---|
| F03 height | 29.5 assumed | Seated midpoint, actual setting unknown. F01 stays at the provisional 25.75. |
| KTC support | 9.5 × 8.307087 assumed | About 39% of the 24.29 width by the full published depth. Perspective and foot contact are uncertain. |
| Acer assembly | 19.103086 × 15.095486 × 7 W × H × D derived | Scale 16:9 to 21 diagonal, add assumed 0.4 bezel, 1.6 housing depth and 4 below panel. Assume 8 × 7 base scaled against KTC. Both stems and plate thicknesses are illustrative proportions per specification. |
| G541 offsets | X 21, Z −2 / −1.5 | Right edge inset 1.75 with increasing cable space. Side and square orientation assumed. |
| KTC offsets | X 0, Z −7 / −7.5 | Center on seat, reserve over 2 behind base. Assumed local seat (0, 26), illustrative eye Y 46. |
| Dell offsets | (8, −5) / (−7.5, 5.5) | Keep keyboard near edge and align with assumed seats (8, −26) / (−7.5, 26). Retain proxy chassis and 110° opening. |
| Acer offsets | (−11.5, 4) / (11.5, −4) | Trial lateral offsets from 9 in quarter-inch steps with recalculated yaw and padded oriented boxes. Use extra separation for sight lines. Actual screen and base unknown. |

Current precedes proposed. Display yaw follows the desk-local seat vector. Verify actual support depths, chair travel, cables and glass access before relying on the fit.
