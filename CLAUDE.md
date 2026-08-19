# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The marketing, privacy and support site for the Shred iPhone app, served by GitHub Pages from
`main` at the repo root. Hand-written files — `index.html`, `privacy.html`, `support.html`,
`style.css`, `js/site.js` — plus generated screenshots in `shots/` and a vendored copy of GSAP in
`js/vendor/`. No build step, no framework, no CDN, no runtime dependency beyond the vendored
files. `.nojekyll` disables Jekyll processing; pushing to `main` publishes.

## Commands

```sh
python3 -m http.server 8000   # local preview
./tools/process-shots.py      # regenerate shots/ from the app's captures (needs Pillow)
```

There are no tests or linters. Verifying a change means loading the three pages at both widths
(narrow and >860px) and in both colour schemes.

## The app repo is the source of truth

The sibling checkout `../shred-ios` owns everything this site describes. Three couplings matter:

- **Privacy policy.** `privacy.html` and `Shred/Shred/Views/Settings/PrivacyPolicyView.swift` say
  the same thing in the same words. App Store Connect points at the web copy; the in-app copy is
  what a user reads offline. Editing one without the other puts the two out of step — always
  change both, and keep the "Last updated" date in sync.
- **Accent colour.** `--accent` in `style.css` is the app's copper, taken from
  `Shred/Shred/Design/Theme.swift`. Someone arriving from the App Store listing should recognise
  the product.
- **Screenshots.** Captured by `Shred/Tools/screenshots.sh --dark`, which drives the real app
  through a UI test against a fixed fixture. `tools/process-shots.py` only resizes and re-encodes.
  Nothing is retouched: if a number in a screenshot looks wrong, it is wrong in the app — fix it
  there and recapture, never in an image editor.

Claims on `index.html` and `support.html` (what syncs, what never leaves the phone, how the
calorie target is derived) are product claims. Check them against the app before writing new ones.

## Conventions

- **Screenshots** ship at two widths as WebP quality 82, referenced with `srcset` and explicit
  `width`/`height` so the page never reflows — 330/660 for the phone, 208/416 for the watch, whose
  2x is the native capture so nothing is upscaled. `WANTED` and `WATCH_WANTED` in
  `process-shots.py` pick which capture frames the site uses and what each is named on the web.
  Either half can be rebuilt alone (`--phone-only`, `--watch-only`), which matters because the two
  capture scripts run at different times and the phone's is the flaky one.
- **Watch captures** come from `Shred/Tools/watch-screenshots.sh`. The fuel page is deliberately
  not on the site: the fixture currently runs the day over its calorie target, so that frame is a
  red number and the word OVER.
- **Devices are drawn in CSS**, not photographed — `.phone` in the hero and `.watch` in the wrist
  row, both built as rail, black border, display. A render would be a few hundred kilobytes that
  fits one page width and one theme. The gallery deliberately keeps flat `.shot` frames; three
  drawn bezels in a row is chrome around chrome.
- **Motion is an enhancement, decided in JS.** `index.html` (only — the document pages stay
  static) loads vendored GSAP + ScrollTrigger and `js/site.js`, all deferred. Three rules keep it
  honest. Nothing is pre-hidden in CSS: every initial state is set from `site.js`, so no JS, a
  missing file, or an old browser all land on the complete static page. Reduced motion is checked
  in `site.js` via `gsap.matchMedia`, not the stylesheet — the CSS `prefers-reduced-motion` block
  kills CSS animations but cannot stop GSAP's inline styles, so the gate has to guard the tweens.
  And never tween `transform` on `.phone-body` or set the tilt as a matrix: the pose lives in the
  `--ry`/`--rx`/`--rz` custom properties (read from computed style so the breakpoint overrides in
  `style.css` stay the source of truth), and writing a transform directly would disconnect them
  permanently. GSAP is vendored, not CDN-loaded, so the page keeps making no third-party request —
  the privacy page's promises should hold for the site itself.
- **Never set horizontal padding with the `padding` shorthand on an element that also carries
  `.wrap`.** `.hero`, `.gallery` and `.doc` all do, at equal specificity and later in the file, and
  for a while they were silently zeroing `.wrap`'s inset — every page ran flush to the edge on a
  phone and nothing showed on a desktop, where `max-width` was doing the work instead. They use
  `padding-block` now.
- **Dark-only screenshots.** The app is a dark product and the frames read on either page ground.
  There is deliberately no light set.
- **Theming** is CSS custom properties on `:root` plus one `prefers-color-scheme: dark` block, with
  `color-scheme: light dark` and paired `theme-color` metas on every page. No toggle, no JS.
- **Type** is `system-ui` on purpose — SF on iPhone, the app's own face — so no webfont and no
  extra round trip on a page read over cellular.
- **Page structure.** Every page repeats the same `.site-head` / `.site-foot`, with
  `aria-current="page"` on the current nav link. `.wrap` centres, `.narrow` sets prose measure,
  `.doc` styles the policy and support pages. There are no partials, so a header or footer change
  is a three-file edit.
- **Prose voice** is plain, concrete and unhyped: no exclamation marks, no "revolutionary", no
  claim the app cannot back. Alt text describes what the screenshot actually shows, including the
  numbers on screen.
