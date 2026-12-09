# Game/Office Room

Phase 2: standalone, mobile-friendly Three.js viewer. Canonical measurements and provenance remain in data/, docs/ and schemas/. Read AGENTS.md first.

## Development (cloud workspace)
Use Node 22 and Python 3.10+. Run npm install, npm run dev, npm test and npm run build. Run python -m pip install -r requirements.txt and python -m unittest discover -s tests -v from the repository root. No production hosting is configured.

## Viewer
Select Current or Dual workstation, perspective or orthographic top-down, and toggle walls. Orbit, zoom and pan with mouse or touch; reset camera at any time. Expand positioned inventory entries to temporarily edit X/Z/yaw and optionally specify a provisional unknown desk height in inches. Changes are isolated per layout and reset on reload; Restore layout defaults clears the selected layout. Edits check room bounds only, not collision, operating clearance or real fit.

One Three.js unit equals one inch; geometry follows the canonical axes. Walls are zero-thickness schematic planes, with nominal sliding glass subdivisions; ceiling omitted for visibility. Unknown desk heights are flat footprints by default; user-entered heights display only a tabletop plane or measured thickness, not guessed legs. Unpositioned items are listed rather than modeled. Amber outlines identify approximate or assumed data. Colors and transparency are presentation choices. No canonical measurements were changed.

## Persistence
Private GitHub is the source of truth. Use cloud development and Git commits, not local chat downloads. Keep room data private; deployment is deferred.
