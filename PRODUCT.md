# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + vanilla JavaScript (ES modules), Three.js for the 3D node, hand-written Canvas 2D charts, local fonts via @fontsource. Offline after `npm install`. Python + scikit-learn only for the offline Random Forest training script. Decided by the project brief (CLAUDE.md).

## Users

- **Primary viewer:** the course lecturer (and later Gemastik judges) watching a screen recording of the simulator at 1920 x 1080, possibly compressed. They do not touch the app; every label, number and state change must read on video.
- **Operator:** a member of Kelompok 18 driving the simulator live while recording, using mouse and keyboard shortcuts on a laptop (MSI Katana, QHD panel, browser sized to 1920 x 1080 for recording).

## Product Purpose

An interactive demo program that explains how a SILVAPYRO node works: what each component does, how two-depth soil temperature, peat moisture and CO tell a sub-surface peat ember apart from sun heat and passing smoke, and how the node's Random Forest, FHI and duty cycle react. Success: a viewer who has never seen the hardware understands, in about two minutes of video, why heat from below plus later CO means "bara", and why the AI beats a plain threshold on the same synthetic data.

## Positioning

SILVAPYRO senses from inside the peat (10 cm and 30 cm soil temperature, peat moisture) instead of only the air, classifies four classes (aman, kering rawan, gangguan non-bara, bara) with a Random Forest on the ESP32, and lets FHI drive both status and sleep interval. The simulator dramatizes exactly that mechanism: the direction of heat in a soil cutaway.

## Operating Context

Recorded demo for the Internet of Things course (Informatika, Universitas Diponegoro) and the Gemastik 2026 IoT category. The intended users of the real device are Masyarakat Peduli Api, village officials and BPBD, but they are not the audience of this simulator. Viewing happens on a laptop or projector, light ambient office/classroom conditions.

## Capabilities and Constraints

- Six scenarios, 3D node with click-to-zoom components, live sensor readings, node state machine, FHI breakdown, AI vs threshold, LoRa network, power, formulas, presentation mode (see docs/02).
- All user-facing text in Bahasa Indonesia, common technical terms in English. No em dash anywhere.
- No backend, no runtime network requests.
- Target 1920 x 1080 in Chrome at 60 fps; laptop widths 1366 to 2560 must not break.

## Brand Commitments

- Name is only "SILVAPYRO" (never "SILVAPYRO-AI").
- Visual character pinned by docs/06: light "buku catatan lapangan gambut" (field notebook of a peat researcher), warm paper, peat, moss, ember. Must not resemble the reference screenshot (dark navy and orange dashboard, "FireWall+", "SRI").
- No third-party logos (Telegram, Dryad), no photos from the internet.

## Evidence on Hand

- Component data, specs, pins, prices: `data/components.json` (from the team report).
- Scenario parameters: `data/scenarios.json`. Formulas and physics: `docs/04`.
- There is **no** physical prototype, no test-box data and no field data. Everything shown is synthetic and must be labeled as such; model metrics are measured on synthetic data only. Team member names are placeholders `[nama]` until provided.

## Product Principles

1. Honesty first: synthetic data is always labeled; assumptions are shown as assumptions.
2. The order of events is the story: heat from below, then the shallow sensor, then CO, then status escalation. Make that order visible.
3. Legible on video before beautiful on a monitor.
4. Explain every component in one sentence, then let the numbers prove it.

## Accessibility & Inclusion

Text contrast at least 4.5:1 on paper surfaces. Status never conveyed by color alone (text plus icon). Live numbers update at most 10 times per second. Every control reachable by keyboard with a visible focus ring.
