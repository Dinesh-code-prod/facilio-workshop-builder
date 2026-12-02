# Facilio design system: the values Delivery Studio follows (2 Dec 2026)

**Source:** the user's "Facilio UI Components Reference" (2 Dec 2026), read from the `@facilio/design-system` source (branch V2/prod, commit ac123e87). The user asked that every Studio screen follow it ("use this MD to update them"). The code is the last block of `src/masterds.css` ("Facilio design-system source values"), and `tests/ui/facilio-dsm-audit.mjs` checks every screen against it.

**Where the Studio still differs, on purpose:**
- **Button heights:** page buttons stay 36 px and all other buttons 32 px (user's A00 decision, 2 Dec 2026). The design system has 24, 32 and 40 px.
- **Text sizes:** the build still raises small text by about 1 px (`src/typescale.mjs`, user's 23 Nov 2026 rule), so 14 px shows as 15 px and 12 px as 13 px. `FWB_TYPE_SCALE=0` builds the exact sizes.
- **Projects home banner:** keeps its blue gradient (user, 24 Nov 2026).
- **Not taken:** Roboto Serif display styles (the product app does not load that font either), the dark theme (the Studio is light only).

## Type

| Token | Size / weight | Used for |
|---|---|---|
| headingMed20 | 20 / 500 | section titles on the projects home |
| headingMed16 | 16 / 500 | page, card and dialog titles |
| headingMed14 | 14 / 500 | buttons, table headers |
| bodyReg14 | 14 / 400 | body text (default) |
| captionMed12 / captionReg12 | 12 / 500, 12 / 400 | small buttons / tags |

Roboto everywhere; line height normal. Monospace areas use Roboto Mono.

## Colours (light theme)

- **Text:** main `#283648`, description `#384A62`, caption `#607796`, on blue `#EDF5FF`.
- **Primary:** `#0024D6`, hover `#2E65FF`, pressed `#001DAE`.
- **Backgrounds:** canvas `#FFFFFF`; midground `#FAFAFA` / `#F5F5F5` / `#EAE9E9`; selection `#F3F7FF`; modal blanket `#192432` at 70 %.
- **Borders:** `#EAE9E9`, `#DBDBDB`, `#A8AAAA`, `#555757`.
- **Semantic:** green `#29A01E`, orange `#D85903`, red `#B61919`. The Studio keeps its darker AA text pair for green and yellow (`--ds-ok`, `--ds-warn`).

## Spacing, corners, elevation

- **Spacing:** 2, 4, 8, 12, 16 inside components; 16, 24, 32, 40 between sections.
- **Corners:** 2, 4 (tags, segments), 8 (buttons, fields, dialogs), 12 (large cards, widgets), 40 (round).
- **Elevation:** low `0 2px 4px rgba(5,16,30,.10), 0 1px 2px rgba(5,16,30,.25)`; medium `0 8px 8px rgba(5,16,30,.08), 0 0 2px rgba(5,16,30,.05)`; high `0 16px 16px rgba(5,16,30,.14), 0 2px 4px rgba(5,16,30,.14)`.

## Components

| Component | Rule |
|---|---|
| **Button** | 8 px corners, no border, 14 / 500, background eases 0.3 s. Primary `#0024D6` with `#EDF5FF` text, hover `#2E65FF` plus the low shadow, pressed `#001DAE`. Secondary: a `#DBDBDB` hairline, ink text, hover `#F5F5F5`, pressed `#EAE9E9`, selected `#F3F7FF` with a blue border. Tertiary: text only, hover `#F5F5F5`. Danger (the design system has solid `#B61919`; the user asked for a softer red on 2 Dec 2026): `#FFF2F2` fill, `#F7CCCC` hairline, `#B61919` text; hover `#F7CCCC`, pressed `#F0A8A8`. Disabled: 40 % opacity. |
| **Field** | 8 px corners, `#DBDBDB` border, 14 px ink text, caption-grey placeholder. Hover `#555757`, focus `#0024D6`, error `#B61919`, disabled `#FAFAFA` at 60 %. 32 px (toolbars) or 40 px (forms). |
| **Tag** | 20 px high, 4 px corners, 12 / 400, a 1 px border; information, success, warning and danger tints. |
| **Tabs** | Panel tabs 44 px high; the open tab on `#F3F7FF` with a 2 px blue line under it. |
| **Segmented control** | `#FAFAFA` track with a `#DBDBDB` hairline, 4 px padding, 8 px corners, 8 px gap; segments 4 px; the chosen one white with the low shadow. |
| **Table** | Outer `#EAE9E9` hairline, 7 px corners. Header cells `#FAFAFA`, 14 / 500, 8 × 12 px. Rows 40 px, cells 8 × 12 px, a hairline under each. |
| **Dialog** | 8 px corners over the blanket. Header 16 / 500, 12 × 24 px, hairline under it. Footer buttons on the right. |
| **Toast** | `#FAFAFA`, 4 px corners, 16 px padding, a 4 px intent bar (blue, green, yellow or red), the high elevation. |
| **Drop zone** | Dashed 1 px `#A8AAAA`, 8 px corners; the border turns blue on hover or drag. |
| **Icons** | 16 px (12 px in small buttons), `currentColor`. |
