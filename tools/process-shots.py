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

import argparse
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = ROOT.parent / "shred-ios" / "Shred" / "build" / "screenshots"
DEFAULT_WATCH_SOURCE = ROOT.parent / "shred-ios" / "Shred" / "build" / "watch-screenshots"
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

# The wrist, from `Shred/Tools/watch-screenshots.sh`.
#
# The fuel page is deliberately not here. It is the best of the four on a watch face and the worst
# on a landing page: the fixture currently runs the day over its calorie target, so that frame is
# a red number and the word OVER. It belongs back on the site the moment the fixture's meals are
# back under its budget - see `ScreenshotSeed.Plan`, whose own comment still describes the day it
# was written to show.
WATCH_WANTED = {
    "02-water.png": "watch-water",
    "03-log.png": "watch-log",
    "04-progress.png": "watch-progress",
}

# 1x and 2x for a column that renders around 320 CSS pixels wide.
WIDTHS = (330, 660)

# The watch frames are 416px wide at source, so 2x is the native capture and nothing is ever
# upscaled. 208 CSS pixels is about what a watch renders at beside a phone without the two
# competing.
WATCH_WIDTHS = (208, 416)


def render(source: pathlib.Path, wanted: dict[str, str], widths: tuple[int, int]) -> int:
    """Writes both widths of every wanted frame. Returns bytes written."""
    total = 0
    for filename, stem in wanted.items():
        frame = source / filename
        if not frame.is_file():
            print(f"  missing: {filename}", file=sys.stderr)
            continue

        image = Image.open(frame).convert("RGB")
        for width in widths:
            height = round(image.height * width / image.width)
            suffix = "" if width == widths[0] else f"@{width // widths[0]}x"
            target = OUT / f"{stem}{suffix}.webp"
            image.resize((width, height), Image.LANCZOS).save(
                target, "WEBP", quality=82, method=6
            )
            total += target.stat().st_size
            print(f"  {target.name:24s} {width:4d}px  {target.stat().st_size / 1024:6.0f} KB")
    return total


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=pathlib.Path, default=DEFAULT_SOURCE)
    parser.add_argument("--watch-source", type=pathlib.Path, default=DEFAULT_WATCH_SOURCE)
    # Each half can be rebuilt on its own. The two capture scripts run at different times and the
    # phone's is the flaky one, so a watch refresh must not depend on it - and, more to the point,
    # this used to delete `shots/` wholesale, which meant regenerating either set silently threw
    # away whichever set had not been recaptured that day.
    parser.add_argument("--phone-only", action="store_true")
    parser.add_argument("--watch-only", action="store_true")
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)

    total = 0
    if not args.watch_only:
        if not args.source.is_dir():
            print(f"No capture directory at {args.source}", file=sys.stderr)
            return 1
        total += render(args.source, WANTED, WIDTHS)

    if not args.phone_only:
        if not args.watch_source.is_dir():
            print(f"No watch capture directory at {args.watch_source}", file=sys.stderr)
            return 1
        total += render(args.watch_source, WATCH_WANTED, WATCH_WIDTHS)

    print(f"\n{total / 1024:.0f} KB written to {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
