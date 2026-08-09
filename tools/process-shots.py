#!/usr/bin/env python3
"""Turns the app's capture frames into web assets.

    ./tools/process-shots.py [source-directory]

Source defaults to `../shred-ios/Shred/build/screenshots`, which is what `Tools/screenshots.sh`
writes. Nothing here retouches the app's pixels: frames are resized and re-encoded, and that is
all. If a number in one of these looks wrong, it is wrong in the app.

Two widths per shot, because a 1320px-wide PNG is between one and three megabytes and this is a
page someone opens on a phone over cellular to read a privacy policy. WebP at quality 82 lands the
whole set under a few hundred kilobytes with no visible loss on flat UI, and every browser that
can run this page has supported it for years.

Only the dark frames are used. The app is a dark product and the screenshots read well against
either page theme; carrying a light set as well would double the assets to serve a case nobody
has asked for.
"""

import pathlib
import shutil
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = ROOT.parent / "shred-ios" / "Shred" / "build" / "screenshots"
OUT = ROOT / "shots"

# The frames the site actually shows, in the order it shows them, with the name each gets on the
# web. Anything else in the capture directory is left alone - the listing needs seven, the landing
# page is better with four.
WANTED = {
    "01-dashboard.png": "dashboard",
    "05-stats-trend.png": "trend",
    "06-goals.png": "goals",
    "07-calorie-explainer.png": "explainer",
}

# 1x and 2x for a column that renders around 320 CSS pixels wide.
WIDTHS = (330, 660)


def main() -> int:
    source = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_SOURCE
    if not source.is_dir():
        print(f"No capture directory at {source}", file=sys.stderr)
        return 1

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    total = 0
    for filename, stem in WANTED.items():
        frame = source / filename
        if not frame.is_file():
            print(f"  missing: {filename}", file=sys.stderr)
            continue

        image = Image.open(frame).convert("RGB")
        for width in WIDTHS:
            height = round(image.height * width / image.width)
            suffix = "" if width == WIDTHS[0] else f"@{width // WIDTHS[0]}x"
            target = OUT / f"{stem}{suffix}.webp"
            image.resize((width, height), Image.LANCZOS).save(
                target, "WEBP", quality=82, method=6
            )
            total += target.stat().st_size
            print(f"  {target.name:24s} {width:4d}px  {target.stat().st_size / 1024:6.0f} KB")

    print(f"\n{total / 1024:.0f} KB total in {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
