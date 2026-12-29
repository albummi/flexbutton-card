# FlexButton

**Your Buttons. Your Layout. Your Rules.**

A configurable visual dashboard card for Home Assistant, inspired by [button-card](https://github.com/custom-cards/button-card) and [RoomPilot](https://github.com/albummi/roompilot-card).

[Feature manual](docs/index.html) · [Markdown manual](MANUAL.md) · [Acceptance matrix](ACCEPTANCE.md) · [Issues](https://github.com/albummi/flexbutton-card/issues)

![FlexButton browser preview](docs/screenshots/card-dark-preview.png)

> Development status: [STATUS.md](STATUS.md). Screenshots use a simulated HA frontend. The feature list is not a claim of full release acceptance.

## Features

| Category | Options |
|---|---|
| Layouts | Raster, Honeycomb, Big Center, Diamond, Bento, Staggered, Hub, Orbit, Arc, Capsule, Radial, Octagon, Chevron, Free; optional half edge cells on supported layouts |
| Visual editor | Drag, resize, numeric positions, occupied cells, standard slots, ghost destination, snapping, undo/redo, single-button or entire-card preview |
| Shapes and sizing | Global and local shapes where supported, compact px/%/auto dimensions, responsive layout, transparent exterior |
| Capacity | No fixed main-button count limit; inner grid 20 × 20, 50 elements and 10 alarms per button |
| Smart home | Area discovery, entity selection, light groups, power, brightness, color, temperature, humidity, openings, presence, CO₂, battery, media and sensors |
| Content | Text, name, images, icons, lines, spacers, progress bars and rings; conditional appearance and visibility |
| Design | Light color/brightness following, opacity, glass, soft shadows, gradient, accent border; iOS, Minimal, Neon, Dark, Warm themes |
| Actions | Tap, double tap, hold, navigation, more-info, service actions, dialogs, submenus and confirmation |
| Alarms | Local/global conditions, thresholds, text or current value, icons, size, bold and effects |
| Reuse | Templates, JSON import/export, RoomPilot migration retaining unmapped fields for review |
| Languages | English, German, Italian, Spanish |

## Installation

In HACS add this repository as a custom Dashboard repository if necessary, install an available version and reload the frontend. Check that the JavaScript module uses the HACS-managed resource; do not register duplicate copies.

Manual installation: copy `flexbutton-card.js` into `www`, register `/local/flexbutton-card.js?v=YOUR_VERSION` as a JavaScript module, and reload the frontend. Change the version query when replacing the file. A Home Assistant restart is normally unnecessary. If the old frontend persists, reset the companion app frontend cache.

## Quick start

```yaml
type: custom:flexbutton-card
layout_preset: honeycomb
outer_layout: honeycomb
button_size: {}
compact_honeycomb_columns: 3
gap: 2
buttons:
  - id: living
    name: Living room
    icon: mdi:sofa
    area: living
    light_entities: [light.living_room]
    main: {follow_brightness: true, follow_color: true}
    elements:
      - id: name
        type: name
        position: {x: 2, y: 8, w: 7, h: 2}
```

Open the visual editor. Configure the overall layout, select a main button or double tap to edit its elements. Layout drafts require Apply. See the [manual](docs/index.html) for individual settings.

## Screenshot gallery

The feature-manual CI workflow generates full-size rendered light/dark screenshots of all fourteen layouts, four design styles, five themes, mobile and desktop editors, dialogs and marketing views. Find the full gallery in the workflow artifact and Pages output. Generated screenshots are not automatically committed to the source repository; the preview above is the existing checked-in image.

## Development

Run `python tools/build.py` to build the standalone resource from the modular sources and four translation files. Run `python tools/test.py`, install Playwright browsers and run the browser/mobile suites and `python tools/run.py` to regenerate the screenshots. See [AGENTS.md](AGENTS.md) for requirements.

## Support

If FlexButton helps you, star this repository or [buy me a coffee](https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4). Contributions and reproducible bug reports are welcome.

[MIT license](LICENSE)

## Advanced configuration (development preview)

The advanced editor provides visual configuration sections for `responsive_profiles`, `dynamic_buttons`, `dynamic_elements` and `state_layouts`. Profiles can override layout and per-button/per-element properties by viewport width and orientation. Dynamic queries filter domains, areas, labels and states, sort/group results, and generate stable entity-based IDs. State layouts replace properties for the first matching highest-priority variant. New element types: `dial`, `vertical_slider`, `sparkline`, `mode_selector`, `countdown`, `aggregate`. Batch tools and collapsible diagnostics are available. Visual profile fields, device preview, circular dial gestures, chart thresholds and context actions are included. Full browser and real Home Assistant acceptance remain pending.

### Haptic feedback and page cycling (development preview)

Enable `haptic_feedback: {enabled: true, intensity: medium, tap: true, double_tap: true, hold: true, control: true}` in card settings. Uses the browser vibration API where available; iOS/browser support is not guaranteed. Each main button can define `pages` (overrides for name, icon, elements, grid, design and actions) and `page_cycle: {enabled: true, interval: 5, indicator: true, navigation: true}`. Page controls pause rotation during interaction; automatic rotation is suspended for hidden documents and open dialogs. Page content can be configured through element fields, without JSON input. Browser acceptance and incremental rendering remain pending.

The advanced editor supports horizontal/vertical distribution, right-click and touch hold context actions, device previews, per-element variant settings and a diagnostics section reporting render time and inner-grid collisions. Countdown values update once per second while connected and visible. Verify interactions on a real device before release.

### Alarm marquee and low-performance mode
Long alarm texts automatically scroll only when their actual rendered width exceeds the available space. This applies to button and card-level alarm messages, based on the overflow behavior in RoomPilot PR #9. Configure `alarm_marquee` (default true) and `alarm_marquee_speed` (10–100 px/s, default 25) under card Performance; individual text alarms can override these with `marquee` and `marquee_speed`. Icons remain stationary; short texts do not animate. Reduced-motion preferences disable animation. `low_performance_mode: true` disables marquee, backdrop blur and expensive tile shadows. Measurements are batched in one animation frame; no continuous JavaScript animation loop is used.
