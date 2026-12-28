# FlexButton – working acceptance matrix

This is an engineering checklist, not a release sign-off. **All rows remain open for complete acceptance.** `Code` denotes inspection, not a passed behavioral test. Tests listed are present in the repository; the previous commit `b002b0c17fafa007d6c2e290086a6b0bf1d8176b` passed its browser/core/manual workflow. New tests require a successful run on the new exact head. No actual Home Assistant installation has been validated.

| Decision | Implementation evidence (`src/core.js` / `src/card.js` unless noted) | Test evidence (`tests/core.test.cjs` / `tools/test_browser.py`) | Remaining acceptance |
|---|---|---|---|
| 1 | grid(), resizeGrid() | Core: grid, resizeItems | Global and per-button override UI verification |
| 2 | layout(), outerLayout() | Core: fixed-first, auto placement; browser drag | Full auto exhaustion and editor numeric parity |
| 3 | layout(), raster() | Core: collision; browser grid cells | Live-state markers, overlapping keyboard selection, layers |
| 4 | build(), main_position | Core: position clamp | Graphical main-icon positioning and preview parity |
| 5 | shapeContains(), hexPoints() | Core: contours; browser circle dimensions | All seven shapes, edge cases and actual HA |
| 6 | outerLayout(), placeNode() | Core: 20 responsive items | Fixed/auto editor-runtime parity and collision warnings |
| 7 | reflow(), outerLayout() | Core: narrow packing | Responsive browser widths and global overlay regression |
| 8 | build(), card settings | Code: transparent default | UI round trip |
| 9 | build(), editor add limit | Code: limit 50 | 50-element UI and import boundary |
| 10 | ensureIds(), element editor | Core: unique IDs | Repeated element type browser coverage |
| 11 | build(), update(), element settings | Code: all eight render branches | Visual, invalid-state, all direction/fit/size tests |
| 12 | lightAppearance(), independent background | Core: toggles | Independent entity/color/opacity and combined alarm tests |
| 13 | displayVisible(), visibilityFields() | Code: conditions | Browser all modes |
| 14 | alarmPlan(), renderAlarmMessage(), applyAlarm() | Core: conflict plan; browser humidity alarm | All targets, modes, global responsive positioning |
| 15 | alarmFields(), update() | Code: 10 limit | 10 alarms and import boundary |
| 16 | activeAlarms(), alarmPlan() | Core: priorities | Cross-button and equal-priority UI tests |
| 17 | raster(), posFields() | Browser: pointer drag; core rect | Touch resize and numeric round trip |
| 18 | previewGrid, editor_preview | Browser: overlay test added | Mobile layout and real HA preview |
| 19 | duplicateButton(), importObject(), exportObject() | Core: IDs, alarm remap and JSON | UI round trip, validation breadth |
| 20 | starter() | Core: room preset | All presets, historical room rules and safe defaults |
| 21 | migrateRoomPilot() | Core: fields/custom buttons/alarms | Full parity audit and migration review of unmapped fields |
| 22 | lightControl(), openDialog() | Code: brightness/RGB controls | Supported color modes, touch, no parent actions |
| 23 | lightAppearance() | Core: independent brightness, unavailable, off | Combined and all light source cases |
| 24 | lightAppearance(), rgb() | Core: RGB and static fallback | HS/temperature and color mode coverage |
| 25 | hacs.json, build, LICENSE | Local package check added | Official HACS and approved release path |
| 26 | lightAppearance(), light_entity | Core: average with off light | Single-source and mixed-color browser test |
| 27 | fixed-scale, proportional CSS | Code: selectable scaling | Multiple sizes and text scaling tests |
| 28 | outerLayout(), reflow() | Core: hidden reflow | Browser preserve/reflow and alarms |
| 29 | resolveAction(), bind(), run() | Core: inheritance/none; browser parent and preview guards | Double tap/hold/touch and service actions |
| 30 | matchingStyle(), ruleFields() | Core: priority and property combination | State rules UI and alarm precedence |
| 31 | resolveButton(), linkTemplate(), restoreTemplateBackup() | Core: inheritance and restore | Browser edit, link, overrides, export/import, propagation |
| 32 | groupPower(), createDialog(), openDialog() | Browser: group switch and dialog | Confirmation, mixed groups, live states and exclusions |
| 33 | setAnimation(), CSS reduced motion | Code: pulse/blink/spin | Animation state and accessibility tests |
| 34 | resizeRect(), resizeAlarmPositions() | Core: proportional resize, scoped alarms | Browser resize including main icon and templates |

## Additional release gates

- Full current RoomPilot feature parity, including automatic group selection, every text mode, device-specific controls, alarm effects, and all migration mappings.
- Native HA editor field coverage, section structure, accessible touch and keyboard workflows, state-aware occupancy and preview fidelity.
- Browser tests at 20 buttons × 50 elements × 10 alarms; measured update performance and absence of duplicate or unintended services.
- Four-language UI coverage; complete current feature manual, reviewed light/dark screenshots and marketing images/posts, approved installation instructions.
- Reproducible standalone bundle, local packaging check, official HACS validation, GitHub Pages build/deployment readiness, verified release workflow, exact-head green CI and screenshot artifacts, no unresolved material review findings.
- One non-draft PR only after implementation evidence and regression tests satisfy every row; real HA acceptance remains explicitly reserved for Martin. No release or merge without approval.

### Additional checks added after c2eed779

Group power tests cover manual/automatic targets, exclusion of sensor and unavailable states, and a real browser confirmation gesture. Color-temperature core tests cover capability and intersected ranges. These checks do not substitute for the remaining UI and live HA verification. New exact-head CI must pass before acceptance.

### Release preparation after b832601

The previous head passed its PR validation/manual workflows, and `flexbutton-mock-screenshots` was present. New evidence includes recursive group/cycle checks and browser group-versus-member action tests; capacity verification measures 20/1000/200 configuration limits and unrelated-state skipping; HACS official action and screenshot-containing Pages artifact are now configured. Exact-head results must be checked. All unresolved acceptance rows remain open; do not treat configured jobs as passing results.

### Verification at d72618d

Core, build, browser, capacity, screenshot and manual jobs passed. Official HACS passed after the repository metadata and default-branch license were corrected (rerun of 52128712102). The new main-icon overlay and live-state occupancy indicators have browser assertions pending exact-head execution. Full parity, remaining mobile/editor checks and live HA acceptance are not signed off.

At 158171f validation and manual workflows passed, including main-icon drag and live-hidden marker browser assertions. At 6a07710 the vacuum test failed on invalid JavaScript slice syntax. Corrected it and added code-confirmation migration assertions; runtime code-confirmation browser checks and hold/slide parity remain open.

### Exact-head evidence a7f7d14b0ee35fd5cdbc2d7db5ee46d1412283da

Validation [52173795096](https://github.com/albummi/flexbutton-card/actions/runs/52173795096) and manual [52173795091](https://github.com/albummi/flexbutton-card/actions/runs/52173795091) succeeded. The test job 161334853894 confirms core, Chromium and WebKit mobile regressions, capacity (20 buttons, 1,000 elements, 200 alarms) and screenshot generation; HACS 161334854194 and docs 161334853420 succeeded. Artifact 18001552927 is available, not independently visually reviewed. Specific added evidence: decisions 2–6, 17–18, 20 and 34: nine-shape contour-safe full-surface slots, overlay geometry, touch dragging, oval resizing, layouts, and area proposal. Decision 8: transparent host/shape hit tests. Decisions 9 and 15: capacity limits exercised, not exhaustive editor boundary tests. Decisions 10 and 17: repeated elements and numeric/graphic synchronization in mobile regression. Decision 25: official HACS and package check. Decision 29: preview action isolation in mock tests. Decision 31: template transfer visibility and placement preservation corrected in successor; tests pending on that SHA. All other rows retain outstanding checks listed above; no sign-off based on prior green CI. Real HA acceptance remains outstanding.

At 82b0fe54657b5e93552000cb32cf7a19da1f1cb2 validation and manual passed; downloaded artifact 18002155940 and inspected all 18 full-surface preview screenshots (nine forms in both engines). Decision 31 portable template and mobile transfer checks passed. Follow-up adds shared placement regression for decisions 6, 19 and independent honeycomb geometry; exact-head CI pending. Full acceptance remains open.

At 3e4bd745328626d0a05208f93663dfbe1572ffa6 validation 52189081431 (test 161384257848, HACS 161384258148) and manual 52189081456 (docs 161384257961) passed; artifact 18007308810 available. Decisions 6/19 shared placement checks passed. Decisions 22/32: automatic group preference and individual-light fallback regression added on successor, pending exact-head CI and actual HA verification.

At b9e20a2 decision 25 remains open: official HACS rejected the manifest despite passing test and manual jobs. Minimal current manifest submitted for verification; no validation checks skipped.

### Source module migration

The previous `src/core.js` and `src/card.js` are replaced by the corresponding named functions in `src/core/`, `src/runtime/`, `src/editor/`, `src/shared/` and `src/styles/`; see `src/manifest.json` for the exact build order. Existing evidence refers to the same functions, not to removed monolithic files. Decision 17 and 31 follow-up: staged layout preview, preset persistence, visible inline element settings and independent instance shape/area overrides; tests pending on new head.
