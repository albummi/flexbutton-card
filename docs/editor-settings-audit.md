# Editor settings audit

| Scope | Previous conflict or duplicate | New UI and precedence |
| --- | --- | --- |
| Card layout | outer_layout and layout template both selected the layout; template label reset on render | Single Layout template selector. Preview is a temporary clone. Apply writes outer_layout and layout_preset; Cancel does not emit a config change. |
| Main button shape | Global shape and local shape shared the same label; global hex shape could hide honeycomb default | Default shape vs explicit per-button override. Template inheritance is retained. In honeycomb mode explicit hex shape wins, otherwise honeycomb default, then legacy global fallback. |
| Main area | Area picker in General and area proposal; per-element area in Advanced | One main-area picker. Area proposal displays its area. Elements inherit it unless Source selects another area. Manual source uses the explicit entity list. |
| Light sources | Single/multiple entity inputs with different precedence | One list per scope. Button and main-icon legacy single source wins; background legacy list wins. Preserve existing effective source until changed. Main icon, background and button light defaults have different effects and remain separate. |
| Power | Explicit button light list overrides automatic discovery | Explain button fallback; use Manual for independent targets. |
| Main icon position | Same toggle in Design and Position | One toggle next to live preview. |
| Layout parameters | Gap/row height and honeycomb gap/columns mixed with global appearance | Show only for active layout. Responsive minimum only when responsive enabled. |
| Scaling | Global and local same wording | Global default and optional local override/inheritance. |
| Dialog timeout | Element default appeared zero even when inherited | Explicit override toggle, otherwise inherit. Power has no light sliders in its dialog, so hide inactive slider flags. |
| Element order | Up/down changed array order, not fixed geometry | Grip for pointer/touch and keyboard order. Fixed positions unchanged, auto placement follows order. X deletes, chevron expands settings. |
| Element value | Advanced value fields could be ineffective in icon/count/custom/other-entity modes | Only expose relevant fields; preserve stored YAML. |

No new runtime dependencies or HACS resources. Legacy YAML stays valid; reopening the editor alone does not rewrite it. Some settings deliberately remain independent (action entity, light defaults, main icon source, background source, element source); they are not duplicate configuration.
