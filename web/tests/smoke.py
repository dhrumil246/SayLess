"""Run with Python Playwright and Chrome while npm run dev serves localhost:5173."""
from playwright.sync_api import sync_playwright, expect


def check(page):
    page.set_default_timeout(5000)
    page.goto("http://127.0.0.1:5173", wait_until="networkidle")

    def click(name):
        page.get_by_role("button", name=name).first.click()

    field = page.get_by_role("textbox")

    def clue(text):
        field.fill(text)
        field.press("Enter")

    click("Start playing")
    clue("rain")
    expect(page.get_by_role("status")).to_contain_text("off limits")
    expect(page.get_by_text("3 clues left")).to_be_visible()
    for i, text in enumerate(["storm", "audio", "hover", "milk", "hotel"]):
        if i == 2:
            page.set_viewport_size({"width": 375, "height": 760})
            clue("something spinning")
            expect(page.get_by_text("ceiling fan?")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        clue(text)
        click("Next word" if i < 4 else "See report")
    expect(page.get_by_text("5/5 solved")).to_be_visible()
    expect(page.get_by_text("You turned it around!")).to_be_visible()
    click("Play again")
    expect(page.get_by_text("Round 1/5")).to_be_visible()
    click("Leave game")

    ids = []

    def answer(route):
        snapshot = dict(id="test", round=1, target="cat", secondsLeft=40,
                        attemptsLeft=3, score=0, history=[], forbidden=["pet"],
                        status="playing")
        if route.request.url.endswith("/clues"):
            ids.append(route.request.post_data_json["requestId"])
            if len(ids) == 1:
                route.fulfill(status=503, body="")
                return
            snapshot.update(history=[dict(guess="cat", clue="meows",
                                          reaction="celebrating", matched=True)],
                            status="round_over", score=150)
        route.fulfill(json=snapshot)

    page.route("**/api/games**", answer)
    page.evaluate("() => {window.SpeechRecognition = class { start(){this.onerror()} abort(){} }}")
    click("Use live API")
    click("Talk")
    expect(page.get_by_role("status")).to_contain_text("Couldn’t hear")
    expect(field).to_be_focused()
    clue("meows")
    expect(field).to_have_value("meows")
    click("Retry")
    expect(page.get_by_text("Bobo got it!")).to_be_visible()
    assert len(ids) == 2 and ids[0] == ids[1]


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        try:
            check(browser.new_page(reduced_motion="reduce"))
            print("Practice and simulated API checks passed.")
        finally:
            browser.close()
