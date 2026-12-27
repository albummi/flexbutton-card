# Development status

0.0.1-dev — bootstrap on development branch, not feature-complete. No release or real Home Assistant test.

Implemented: standalone bundle, independent registration, rectangular fixed/automatic grid placement, collision calculation, proportional coordinate conversion (core), basic rendering of names/text/sensor states, light color and brightness with independent toggles and single/average source, preliminary editor, four translation dictionaries and donation link. Shape styles are preliminary (rounded hexagon is polygon approximation; correct aspect ratio and contour validation remain pending). The demo does not execute device actions.

Pending: production editor (native selectors, all controls, graph and numeric layout, drag/resize, visual occupancy, undo/redo), responsive outer grid, proper shape geometry and scaling options, complete RoomPilot functionality including dialogs, group on/off, alarms, visibility and actions, all additional element types, templates and migration, state rules, animations, performance and full regression suite, real HA validation, complete documentation, production screenshots, final marketing graphics/posts, HACS validation and release. No claims that the 34 decisions are implemented. The design is in AGENTS.md.

Repository transfer: browser harness and screenshot assets still pending; CI result not yet verified.
