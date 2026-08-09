# Shred — site

The landing page, privacy policy and support page for the Shred iPhone app, served by GitHub Pages.

The privacy policy here is the one App Store Connect points at. It must stay in step with
`Shred/Shred/Views/Settings/PrivacyPolicyView.swift` in the app repo — the two say the same thing
in the same words, and the in-app copy is what a user reads offline.

## Screenshots

Not hand-made. `tools/process-shots.py` resizes and re-encodes the frames produced by
`Tools/screenshots.sh` in the app repo, which drives the real app through a UI test against a
fixed fixture. Nothing is retouched: if a number in one of these looks wrong, it is wrong in
the app.

    ../shred-ios/Shred/Tools/screenshots.sh --dark   # capture
    ./tools/process-shots.py                         # 330px and 660px WebP into shots/

## Local preview

    python3 -m http.server 8000
