# Agent instructions

## Mission and scope
Maintain an accurate digital twin of the gaming/office terrace. The foundation contains no application; future tasks may implement a standalone Three.js planner. Keep architecture, furniture definitions and layout instances separate. Favor simple data-driven geometry over elaborate modeling.

## Source of truth
Latest explicit user-confirmed measurements override older measurements, photographs, renderings and assistant estimates. Canonical numeric values live in `data/`; schemas define contracts; `docs/measurement-log.md` records provenance and changes. If sources disagree, do not silently resolve uncertainty: update canonical data from explicit user evidence, log the change, and synchronize documentation. Photographs are qualitative evidence unless calibrated. Never promote an assumed value to measured without confirmation.

## Conventions
All canonical lengths are inches. Origin is floor-level A/C corner; +X toward D, +Y up, +Z toward B (right-handed Three.js coordinates). A: z=0, B: z=67, C: x=0, D: x=216. Positions are floor-center of footprint, yaw in degrees around +Y; unrotated width along X, depth along Z. Convert units only at presentation/render boundaries. Unknown values are null with status unknown; measured means user-reported physical measurement or confirmed observation, not independently verified. Approximate is user estimate, derived is arithmetic, assumed is an explicitly provisional design choice. Preserve stable IDs and schema versions; migrate intentionally for breaking changes.

## Organization and changes
- `data/room.json`: permanent architecture; `data/furniture.json`: reusable definitions; `data/layouts/`: independent layout instances. Never overwrite current with proposed. Parent relationships describe mounting/support, not verified coordinates.
- `schemas/`: JSON Schema contracts; `tests/`: validation; `docs/`: human-readable survey and log; `references/`: original evidence; `src/`: future code only.
- Never bake surveyed dimensions into application code. Read canonical data. Unknown geometry should be omitted or shown as explicitly labeled configurable placeholder, never as fact.
- Intentional under-desk overlap is permitted only when recorded; footprint overlap does not establish 3D collision. Keep assumed transforms editable. Don't invent frame thickness, leg geometry, fixture position or insignificant details.
- Before committing, run `python -m unittest discover -s tests -v`, review dimensional consistency and references, update room specification and measurement log when physical data changes. Preserve original photos and avoid exposing private imagery publicly. Use Git commits and pull requests for durable handoffs. Keep private source material outside this public repository.
