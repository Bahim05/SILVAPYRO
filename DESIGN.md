# DESIGN.md: SILVAPYRO simulator

Status: system v0 (Phase 0). It is the token source for `src/ui/styles/tokens.css` and must stay identical to it. After Phase 4 the impeccable documenter refreshes this file from the built UI.

Direction: **"buku catatan lapangan gambut"**, a peat researcher's field notebook that happens to be live. Pinned by `docs/06-desain-ui.md`. Mode: Operate (a working tool first, the world lends type, palette, density and one signature move). Light, because it is watched as a 1080p recording in lit offices and classrooms.

## Color

Strategy: earth tones from the user's reference palette (Blanket, Autumn Fern, Oak, Khaki Moss, Mushroom, Kimber), committed at region scale: an Autumn Fern header band, a Khaki Moss tab band, warm paper work areas, Autumn Fern as the one interactive accent. Status colors sit on top and only carry meaning. Revised 2026-12-05 at the user's request (replaces the first paper, moss and peat palette).

| Token                                            | Hex                         | Use                                                             |
| ------------------------------------------------ | --------------------------- | --------------------------------------------------------------- |
| `--paper`                                        | #F8F1E7                     | page ground, drawer panels, active tab                          |
| `--paper-2`                                      | #ECE3D4                     | side panels                                                     |
| `--paper-3`                                      | #E0D4C1                     | hover/pressed on paper-2                                        |
| `--blanket` / `--mushroom`                       | #F2E0CF / #D4C7B4           | reference swatches                                              |
| `--ink`                                          | #2D2D23                     | primary text, Kimber (12.4:1 on paper)                          |
| `--ink-2`                                        | #5E5A4A                     | secondary text (6.2:1 on paper, 5.4:1 on paper-2)               |
| `--line` / `--line-strong`                       | #D4C7B4 / #B8A88F           | hairlines / dashed placeholders, scrollbars                     |
| `--header-band`, `--on-header`, `--on-header-2`  | #854628, #F2E0CF, #F0D9B8   | header band and its text (5.6:1, 5.3:1)                         |
| `--khaki`, `--on-khaki`                          | #7C7458, #FFFFFF            | tab band only, and its text (4.7:1)                             |
| `--well`                                         | ink at 7%                   | recessed surface for empty areas                                |
| `--accent` / `--accent-tint`                     | #854628 / #EAD6C8           | Autumn Fern: selection, active item, focus ring, text selection |
| `--peat` / `--peat-dry` (`--oak`)                | #5A3A26 / #B48954           | wet / dry peat in 3D; Oak is fill only                          |
| `--aman` / `--aman-tint`                         | #556338 / #E1E3CF           | status Aman (5.1:1 on paper-2)                                  |
| `--siaga` / `--siaga-ink` / `--siaga-tint`       | #D99A2B / #86570F / #F3E1BC | status Siaga                                                    |
| `--darurat` / `--darurat-ink` / `--darurat-tint` | #C8402A / #A3311C / #F2D3C8 | status Darurat, ember                                           |
| `--water` / `--water-ink`                        | #3F7389 / #2F6178           | moisture, water table, LoRa                                     |
| `--ember-glow`                                   | #FF8A3D                     | ember glow in 3D only                                           |
| `--sky-top` / `--sky-bottom`                     | #ECE6DA / #F8F1E7           | 3D backdrop gradient                                            |
| `--litter`, `--grass`, `--fern`                  | #4B3B2B, #6F7A45, #8C8A5A   | 3D peat surface and low vegetation                              |
| `--metal`, `--steel`                             | #A39E90, #C9C5BA            | 3D pole and brackets, stainless stake and probes                |
| `--plastic`, `--shield-white`                    | #E3DED2, #F6F3EC            | 3D enclosure, radiation shield                                  |
| `--pcb`, `--solar-cell`, `--cable`               | #2F4A3C, #2F3A43, #3A3830   | 3D circuit boards, solar cells, cables                          |

Rules:

- Text in a status color uses the `*-ink` variant. Raw `--siaga` and `--darurat` are fills and strokes; text on a siaga fill is `--ink` (5.7:1); a darurat fill uses `--darurat-ink` with `--paper` text (6.2:1).
- Status is never color alone: always text plus icon.
- Autumn Fern is the header band and the only interactive accent; it is brown enough not to read as Darurat, and Darurat always carries its label and icon.

## Typography

One family, chosen for legibility under video compression (distinct letterforms for I l 1, 0 O): **Atkinson Hyperlegible Next** for all UI text, **Atkinson Hyperlegible Mono** for every measured number and for specimen labels. Self-hosted via `@fontsource-variable` (no network at runtime). Replaces the brief's suggested Space Grotesk / Inter / JetBrains Mono, as allowed by the user (decision L).

| Token      | Size  | Use                                   |
| ---------- | ----- | ------------------------------------- |
| `--fs-xs`  | 12 px | smallest annotations only             |
| `--fs-sm`  | 13 px | secondary text, specimen labels, tabs |
| `--fs-md`  | 15 px | body (root size)                      |
| `--fs-lg`  | 18 px | wordmark, panel titles, stamp time    |
| `--fs-xl`  | 22 px | live numbers                          |
| `--fs-2xl` | 28 px | headline number (FHI)                 |

- Fixed rem scale, ratio about 1.2. Presentation mode raises the root from 15 px to 18 px, so everything scales together.
- `.num`: mono with `tabular-nums slashed-zero`, so digits do not jitter while live values update.
- `.specimen`: mono, 13 px, weight 560, tracking 0.12em, uppercase, `--ink-2`. It is the panel heading itself, never an eyebrow above another heading.

## Space, shape, depth, motion

- Spacing scale 4 px: 4, 8, 12, 16, 20, 24, 32.
- Radius 10 px (cards, panels), 6 px (small controls), 4 px (tags, keycaps). No pills.
- Borders 1 px `--line`. Shadows soft and peat-tinted (`--shadow-1`, `--shadow-2`), always offset with blur.
- Focus ring: 2 px paper gap plus 2 px Autumn Fern.
- Motion 150 to 220 ms with exponential ease-out; camera tween 1 s (easeInOutCubic). Motion only conveys state. Reduced motion honored.

## Layout (1920 x 1080)

Header 52 px (Autumn Fern band) / left 260 px components / center 3D stage / right 360 px scenarios and status, running the full height of the window / bottom drawer 260 px under the left and centre columns, with a 40 px tab strip (collapsible to the strip). The 3D picture is shifted right by 10 % of the stage (projection view offset) because the left of the stage carries the overlays. Presentation mode (key `P`) raises the root size to 18 px, hides the left column (key `C` brings it back), widens the right column to 420 px and drops the scenario tiles, the model metrics table and the shortcut hint. Minimum frame width 1280 px.

## Components (Phase 4)

- **Header band (Autumn Fern):** wordmark, then the qualifier set as part of the title: a hairline rule, "Simulasi" in `--on-header-2` with a dotted underline and an info icon. Hover, focus or click shows the note explaining the synthetic data below it. No pill or badge. Simulation clock on the right as an ink date stamp (double rule, tilted -1.5 deg, mono). No team line in the header.
- **Side panels:** plain `--paper-2`, no grid pattern. Sections separated by hairlines, each titled by a specimen label.
- **Tabs:** text tabs on the Khaki Moss band; the active tab is a paper divider tab (top radius 6 px) joined to the drawer below it; arrow keys move between tabs.
- **Empty areas / placeholders:** a recessed `--well` surface with radius, no border and never a dashed outline, saying what will live there.
- **Component list:** grouped rows (specimen group titles), a one-line hint under the title, live reading at the right in mono; the ESP32 row shows the node status in the status style with its icon; a saturated DS18B20 gets a "jenuh" mark.
- **Stage field note (top left):** paper card with the scenario key as an outlined keycap, the story in body size and ink, then "Terakhir" (moment just passed) and a quieter "Berikutnya" line. Moments are named "Momen N" in words, so the filled squares stay unique to the timeline.
- **Inspector card:** below the field note, fades and slides 8 px in; live cells on `--paper-2`, facts as a two-column list. Only the component name is announced to screen readers.
- **Stage toolbar (bottom right):** "Buka enklosur" slider and "Lihat utuh" with an `Esc` keycap; under it a one-line shortcut hint with keycaps (hidden when presenting).
- **3D status tags:** paper notebook tags beside the enclosure (status with icon, "Baseline beku" neutral, "Buzzer aktif"); hidden before the first reading and while a part is inspected. The label layer sits below the HTML overlays.
- **Depth ruler labels:** "30 cm · T30 41,4 °C": depth, sensor and live reading on the borehole tape.
- **Scenario panel:** 2 x 3 tiles with keycaps (active: outlined in Autumn Fern), primary play, reset, speed segmented radiogroup (arrow keys), timeline with day ruler, numbered moment marks on stems (staggered when close), an ink playhead, click-to-seek on the track.
- **FHI status:** one borehole gauge: zone tints behind, the column filled to FHI with the three contributions stacked from the bottom (peat, oak, khaki = w1·P_bara, w2·PDI, w3·skor ΔT) and an ink level line; status text with icon, FHI at 28 px, reporting interval, flags; legend numbers rounded so they add up to the FHI shown.
- **AI vs threshold:** hidden-truth line, then one row per method (verdict plus judgement). The row that is wrong right now is tinted (false alarm `--darurat-tint`, not yet detected `--siaga-tint`); false alarms since the start as two 22 px counts; metrics table in a details element labelled "data uji sintetis".
- **Charts:** Canvas 2D, text sizes from `--fs-xs` / `--fs-sm` scaled with the root size; borehole-ruler y axis, no grid; x window at least 6 h, growing to the whole scenario; series told apart by weight, tone and end labels (no dashes; T10 neutral ink-2, T30 ink, TC khaki with an ink-2 label); threshold labels on a paper halo; FHI chart has its zone bands and 0,3 / 0,6 written on the ruler. Readouts name each value (T10, T30, TC).
- **Tab band honesty mark:** "Semua grafik dari data sintetis simulator" in `--on-khaki` at the right of the band.
- **Header run state:** speed (for example "600×") or "DIJEDA" beside the date stamp; a quiet underlined "Tentang" link before it.
- **Chart data bar:** small segmented control above the charts (Setelah EMA, Data mentah, Nilai fisik) with a one-line note saying what is shown.
- **Network tab:** a wide sketch map on `--paper-2` (not a real map): canal as a thick `--water` stroke, gateway as a small house, nodes as status-ringed dots, the gateway's direct range as a faint water circle, routes as ink hairlines, packets as status-colored dots that move along the route (one per node in flight). Beside it the last packet as a two-column field list with "#seq ; bytes ; kind" and the forwarding chain, then the feed: chat-style bubbles tinted by status (Siaga amber, Darurat red), bot name and simulated time, no messenger branding.
- **Power tab:** battery percent at 28 px over a drawn cell (outline with terminal nub, Aman fill), mAh and days without sun; table of average current per status with the current status row in `--accent-tint`; formula (6) with the report's values; solar state and a battery-share line chart over the scenario.
- **ESP32 pin diagram:** in the inspector, the DevKit's two header rows on an ink board; the component's pins filled amber, pins used by other parts outlined, free pins faint. The ESP32 card fills all used pins and adds a GPIO legend.
- **About overlay:** native `<dialog>` paper sheet over a dimmed app, two columns (problem, solution, novelty | team with `[nama]` placeholders, disclaimer on `--paper-2`).
- **Auto tour:** toolbar button and key `T`; any click or key hands control back.

## Signature move

The borehole-log depth ruler: a tick ruler with 0, 10, 30, 40 cm marks carrying the live readings on the soil cutaway, the vertical FHI gauge (filled with its contributions) and the chart y axes, together with the date-stamp clock.

## Anti-references

Not the reference screenshot: no dark navy ground, no orange-on-navy, no "FireWall+", no "SRI". No glass, no gradient text, no glowing neon edges, no third-party logos.
