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


### Animated alarm frame
Select Frame, Frame + icon, Frame + text or Frame + text + icon in alarm settings. The frame follows the actual button contour, including polygon clipping and rounded corners, and can target the entire card or a main button. Configure `frame_color`, `frame_width` (1–16 px), `frame_duration` (0.5–60 s per lap), `frame_length` (5–95%), `frame_glow` and `frame_animated`. Example: `show: frame_text_icon`, `effect: frame`, `frame_width: 3`, `frame_duration: 3`, `frame_length: 25`. Static mode, reduced motion and `low_performance_mode` show a steady outline. Ordinary alarm texts remain static; no marquee. The mock screenshot workflow generates `alarm-frame-{rectangular,honeycomb,diamond,octagon,chevron}.png`. SVG paths are lazy and measurements batched. The advanced benchmark measures partial page replacement, relevant/unrelated dynamic changes, 50 active frames, animation frame intervals and editor rendering at both viewport sizes. Existing screenshots in git may predate the generated artifacts; real HA and iOS acceptance remain pending.

Geometry results are cached in bounded 64-entry caches for inner, outer and compact layouts, shared by runtime and editor; cached results are copied to isolate mutations. Selected-element presentation edits can preserve the editor form and update only the affected preview tile. Structural changes still use the full safe renderer. The advanced benchmark includes geometry reuse.

### Visual editing improvements
Page management uses sortable named rows and the standard element settings with a separate preview. Advanced controls are included in the Values / Controls picker. State variants appear in the Rules section alongside existing rules; legacy YAML remains readable. Companion haptic events are emitted with a browser vibration fallback. Touch context actions remain open after a long press. Card-wide design presets remain in card settings; per-button foreground/background and border settings are grouped in Design. Physical iPhone acceptance remains required.

Dynamic buttons: choose filters by domain, area, label and state, then appearance and sorting. Empty filters match all values. Expand matching entities to inspect results. Double-tap a generated button in the visual preview to edit its generating rule, not a transient copy. Context menu remains open while held and closes four seconds after release; the close cross dismisses it immediately. Batch selection has been removed at the owner's request.

### Viewport visibility and direct animations
All new elements default to `min_viewport_width: 0`. An omitted value is equivalent to zero, regardless of device width. Explicit thresholds remain effective. Direct pulse/blink/spin/transition settings do not require an active entity; matching state rules can override them. Reduced motion is respected. Automatic dynamic main buttons and dynamic sub-elements are retired; legacy keys are ignored without rewriting stored YAML. Manual area suggestions remain available.

### Inner editor and action targets
The action entity is derived using the same resolver as runtime actions, including manual entity lists and automatic area selection; explicit targets take precedence. The touch context menu is centered in the visible viewport with 44 px minimum controls. Inner drag commits retain the editor DOM, update the affected preview and grid positions, and add an undo entry. Ghost previews are created only after movement and avoid repeated layout computation while visible. Actual iPhone acceptance remains pending.

### Generic icon auto discovery and Now Playing
Generic icons can use `source: auto`, `auto_domain: [binary_sensor]` and `auto_device_class: [door, opening, garage_door]`. Filters are optional only when saved entities/condition supply a category; otherwise no indiscriminate room scan. Explicit include/exclude remain supported, and area assignment uses entity override before device area. The editor displays matching count. Now Playing text automatically scrolls on overflow, with pauses and return; short text remains static. Separate metadata elements may use `attribute: media_artist` or `media_album_name`. Reduced motion disables movement. This feature is independent from alarm messages (no alarm marquee).

### Card Popup (Issue #42)
Use `action: card` on main or element tap/double-tap/hold actions. Example:
```yaml
tap_action:
  action: card
  card:
    type: thermostat
    entity: climate.living_room
  popup:
    size: auto
    show_title: false
    show_close_button: true
    close_on_outside: true
```
The searchable built-in catalog and installed custom-card metadata provide selection. Per-card HA visual editors are used when available, with form/editor compatibility fallbacks and a JSON configuration fallback (JSON is a YAML subset). Preview is noninteractive, updates on config and hass changes. Native full catalog dialog and free-form YAML are not guaranteed. Popup supports size presets, dimensions, limits, title, close controls, backdrop, padding, radius, animation and reduced motion. Cards are created lazily with HA card helpers and receive live hass updates. Only one FlexButton card popup is active at a time. Context menu Edit opens the selected item settings. Main icon uses configured color when no active light color exists; state rules override it. Real HA compatibility and physical acceptance remain required.

### Dialog appearance and full-button light slider (development)
Dialogs inherit global design by default; set `dialog_inherit_design: false` to retain the standard surface. The popup shell is styled, not the embedded card.

Optional per-button YAML:

```yaml
entity: light.example
light_slider:
  enabled: true
  direction: bottom-top
  slider_gradient: true
  slider_track: true
  slider_tap_toggle: false
```
The slider previews the brightness while dragging and sends the final value on release. The other directions are `top-bottom`, `left-right` and `right-left`. Set `slider_tap_toggle: true` to toggle on a short tap. Dragging does not trigger tap/hold actions. Physical HA and touch acceptance are pending.
