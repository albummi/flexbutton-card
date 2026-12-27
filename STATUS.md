# Development status

0.0.3-dev – runtime and grid editor milestone. Not feature-complete; no real Home Assistant validation.

Added: initial entity discovery (area, manual, include/exclude), basic value/average/count modes and visibility, configurable tap/double tap/hold, group power with optional confirmation, simple entity dialog, light brightness/RGB controls, basic progress/ring/image/line rendering and alarm triggers, priority, surface and text/icon display. Added initial editor settings for these features. Existing visual/numerical grids, occupancy, drag/resize, undo/redo and preview remain.

Important limitations: not feature parity with RoomPilot; device-specific dialogs, full action and text modes, native HA selectors, complete alarm target/display behavior (especially global text and independent animation/priority), per-entity selection, correct shape geometry and responsive layout, templates/import/export, full styling and rules, all touch/browser and live HA verification, performance benchmarks, complete manual and screenshot/marketing assets, HACS validation and release remain open. No release. See AGENTS.md and issue #2.

Browser harness, browser checks, screenshot generation, feature-manual validation and gated release workflow added. The new CI runs must pass before these are considered verified. Marketing drafts describe the development preview only. Final feature manual, real HA screenshots, GitHub Pages deployment, HACS validation and final release approval are not complete.
