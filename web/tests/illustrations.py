"""Run with Python Playwright and Chrome against npm run dev on port 5173."""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

bank = Path(__file__).resolve().parents[2] / "api/app/words.py"
targets = re.findall(r'Target\("([^"]+)"', bank.read_text())
assert len(targets) == 25


def test_art(page):
    page.set_default_timeout(5000)
    page.add_init_script("""window.lines = [];
        window.SpeechRecognition = class { start(){} stop(){this.onend()} abort(){} };
        Object.defineProperty(window, 'speechSynthesis', {value:{
            speaking:false, speak(u){lines.push(u.text); this.speaking=true},
            cancel(){this.speaking=false}
        }});
        window.scratches=0;
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){
            window.scratches++; return start.apply(this,args)
        };""")
    page.goto("http://127.0.0.1:5173", wait_until="networkidle")
    assert page.evaluate("""async words=>{
        const {doodleFor}=await import('/src/illustrations/doodles.ts')
        const drawings=words.map(word=>doodleFor(word))
        return drawings.every(d=>d?.every(([p])=>new Path2D(p))) &&
          new Set(drawings).size===words.length &&
          doodleFor('chopper')===doodleFor('helicopter') &&
          doodleFor('a ceiling fan')===doodleFor('fan') &&
          !doodleFor('mystery object') && !doodleFor('constructor')
    }""", targets)

    def pose(name):
        expect(page.locator(".bobo--"+name)).to_be_visible()
        assert page.locator(".bobo image").evaluate("""async el=>{
            const i=new Image(); i.src=el.href.baseVal; await i.decode(); return i.naturalWidth>0
        }""")

    def click(label):
        page.get_by_role("button", name=label).first.click()

    def clue(text):
        field=page.get_by_role("textbox")
        field.fill(text)
        field.press("Enter")

    def sounds(n):
        assert page.evaluate("[lines.length, scratches]")==[n,n]

    pose("idle")
    click("Start playing")
    clue("rain")
    sounds(0)
    clue("spinning")
    pose("puzzled")
    expect(page.get_by_role("img", name="Bobo’s drawing of ceiling fan")).to_be_visible()
    sounds(1)
    click("Mute sound")
    assert not page.evaluate("speechSynthesis.speaking")
    clue("round")
    click("Enable sound")
    sounds(1)
    clue("storm")
    pose("celebrating")
    sounds(2)
    click("Next word")
    clue("spinning")
    click("Talk")
    pose("listening")
    assert not page.evaluate("speechSynthesis.speaking")
    click("Stop")
    sounds(3)
    for i, word in enumerate(["audio","hover","milk","hotel"]):
        clue(word)
        click("See report" if i==3 else "Next word")
    expect(page.locator(".replay svg")).to_have_count(3)
    click("headphones")
    expect(page.locator(".replay svg")).to_have_count(2)
    sounds(7)
    click("Play again")
    page.clock.install()
    click("Leave game")
    click("Start playing")
    page.clock.fast_forward(36000)
    pose("panicking")
    page.clock.fast_forward(5000)
    expect(page.get_by_text("Time’s up!")).to_be_visible()


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch(channel="chrome")
        try:
            test_art(browser.new_page())
            print("25 target drawings, poses, audio triggers, mute, replay and timeout passed.")
        finally:
            browser.close()
