"""Record a ~90-second demo of genuine gameplay with Playwright.

Plays the live build the way docs/SUBMISSION.md's demo script describes: a
blocked clue, a vague clue Bobo misreads, a better clue that turns him around,
quick rounds, then the report card. Bobo's guesses are whatever the server's
listener really says, so point it at a build with the real listener for the
submission video.

    pip install playwright
    python scripts/record_demo.py https://your-say-less-url --out demo.webm
    python scripts/record_demo.py http://localhost:8000 --browser msedge

Add narration afterwards; the recording is silent.
"""

from __future__ import annotations

import argparse
import json
import shutil
import tempfile
import time
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

CLUES = json.loads((Path(__file__).with_name("demo_clues.json")).read_text(encoding="utf-8"))
TYPE_DELAY_MS = 22


def pause(seconds: float) -> None:
    time.sleep(seconds)


def wait_for_bobo(page: Page) -> None:
    """Wait until the request finished: Bobo's guess or an error message is showing."""
    page.wait_for_function(
        "() => !document.querySelector('.drawing em')?.textContent.includes('Thinking')",
        timeout=30_000,
    )


def round_over(page: Page) -> bool:
    return page.get_by_role("button", name="Next word").or_(page.get_by_role("button", name="See report")).is_visible()


def send(page: Page, text: str, read_s: float) -> None:
    field = page.get_by_role("textbox", name="Your clue")
    field.click()
    field.fill("")
    field.press_sequentially(text, delay=TYPE_DELAY_MS)
    pause(0.3)
    field.press("Enter")
    wait_for_bobo(page)
    pause(read_s)


def play(page: Page, url: str) -> None:
    page.goto(url, wait_until="networkidle")
    pause(3)  # start screen
    live = page.get_by_role("button", name="Use live API")
    (live if live.is_visible() else page.get_by_role("button", name="Start playing")).click()
    page.get_by_role("textbox", name="Your clue").wait_for()

    for rnd in range(1, 6):
        target = page.locator("h2").inner_text().strip().lower()
        forbidden = page.locator(".tags span").all_inner_texts()
        vague, strong = CLUES.get(target, ["It is something you use every day", "You find it at home"])
        pause(1.5 if rnd == 1 else 0.5)
        if rnd == 1:
            send(page, f"It has to do with {forbidden[0].lower()}", 3)  # blocked before the AI hears it
            send(page, vague, 4)  # Bobo's sketch shows what the clue left open
            if not round_over(page):
                send(page, strong, 4)  # a different strategy turns him around
        else:
            send(page, strong, 2)
            if not round_over(page):
                send(page, vague, 1.5)
        if not round_over(page):  # use the last attempt rather than wait out the clock
            send(page, f"{vague}. {strong}", 1.5)
        page.get_by_role("button", name="Next word").or_(page.get_by_role("button", name="See report")).wait_for(timeout=60_000)
        next_button = page.get_by_role("button", name="See report" if rnd == 5 else "Next word")
        next_button.click()
        pause(0.5)

    page.get_by_text("Bobo’s report card").wait_for(timeout=30_000)
    pause(4)
    page.mouse.wheel(0, 300)
    pause(4)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("url", nargs="?", default="http://localhost:8000")
    parser.add_argument("--out", default="say-less-demo.webm")
    parser.add_argument("--browser", default="chrome", help="chrome, msedge, or chromium (bundled)")
    args = parser.parse_args()

    with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
        channel = None if args.browser == "chromium" else args.browser
        browser = p.chromium.launch(channel=channel, headless=True)
        context = browser.new_context(
            viewport={"width": 1280, "height": 720},
            record_video_dir=tmp,
            record_video_size={"width": 1280, "height": 720},
            permissions=[],  # mic denied: the demo types its clues
        )
        page = context.new_page()
        started = time.monotonic()
        try:
            play(page, args.url)
        finally:
            video = page.video
            context.close()
            browser.close()
            if video:
                shutil.move(video.path(), args.out)
                print(f"Saved {args.out} ({time.monotonic() - started:.0f}s of gameplay)")


if __name__ == "__main__":
    main()
