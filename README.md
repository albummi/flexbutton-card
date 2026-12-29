# FlexButton

**Your Buttons. Your Layout. Your Rules.**

Independent Lovelace card for Home Assistant, inspired by [button-card](https://github.com/custom-cards/button-card) and [RoomPilot](https://github.com/albummi/roompilot-card).

> Development prototype 0.0.4-dev. Not a complete or published HACS release. See [STATUS.md](STATUS.md) for implemented and pending features, and [AGENTS.md](AGENTS.md) for the approved product specification.

The initial editor supports visual grid occupancy, drag/resize, numeric positions, basic button/element management and preview. Initial state/average/count display, actions, group power, light controls, dialogs and alarms are now present, but not feature-complete. Review STATUS.md before testing. Browser tests and mock screenshot generation are part of CI. Full acceptance is pending.

## Features at a glance

- Visual outer and inner layout editor with drag and resize, transactional layout preview, templates and JSON import/export.
- Raster, Honeycomb, Big Center, Diamond, Bento, Staggered, Hub, Orbit, Arc, Capsule, Radial and Free layouts; optional half-edge cells where supported.
- Configurable lighting, sensor values, presence, media, climate, vacuum, switches, covers, windows, doors, battery and availability indicators.
- Custom text, images, icons, progress bars, rings, conditional visibility and alarms; per-element actions and dialogs.
- Glass, shadow, gradient, accent border and theme presets; global numeric precision and per-button styling.
- English, German, Italian and Spanish editor translations. No fixed main-button count; inner grid up to 20 × 20, 50 elements and 10 alarms per button.

Read the [feature manual](docs/index.html) and [configuration guide](MANUAL.md). Features listed are development functionality, not a certification of complete HA compatibility.

## Mock screenshot

![FlexButton dark mode – captured from the mock browser harness](https://raw.githubusercontent.com/albummi/flexbutton-card/main/docs/screenshots/card-dark-preview.png)

*Reduced preview captured by the browser workflow. Full-size card, editor, dialog and marketing screenshots in light and dark are included in the CI manual artifact.*

## Installation and updates

For HACS development testing, use the repository as a dashboard custom repository and select the intended version if available. Use the HACS-managed `/hacsfiles/flexbutton-card/flexbutton-card.js` resource; do not register the same card twice. After updating, reload the browser or Companion app frontend. In YAML resource mode reload dashboard resources if their definitions changed. No HA server restart is normally required. For manual replacement remove a stale `.gz` variant and reload the frontend.

## Developer preview

Build with `python tools/build.py`. Run `python tools/test.py`. The generated `flexbutton-card.js` is the standalone resource. For manual testing only, copy it into Home Assistant's `www` directory, register `/local/flexbutton-card.js` as a JavaScript module and add a manual card. No live HA validation yet.

```yaml
type: custom:flexbutton-card
grid: {cols: 4, rows: 2}
buttons:
  - id: living
    name: Living room
    icon: mdi:sofa
    position: {x: 1, y: 1, w: 2, h: 2}
    light_entities: [light.living_room]
    main: {follow_brightness: true, follow_color: true}
    elements:
      - id: name
        type: name
        position: {x: 1, y: 9, w: 10, h: 2}
```

[Development manual](docs/index.html) · [Support FlexButton](https://www.paypal.com/donate/?hosted_button_id=QBFETK4U74HK4)

## Mock browser checks and screenshots

Run `pip install playwright`, `python -m playwright install chromium`, `python tools/test_browser.py` and `python tools/run.py`. The CI artifact `flexbutton-mock-screenshots` contains reproducible screenshots; these are not screenshots of a live Home Assistant instance. The [development feature manual](docs/index.html) is automatically checked. The [marketing drafts](docs/marketing.md) are development previews only.

Templates and JSON import/export are now implemented on the integration branch. The RoomPilot importer preserves the original and reports unmapped fields for review; do not assume complete migration compatibility. See STATUS.md for remaining acceptance gaps.

## Templates and license

Linking a button to a shared template retains its local name, area, entity and light assignments, as well as a restorable copy of its previous configuration. Inherited elements and alarms must be overridden before editing them locally. The editor preview grid is not part of the stored dashboard layout. Card-level alarm coordinates follow the outer grid and are remapped at narrower responsive widths.

[MIT license](LICENSE) · [Acceptance matrix](ACCEPTANCE.md). `python tools/check_package.py` checks the local package; official HACS validation and live HA verification remain separate outstanding gates.

## Validation and release preparation

The official HACS action, maximum-capacity browser check and Pages-compatible documentation artifact are included in CI. The manual artifact contains the mock screenshot gallery; the Pages deployment workflow is manually triggered on main and gated by explicit release approval. No release is published automatically from the integration branch.

### Development source layout

The published resource remains one standalone `flexbutton-card.js`. Source modules are listed in `src/manifest.json`: `core/` contains pure configuration, geometry, discovery, presets, conditions and state helpers; `runtime/` contains the custom card, actions, dialogs and rendering; `editor/` contains the editor and its focused panels, layout gestures and preview; `shared/` and `styles/` contain DOM helpers and styles. Run `python tools/build.py` to regenerate the bundle and `python tools/test.py` to check reproducibility and core behavior. No additional HACS resources are required.

### Compact sizing

Use `button_size: {width: '120px', height: '80px'}` at card level. Both fields accept px, percentage of available card width, or an empty value for automatic sizing. A button can set its own `button_size` to override either dimension. The main layout preview repacks real button dimensions with a fixed gap; legacy grid YAML remains supported and the old grid controls are collapsed. Regular hexagons use exact side separation in compact honeycomb mode. No additional HACS resources are required.

### Card capacity

There is no fixed main-button count or outer-grid dimension limit. The inner grid remains limited to 20 × 20, with up to 50 additional elements and 10 alarms per main button. Practical card size depends on the device; large-card regression benchmarks cover 20, 50, 100 and 200 buttons within a single card.

### Modern layouts and design

Choose Raster, Honeycomb, Big Center, Diamond, Bento, Staggered, Hub, Orbit, Arc, Capsule, Radial or Free. Older horizontal/vertical/two-/three-column and mosaic YAML remains supported. Optional glass, shadow, gradient and accent styling and five visual themes can be applied per card or button. Drag destination previews and magnetic guides are optional. No new animations.
