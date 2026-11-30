# RedactFirst Material 3 Expressive — D0 research

Research date: 2026-12-01. This phase records current official guidance and implementation decisions. No app styling or behavior has been changed.

## Confirmed guidance

### Color roles and tonal palettes

Material 3 defines 26 standard color roles grouped as primary, secondary, tertiary, error, surface, and outline. Roles describe usage, not just hues: accent roles express emphasis; container roles are fills; matching `on-*` roles are for content placed on those fills. The surface family includes five container levels, with dim and bright add-ons. Keep role assignments consistent across breakpoints. The color system maps tones from tonal palettes into roles and pairs colors to support accessible contrast. [Color roles](https://m3.material.io/styles/color/the-color-system)

Decision: use the selected seed `#1F6F8B`, static light/dark CSS variables, and no runtime palette generator. `@material/material-color-utilities` is not approved and will not be added. Semantic status roles and category pairs must be derived from the selected palette and checked against the project’s WCAG AA requirement; their actual values belong in D1, not in these research notes.

### Shape scale and shape morphing

The current AndroidX Material 3 `ShapeTokens.kt` source confirms this corner scale: none `0`, extra-small `4`, small `8`, medium `12`, large `16`, large-increased `20`, extra-large `28`, extra-large-increased `32`, extra-extra-large `48`, and full/circle. The user-provided scale matches these values; CSS may represent full with a pill radius. [AndroidX shape tokens](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeTokens.kt)

The official M3 site describes an expanded expressive shape library of 35 shapes and built-in shape morph motion. The numeric corner scale and shape library are separate ideas: CSS corner-radius transitions can change corner size, but exact M3 shape-path morphing guidance for the Web is **UNCONFIRMED**. [M3 overview](https://m3.material.io/)

### Typography and variable fonts

The type system has five roles—display, headline, title, body, and label—with large, medium, and small styles: 15 baseline styles. M3 Expressive adds 15 emphasized companions. Emphasis is a hierarchy tool; longer body copy should remain comfortable to read. Roboto Flex supports expressive variation axes, but the official guide says it is not itself part of the M3 type scale. The official platform matrix lists Web typography as available and Web Expressive typography as unavailable. [Typography overview](https://m3.material.io/styles/typography/overview), [applying type](https://m3.material.io/styles/typography/applying-type)

Decision: use the approved bundled `@fontsource-variable/roboto-flex` package for the UI typeface, subject to checking the exact version and license before installing. Use a bundled monospace font for the redacted payload; `@fontsource-variable/roboto-mono` is the proposed candidate and its exact package metadata will be checked before D1. No Google Fonts runtime request will be added.

### Motion physics

M3 Expressive defines expressive and standard spring schemes. Each has fast, default, and slow spatial and effects tokens. Spatial springs are for movement, size, rotation, and corners; they can overshoot. Effects springs are for properties such as color and opacity and should not overshoot. Fast is for small components, default for most movement, and slow for larger/full-screen motion. The official docs say Web is compatible with Compose springs, but Web does not have first-party expressive component parity. [Motion overview](https://m3.material.io/styles/motion), [motion model](https://m3.material.io/styles/motion/overview/how-it-works)

AndroidX’s current expressive token source confirms these spring parameters (stiffness, damping ratio):

| Speed   | Spatial      | Effects       |
| ------- | ------------ | ------------- |
| Fast    | `800`, `0.6` | `3800`, `1.0` |
| Default | `380`, `0.8` | `1600`, `1.0` |
| Slow    | `200`, `0.8` | `800`, `1.0`  |

The project will use the approved CSS `linear()` approximations based on these values. The official docs do not publish fixed CSS durations or a CSS `linear()` conversion table; an exact web curve and duration are therefore **UNCONFIRMED**. D5 must document its derived approximation and keep every user-triggered transition under 500 ms as requested. Reduced motion uses instant state changes or a simple fade, never a spring/shape morph. [AndroidX expressive motion tokens](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt)

### Containment and layout

M3 canonical layouts include feed, list-detail, and supporting-pane patterns. Supporting pane places the primary content in roughly two-thirds of the available width and supporting content in the remainder. Keep the major surface roles stable across breakpoints. For desktop, avoid stretching controls to fill very wide panes; navigation rails and side sheets suit medium-and-larger windows. [Canonical layouts](https://m3.material.io/foundations/layout/canonical-examples/overview), [desktop guidance](https://m3.material.io/foundations/desktop/components)

Decision: use the supporting-pane pattern for the review step, keeping the exact “Will be sent” payload highly legible and the consent gate prominent. Use the prompt’s window classes: compact `<600`, medium `600–839`, expanded `840–1199`, large `1200–1599`, extra-large `1600+`. On compact widths, stack the panes and switch between their views as specified.

## M3 Expressive component inventory and implementation decisions

The official site currently shows **14** new or updated components on its homepage, while its Get Started page says **15**. That count discrepancy is **UNCONFIRMED**. Individual official pages also report Web Expressive as unavailable for some component families (for example app bars, lists, and typography). Material Web’s official repository says it is in maintenance mode; its 2.5.0 release includes some `labs` expressive utilities, but that is not a complete, stable M3 Expressive React component set. [M3 homepage](https://m3.material.io/), [Get Started](https://m3.material.io/get-started), [app bar platform matrix](https://m3.material.io/components/app-bars/), [list platform matrix](https://m3.material.io/components/lists/overview), [Material Web status](https://github.com/material-components/material-web), [2.5.0 release](https://github.com/material-components/material-web/releases/tag/v2.5.0)

Decision: do not add `@material/web`. Build small React primitives with CSS tokens and native HTML semantics under `src/ui/m3/`; this keeps React integration direct, avoids a partial/maintenance-mode library, and allows the consent/privacy constraints to remain explicit. The approved Material Symbols font package is `material-symbols` (proposed current version `0.49.0`, zero dependencies, Apache-2.0); import only its rounded self-hosted style. [Material Symbols guide](https://developers.google.com/fonts/docs/material_symbols), [npm package](https://www.npmjs.com/package/material-symbols)

| Component or pattern                                                         | M3 Expressive guidance/status                                                                            | RedactFirst decision                                                                                                 |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Filled, tonal, outlined, elevated, and text buttons; size and shape variants | Expressive button updates exist; no complete official Web Expressive implementation confirmed            | Build token-driven React button variants; use native `<button>` and visible focus                                    |
| Icon buttons                                                                 | Expressive updates exist; official Web expressive coverage is partial                                    | Build token-driven variants with 48 px targets and bundled Material Symbols                                          |
| Button groups / connected button groups / segmented control                  | Shape-shifting related buttons are a named Expressive update                                             | Build single- and multi-select groups; use roving keyboard focus and ARIA state                                      |
| Split button                                                                 | Official overview names it as a new related-action menu pattern                                          | Skip for approval: there is no useful secondary approval action, and adding one could blur consent                   |
| FAB / Extended FAB / FAB menu                                                | Expressive FAB/menu patterns exist; Web parity not confirmed                                             | Skip FAB menu: manual redaction and clear-session actions are contextual/page actions, not a floating action cluster |
| Assist, filter, input, and suggestion chips                                  | M3 chip family; full Web Expressive parity not confirmed                                                 | Build chips with text and icon/state cues; preserve visible category labels                                          |
| Switch, checkbox, radio                                                      | Existing native control semantics are important for the review toggles and consent gate                  | Build styled wrappers around native inputs; preserve keyboard/screen-reader behavior and 48 px targets               |
| Elevated, filled, and outlined cards                                         | M3 surface/container roles; Web Expressive parity not confirmed                                          | Build CSS card variants and expressive corners from tokens                                                           |
| Dialog, snackbar, tooltip, menu, banner                                      | Existing M3 interaction patterns; Web Expressive support varies by component                             | Build focused React primitives; use native `<dialog>` where suitable, preserving Escape/focus behavior               |
| Linear and circular progress; wavy progress; loading indicator               | Expressive progress includes waveforms; loading can use the expressive shape library                     | Build CSS/SVG progress primitives; make reduced-motion state static with status text                                 |
| Slider                                                                       | M3 component exists; this app has no threshold adjustment UI                                             | Skip unless a later requirement introduces a user-facing threshold                                                   |
| Floating and docked toolbar                                                  | Official M3 overview identifies toolbars as a new expressive component                                   | Build a compact review selection toolbar and responsive result action toolbar                                        |
| Navigation rail / stepper navigation                                         | Navigation is a core adaptive layout pattern; Web Expressive parity is incomplete                        | Restyle the existing stepper; do not change which steps unlock or their behavior                                     |
| Divider, list, and list item                                                 | M3 list patterns exist; official list page marks Web Expressive unavailable                              | Build light separators and result section rows with CSS tokens                                                       |
| Filled/outlined text field and multi-line text area                          | M3 text fields have standard Web implementations; full Expressive typography/layout parity not confirmed | Keep existing input behavior and restyle native input/textarea using tokens                                          |
| Material Symbols icon wrapper                                                | Google documents variable `FILL`, `wght`, `GRAD`, and `opsz` axes and self-hosting                       | Build a small typed wrapper using only the icons this app needs                                                      |

## Decisions captured for D1+

- Seed: `#1F6F8B`.
- Dynamic color generation: CSS tokens only; do not install `@material/material-color-utilities`.
- Typography/icons: bundled Roboto Flex Variable `5.3.0`, Roboto Mono Variable `5.3.0`, and Material Symbols `0.49.0`; use self-hosted files only. Latin font subsets are imported directly; the rounded symbol font package is used as shipped.
- M3 Expressive Web component coverage is partial. Custom React/CSS primitives are the implementation plan.
- Do not alter behavior, privacy rules, or any files in `src/ai`, `src/detect`, `src/redact`, `src/state`, or `src/log`.
- The consent gate remains the strongest review-step surface. Every detection category will have both its tonal color and a non-color cue plus readable label.

## Unconfirmed research notes

1. **Official expressive inventory count:** M3’s homepage says 14 new/updated components; Get Started says 15. The project follows the prompt’s explicit component inventory.
2. **Web shape morph and motion parity:** official guidance confirms Android/Compose token values and says Web is compatible with Compose springs, but does not provide the exact CSS curve/duration or Web path-morph values in the pages reviewed. The CSS motion values below are documented approximations, not native parity claims.
3. **Palette generation:** the approved CSS-only choice excludes the official dynamic color utility. The seed is used for the primary role; companion/static role values are authored in `src/theme/tokens.css` and checked for contrast. They are not presented as output from the official HCT generator.

## D1 token implementation

- Seed: `#1F6F8B`; color roles, containers, error and semantic colors have light and dark values in `src/theme/tokens.css`. Semantic success, warning, and info roles use separate meaning-specific hues and paired container/on-container roles.
- Nine distinct detection pairs follow the nine listed groups: NAME, EMAIL, PHONE, ADDRESS, URL, ID_NUMBER, CARD, DOB/POSTAL, and ORG/OTHER. DOB and POSTAL share one tonal pair; ORG and OTHER share one pair. Each category has an underline style/thickness cue as well as the category label.
- Shape scale matches the prompt's confirmed AndroidX values. Component selected/unselected shape variables are defined centrally.
- The 15 type roles and 15 emphasized role aliases are tokens. Roboto Flex and Roboto Mono are self-hosted Latin variable font subsets. The Material Symbols Rounded package is bundled with no CDN request.
- Spatial motion tokens are CSS timing approximations derived from the confirmed spring stiffness/damping table. Fast/default/slow durations are 220/340/460 ms; effects are 100/180/260 ms. These durations and curves are project approximations because official M3 does not publish a CSS conversion.
- Theme defaults to system preference. The Auto/Light/Dark control changes only in-memory React state.
- Development token preview route: `/theme-preview`.

## D5 motion inventory

| Element                 | Trigger           | Token                       | Reduced-motion fallback    |
| ----------------------- | ----------------- | --------------------------- | -------------------------- |
| Filled button           | Press             | spatial fast                | Instant                    |
| Category highlight      | Toggle            | effects fast (color)        | Instant; underline remains |
| Step screen sections    | Step change/mount | spatial default             | Simple short fade          |
| Hero decoration         | Ambient           | 12 s illustrative morph     | Disabled                   |
| Loading dots            | Async wait        | 800 ms opacity/scale loop   | Static status text         |
| Snackbar                | Copy success      | spatial default             | Instant                    |
| Consent approval/revoke | Approval state    | Same card/button transition | Instant                    |
| Model/status/banner     | Status update     | effects default             | Instant                    |
| Privacy sheet           | Open/close        | effects default             | Instant                    |

CSS spring curves and durations are approximations; no claim of exact Compose physics is made. No streaming response animation is used because the current task API returns a completed response rather than a stream.

## D6 accessibility checks

- `npm run check:contrast` reads the shipped token file and fails when listed text/container pairs are below 4.5:1 in either theme.
- All interactive buttons and checkboxes use native semantics; focus rings are visible; category highlights expose category, source, and state in their accessible label and keyboard toggle with Enter/Space.
- Reduced-motion and forced-colors CSS rules are present. Responsive CSS uses 599/839 breakpoints for compact/medium and supporting-pane layouts above 840 px.
- Axe and Lighthouse were not added/run: axe requires an unapproved dependency and Lighthouse needs a desktop browser profile/viewport outside this check. See `docs/a11y.md` for scope and remaining manual checks.

### Sources checked

- [Material 3 home](https://m3.material.io/)
- [M3 Expressive Get Started](https://m3.material.io/get-started)
- [Color roles](https://m3.material.io/styles/color/the-color-system)
- [Shape guidance](https://m3.material.io/styles/shape) and [AndroidX shape tokens](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ShapeTokens.kt)
- [Typography overview](https://m3.material.io/styles/typography/overview) and [applying type](https://m3.material.io/styles/typography/applying-type)
- [Motion overview](https://m3.material.io/styles/motion), [motion model](https://m3.material.io/styles/motion/overview/how-it-works), and [AndroidX expressive motion tokens](https://github.com/androidx/androidx/blob/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/tokens/ExpressiveMotionTokens.kt)
- [Canonical layouts](https://m3.material.io/foundations/layout/canonical-examples/overview), [desktop guidance](https://m3.material.io/foundations/desktop/components)
- [App bars](https://m3.material.io/components/app-bars/), [lists](https://m3.material.io/components/lists/overview)
- [Material Web repository/status](https://github.com/material-components/material-web), [roadmap](https://github.com/material-components/material-web/blob/main/docs/roadmap.md), [2.5.0 release](https://github.com/material-components/material-web/releases/tag/v2.5.0)
- [Roboto Flex package](https://www.npmjs.com/package/%40fontsource-variable/roboto-flex), [Material Symbols guide](https://developers.google.com/fonts/docs/material_symbols), [Material Symbols package](https://www.npmjs.com/package/material-symbols)
