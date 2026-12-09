# Game/Office Room

Version 1.0.0 foundation for a future interactive Three.js room planner. No web application is implemented.

Start with `AGENTS.md`, `docs/room-specification.md`, and `data/room.json`. Furniture definitions and layouts are independent; unknown objects are deliberately unpositioned. Current positions are illustrative, not surveyed. The proposed layout is separate.

## Validate
Python 3.10+; install `python -m pip install -r requirements.txt`, then run `python -m unittest discover -s tests -v` from the repository root. Tests check schema compliance, room geometry, IDs, references, footprint bounds and overlap declarations. They do not certify actual furniture fit or door clearance.

## Persistence and next task
The private GitHub repository https://github.com/joe-bor/game-office-room is the canonical source of truth. Select this repository in Codex cloud for future development tasks. Start from the latest main branch, run tests, commit changes and merge through pull requests as appropriate. Do not depend on local machines or temporary chat files. Project attachments are reference snapshots, not the writable canonical repository.

The intended workflow is mobile-first: discuss requirements in ChatGPT, develop and test in cloud-based Codex, persist changes in GitHub, and eventually deploy a browser-accessible, mobile-friendly planner to cloud hosting. Hosting and application implementation are not part of this foundation. Keep private room data private, including in any future deployment.

Next Codex task: read AGENTS.md and all canonical JSON, run tests, then implement the standalone Three.js planner using data-driven geometry, visibly provisional placements, and independent selectable layouts. Do not treat unknowns as confirmed measurements.
