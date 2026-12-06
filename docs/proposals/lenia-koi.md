# Proposal: Living Reef — Lenia with a koi

Status: proposed design; no renderer or profile changes implemented.

## Goal

Evolve the Reef Relief section of the GitHub profile into a quiet artificial-life habitat: blue-white Lenia organisms drift through dark water while one recognizable koi swims among them. Keep contribution history useful and inspectable. The scene should feel alive without turning into a crowded dashboard.

The existing ASCII pond remains a separate piece during evaluation. Review the combined profile before deciding whether keeping both aquatic scenes feels repetitive.

## Visual direction

- Almost-black water, fine blue-white organisms, restrained bloom, and generous empty space.
- One ivory koi with a few muted orange-gold markings. A tapered body, paired fins, and an articulated tail must read clearly at mobile size.
- Lenia organisms provide soft, cellular movement around the fish; avoid a generic particle cloud or a neon grid.
- The koi follows varied paths, pauses, and occasionally changes direction. No fixed orbit, synchronized circling, or straight-line bouncing.
- Dark and light exports share the same scene geometry. Light mode uses pale water and darker organism outlines rather than washed-out glow.
- Keep contribution labels and controls outside the artwork.

## What is actually Lenia?

Use a continuous cellular automaton for the habitat, starting with a known stable Lenia organism and parameters. For a single channel, the model is:

`U = K * A`
`A_next = clamp(A + dt * G(U), 0, 1)`

Here A is the cell-density field, K is a normalized neighborhood kernel, and G is the growth function. Record the chosen kernel, growth parameters, time step, seed, and provenance so the simulation can be reproduced.

The koi is a separate articulated agent rendered over the habitat. Do not claim that a realistic koi spontaneously emerged from Lenia. Hand-shaped fish graphics and steering are deliberate design choices.

First establish stable autonomous Lenia motion. Fish wakes, pointer disturbances, and contribution seeding are experimental couplings: they can destroy organisms or cause uncontrolled growth. Add them only after testing recovery and keep a reset to the stable state.

## Interaction design

| Input | Proposed response |
| --- | --- |
| Pointer movement / finger drag | Make a subtle local water disturbance; the koi gently avoids a nearby pointer. Keep this separate from the Lenia update initially. |
| Tap / click | Place a temporary food marker. The koi approaches, consumes it, then resumes wandering. Limit active markers. |
| Select a contribution date | Reveal its date, indexed public commit count, and repository links in an HTML detail panel. A small habitat highlight may accompany selection. |
| Pause / resume | Freeze or resume both organism simulation and fish movement. |
| Reset | Restore the recorded seed, parameters, and fish state. |
| Reduced-motion preference | Start paused with an explicit play button. Preserve all data inspection controls. |

All essential controls need keyboard access, visible focus, and descriptive labels. Touch interaction must leave a clear way to scroll the page.

## Contribution mapping

Reuse the existing public-commit snapshot contract in `docs/commits/snapshot.js` after verifying its actual schema during implementation. The current renderer reads `asOf` and `days[date][repository]` and offers 90-day and one-year ranges.

Use commit counts to place a bounded set of initial habitat seeds, with deterministic placement from dates. Keep stable simulation parameters fixed initially; do not alter growth parameters for every commit. A selected day remains an exact HTML data view even though the living habitat is an artistic encoding rather than a literal day-by-day chart.

Retain the existing wording about indexed public commits, UTC dates, and snapshot freshness. Do not relabel this as all GitHub contributions or fabricate activity. Empty data should produce a sparse habitat and an accurate empty state.

## GitHub delivery

GitHub README content cannot host the JavaScript simulation. Deliver two coordinated experiences:

1. An embedded GIF preview for the profile, with dark/light variants using the existing `picture` pattern. Show the animation directly in the README.
2. A clickable preview opening a GitHub Pages scene for pointer, touch, keyboard, and live simulation.

The proposal does not change the existing README or deploy a page. During implementation, build an isolated candidate at `docs/lenia-koi/` before replacing the existing reef. Reuse data, not the current column geometry. Leave the current renderer and assets available for rollback.

For reduced motion, provide a still on the interactive page. README GIFs cannot reliably honor a visitor's reduced-motion setting; record that limitation and include a nearby still-image link if animated GIFs are chosen.

## Implementation sequence

1. Build a deterministic Lenia reference simulation and verify a stable organism over a sustained run. Evaluate direct convolution at a small grid first; benchmark before choosing FFT or GPU acceleration.
2. Add one articulated koi with bounded turn rate, body-following tail motion, edge avoidance, and seeded wandering.
3. Compose the habitat, fish, water, and contribution selection. Keep simulation state separate from rendering and UI.
4. Add bounded food markers, pause/reset, touch handling, keyboard controls, theme support, and reduced-motion behavior.
5. Render representative dark/light previews from a recorded seed. Publish candidate assets only after checking visual quality and file size.
6. Review the candidate in the real GitHub README at desktop and mobile widths, then make a separate decision about replacing Reef Relief.

A short capture of autonomous Lenia is not necessarily a seamless loop. Prefer an honestly non-looping preview with a gentle fade reset, or explicitly design and disclose a crossfade. Do not promise a mathematically seamless simulation loop.

## Acceptance criteria

- Real Lenia state evolves independently of the koi; pause and reset are deterministic.
- One koi remains recognizable at a 360 px viewport, with clear tail articulation and no persistent circular orbit.
- Interaction does not permanently wipe out the habitat; experimental perturbations have bounded strength and a recovery path.
- Date selection displays the actual snapshot values and safe repository links.
- The scene works without API access using the checked-in snapshot and displays its age.
- Keyboard users can inspect dates and operate every essential control.
- Reduced-motion users start with a still; a non-canvas data view remains usable.
- Benchmark on a representative phone and desktop. Target 30 fps on the phone with an adaptive simulation grid and capped pixel ratio; measure before claiming success.
- Stop animation work while the page is hidden. Limit simulation catch-up after returning.
- Check both light/dark previews on GitHub, their download sizes, and mobile legibility before switching the profile.

## References and attribution

- [Bert Wang-Chak Chan's Lenia repository](https://github.com/Chakazul/Lenia)
- [Interactive Lenia reference](https://chakazul.github.io/Lenia/JavaScript/Lenia.html)
- [Lenia: Biology of Artificial Life](https://arxiv.org/abs/1812.05433)
- [GitHub markup processing and sanitization](https://github.com/github/markup)

Lenia's upstream repository identifies an MIT license. Preserve applicable notices if copying code or pattern data, and record each borrowed asset or parameter set. Credit the artificial-life model separately from the original koi artwork and steering implementation.

## Validation of this proposal

Read the current profile README and the existing interactive reef HTML/JavaScript to check placement, controls, snapshot use, and delivery constraints. This change adds a design document only; no simulation, runtime performance, or visual acceptance criteria have been tested yet.
