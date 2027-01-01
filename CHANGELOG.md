# Changelog

## 0.0.4-dev

- Separate visual editor and global layout sections, streamline button/element settings, confirm replacement area proposals, add new buttons from empty honeycomb slots and refresh the support panel.

- Add alarm content mode for current entity/attribute values, optional unit and decimal formatting, and configurable text font size.

- Remove the fixed main-button and outer grid dimension limits; retain per-button inner grid, element and alarm limits and add single-card 20/50/100/200-button regression tests.

- Preserve editor scroll position and nested open sections across field changes, including preview resizing inside a scrollable Home Assistant dialog.

- Clear remaining legacy position and border overrides on reset; derive bottom half-cell availability from actual column occupancy and allow explicit full/half conversion.

- Unified all/selected standard layout reset clears individual shapes, sizes, positions, radius and scaling. Keep uniform honeycomb edge clearance after legacy scaling and at half-cell boundaries.

- Native conditional image and opacity rules, declarative entity text/elapsed time placeholders, timestamp age conditions and entity icons.

- Reset all outer button sizes and positions to global defaults in one staged action; uniform honeycomb lattice and collision-safe ghost slots. Open only Preview on entry to a main button.

- Compact Big Center rings with exact hexagon side clearance. Restore magnetic honeycomb slots, optional snap grid and horizontal/vertical alignment guides, and independent position reset. Move Appearance below Elements and remove the remaining tabs.

- Restore true manual placement for compact honeycomb and free canvas, including intentional overlap. Add Honeycomb Big Center, repair mosaic with explicit default size, default to 2px gap, and consolidate inner positioning into the preview.

- Honor fixed column presets even with oversized buttons; restore buttons-per-row controls for compact grid and honeycomb and preserve staggered honeycomb geometry with compact mixed-size clearance.

- Compact main-button layout with width/height in px or %, automatic sizing, local overrides and fixed gap after resizing; keep legacy grid settings collapsed. Incremental element-level updates and avoid unnecessary reflows.

- Separate layout, inherited shape and size; show global shape and size in the transactional preview, support mixed rectangular shapes and independent honeycomb form/size overrides. Skip state rendering of unaffected buttons and hidden inner editor panels.

- Add optional minimum viewport width, declarative numeric color gradient, element styling and aspect-ratio rows for button-card migration; expose custom event JSON editing.

- Merge main-layout preview and positioning into one editable draft, with Apply/Cancel. Main entity settings now include the main button actions; alarms remain separate.

- Separate geometry, entities, state rules, presets, runtime controls, dialogs, editor panels, styles and registration into focused source modules; retain a deterministic standalone HACS bundle.

- Preview main layout presets before applying, remember the selected preset, remove duplicate layout and entity/area settings, and replace list arrows with accessible reorder handles and inline element editing.

- Match RoomPilot automatic light group preference, honor exclusions before choosing groups, and retain all explicitly selected power targets.

- Keep rectangular grid dimensions unchanged when creating, duplicating or importing buttons in honeycomb mode; reject failed duplication without changing history.

- Make shared-template transfer reachable from template editing and linked-button design; keep instance honeycomb coordinates independent from portable templates. Validate available card space before importing buttons and run mobile regressions in the release workflow.

- Use the center and full safe horizontal bands for all nine standard slot layouts; no artificial blank center. Preserve manual geometry and the existing 50-element limit.

- Add a regular honeycomb cell as a standalone shape; place standard positions for curved and hexagonal shapes in staggered center and contour rows with mirrored side slots.

- Add oval shape, editable outer layout templates (horizontal, vertical, two columns, three columns, mosaic and free placement), shape-aware standard slots and optional RoomPilot-ordered area proposals including climate entities.

- Add optional honeycomb card layout with true flat-top hexagonal geometry, adjustable gap, independently stored positions, drag/tap placement and swapping. Rectangular layout remains unchanged.

- Simplify element editing with contextual, collapsible General, Design, Actions, Submenu, State Rules and Advanced groups. Position and size are configured only on the interactive preview; placement mode, layers and centering stay next to it. Preserve existing YAML and add missing translations.

- Position elements directly on the live button preview using drag-and-drop. The selected element has immediate X/Y/W/H fields and a resize handle; automatic coordinates become fixed only on explicit positioning. Keep the dashboard and preview device actions isolated.

- Keep the custom-card host transparent, including theme-applied rectangular backgrounds and shadows; clip the full button surface for circle and hexagon shapes. Preserve explicitly configured card-grid backgrounds.

- Leave free cells in new room presets and reject additions that would not fit in the inner grid with an explicit position-editing hint.

- Fix narrow mobile editor: clearly separate adding cards from adding elements inside a button, use labeled full-width preset controls and compact per-button actions. New buttons use half the outer grid width by default; preserve existing layouts. Add mobile Chromium and WebKit workflow and grid geometry tests.

- Add hue and saturation sliders and independently configurable light-dialog controls; preserve color-control settings during RoomPilot import.

- Add configurable per-element submenu entries with state-aware appearance, independent actions and migration.

- Add hold and slide group confirmations, preserve confirmation settings during import and test incomplete gestures and numeric code rejection.

- Add optional numeric group-power confirmation and preserve confirmation safeguards during RoomPilot import.

- Add robot vacuum element with battery/fan displays and supported device controls.

- Position the main icon graphically without reserving element cells and mark currently hidden elements in the editor grid.

- Separate card and button editor views with Elements, Position and Design tabs; categorize element selection.

- Add independent main icon light sources, global alarm editing, centering, true empty presets, service action configuration and smooth transitions.

- Add historical room preset rules and automatic own-value conditions; preserve text modes and unit selection; animate alarm surfaces separately from their controls.

- Add expandable nested groups with individual device controls.

- Honor configured light sources for automatic power/brightness selection; prevent switching sensor IDs and newly introduced confirmation targets. Add color-temperature sliders and low-battery threshold configuration.

- Separate card-level and button-level alarm coordinates, remap responsive overlay positions, preserve a restorable button copy when linking templates, expose inherited configuration and preview-grid toggle.

- Add shared shape contour math, safer action inheritance and preview guards, independent duplication IDs, searchable element selection, global appearance and additional element styling.

- Expand live device dialogs, confirmation and timeout, alarm presentation and migration, multi-entity pickers, light source and main icon controls.

- Add shared templates and starter presets, validated JSON import/export, conservative RoomPilot migration, responsive collision-free placement, visibility conditions, state rules and animations, independent background, scaling, and optional native pickers.
- Extend core assertions; pending complete feature parity and acceptance.

## 0.0.3-dev

- Add a browser harness, mock UI regression checks, reproducible light/dark screenshots, development manual and marketing drafts, documentation validation and a gated release workflow.

- Add initial runtime state discovery, value and visibility logic, gesture actions, group power, simple dialogs and light controls, basic visual elements and alarms; extend editor settings and core assertions.
- Development milestone only; incomplete feature parity and no live HA validation.

## 0.0.2-dev

- Add visual and numeric editors for both grids, occupancy and overlap indicators, approximate shape warnings, pointer drag/resize, undo/redo, element management and preview.
- Extend core tests and translations. This is a development milestone, not a release.

## 0.0.1-dev (unreleased)

- Initial standalone layout and light appearance prototype.
- First build, translations, test harness and documentation.
- All remaining features tracked in STATUS.md and AGENTS.md.

- Shared visual alarm and element preview, independent toggles, layer override, compact overlapping-button selection, half honeycomb boundary cells, and simplified layout choices.

- Consolidate PR #19 lattice regression and alarm wrapping and PR #29 manual/ghost/editor work into #30; add Octagon and Chevron, selectable interstitial diamond slots.

## Unreleased consolidated follow-up
- Await lazy/async embedded HA cards, attach popups in the HA card context, guard stale popup work.
- Initial global dialog design inheritance and preview, opt-in full-button brightness slider, registry device-class and fan icon discovery corrections.
- Unclipped inner drag ghost, compact context menu and position-only reset; focused core/browser regressions and translations.
