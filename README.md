# FlexButton

**Your Buttons. Your Layout. Your Rules.**

Independent Lovelace card for Home Assistant, inspired by [button-card](https://github.com/custom-cards/button-card) and [RoomPilot](https://github.com/albummi/roompilot-card).

> Development prototype 0.0.3-dev. Not a complete or published HACS release. See [STATUS.md](STATUS.md) for implemented and pending features, and [AGENTS.md](AGENTS.md) for the approved product specification.

The initial editor supports visual grid occupancy, drag/resize, numeric positions, basic button/element management and preview. Initial state/average/count display, actions, group power, light controls, dialogs and alarms are now present, but not feature-complete. Review STATUS.md before testing. Screenshots and browser tests are pending.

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
