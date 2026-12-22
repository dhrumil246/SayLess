import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Volume2,
  VolumeX,
  Mic,
  Square,
  ArrowRight,
  Play,
  Star,
  Timer,
  Lightbulb,
  RotateCcw,
  House,
  Send,
  Sparkles,
  Zap,
  ZapOff,
} from "lucide-react";
import { Bobo, Sketchbook, SketchDefs } from "./illustrations";
import { request, type Game, type Action } from "./api";
import { practice } from "./practice";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/caveat/latin-700.css";
import "@fontsource/space-mono/latin-700.css";
import "./style.css";

function stored(key: string, fallback: boolean) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v === "1";
  } catch {
    return fallback;
  }
}
function save_(key: string, value: boolean) {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {}
}
let audio: AudioContext | undefined;
function note(hz: number) {
  if (!window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    const tone = audio.createOscillator(),
      volume = audio.createGain();
    tone.frequency.value = hz;
    tone.connect(volume).connect(audio.destination);
    volume.gain.value = 0.08;
    volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.22);
    tone.start();
    tone.stop(audio.currentTime + 0.23);
  } catch {
    /* Sound is optional. */
  }
}
function App() {
  const [g, setGame] = useState<Game | null>(null),
    [time, clock] = useState(0),
    [draft, write] = useState(""),
    [message, say] = useState("");
  const [busy, wait] = useState(false),
    [local, mode] = useState(false),
    [muted, mute] = useState(() => stored("say-less-muted", false)),
    [calm, setCalm] = useState(() =>
      stored(
        "say-less-calm",
        !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
      ),
    );
  const [rounds, save] = useState<Game[]>([]),
    [selected, select] = useState(0),
    [best, record] = useState(0);
  const [listening, listen] = useState(false),
    [penalty, charge] = useState(0);
  const mic = useRef<SpeechRecognition | null>(null),
    input = useRef<HTMLTextAreaElement>(null);
  const [retry, fail] = useState<null | (() => void)>(null);
  const latest = g?.history?.at(-1);
  const done =
    !!g &&
    (g.status !== "playing" || time <= 0 || latest?.matched || !g.attemptsLeft);
  useEffect(() => {
    save_("say-less-muted", muted);
  }, [muted]);
  useEffect(() => {
    save_("say-less-calm", calm);
    document.documentElement.dataset.motion = calm ? "reduced" : "full";
  }, [calm]);
  // Keyboard: Alt+H hint, Alt+M mute. Enter sends; the next-round button takes focus.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (!e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === "m") {
      e.preventDefault();
      mute(!muted);
    } else if (k === "h" && g && !done && !g.hint && !busy && !retry && !listening) {
      e.preventDefault();
      run("hint");
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  function silence() {
    const r = mic.current;
    mic.current = null;
    r?.abort();
    listen(false);
  }
  useEffect(() => {
    if (!g || busy || retry || done) return;
    const deadline = performance.now() + time * 1000;
    const id = setInterval(
      () =>
        clock(Math.max(0, Math.ceil((deadline - performance.now()) / 1000))),
      100,
    );
    return () => clearInterval(id);
  }, [g, busy, done, retry]);
  useEffect(() => {
    if (done) silence();
  }, [done]);
  function toggleMic() {
    if (mic.current) {
      mic.current.stop();
      return;
    }
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      say("Voice unavailable here. Type your clue instead.");
      input.current?.focus();
      return;
    }
    try {
      const r = new Speech();
      mic.current = r;
      r.lang = "en-IN";
      r.interimResults = true;
      r.onresult = (e) => {
        if (mic.current === r)
          write((draft + " " + e.results[0][0].transcript).trim());
      };
      r.onerror = () => {
        if (mic.current === r) {
          say("Couldn’t hear you. Type or try the mic again.");
          silence();
          input.current?.focus();
        }
      };
      r.onend = () => {
        if (mic.current === r) {
          mic.current = null;
          listen(false);
          input.current?.focus();
        }
      };
      say("");
      listen(true);
      r.start();
    } catch {
      silence();
      say("Mic unavailable. Type your clue instead.");
    }
  }
  async function run(
    action: Action,
    offline = local,
    id = crypto.randomUUID(),
  ) {
    if (busy) return;
    silence();
    wait(true);
    say("");
    fail(null);
    if (!muted) note(440);
    try {
      const result = offline
        ? practice(action, g, draft.trim(), time, penalty)
        : await request(action, g, draft.trim(), id);
      if (action === "start") {
        save([]);
        mode(offline);
      }
      if (action === "next" && g) {
        const all = [...rounds, g];
        save(all);
        if (result.status === "finished") {
          const index = all.findIndex(
            (x) => x.history.length > 1 && x.history.at(-1)?.matched,
          );
          select(index < 0 ? 0 : index);
          const key = offline ? "practice-best" : "say-less-best";
          let score = result.score;
          try {
            score = Math.max(score, Number(localStorage.getItem(key) || 0));
            localStorage.setItem(key, String(score));
          } catch {}
          record(score);
        }
      }
      if (action === "start" || action === "next") charge(0);
      if (result.blockedWord) {
        say(
          "“" +
            result.blockedWord +
            "” is off limits. −15 points. Rephrase it!",
        );
        charge((p) => p + 15);
      } else if (action === "hint") charge((p) => p + 20);
      else write("");
      if (action === "clues" && !muted && result.history?.at(-1)?.matched)
        note(880);
      setGame(result);
      clock(result.secondsLeft ?? 0);
    } catch {
      say(
        action === "start"
          ? "Game server unavailable. Retry or play local practice."
          : "Connection interrupted. Your clue is saved.",
      );
      fail(() => () => run(action, offline, id));
    } finally {
      wait(false);
    }
  }
  function home() {
    silence();
    setGame(null);
    write("");
    say("");
    fail(null);
  }
  const error = (
    <div role="status" className="message">
      {message} {retry && <button onClick={retry}>Retry</button>}
    </div>
  );
  const button = (
    <span className="toggles">
      <button
        className="sound"
        aria-label={calm ? "Turn animations on" : "Reduce motion"}
        aria-pressed={calm}
        title={calm ? "Animations off" : "Reduce motion"}
        onClick={() => setCalm(!calm)}
      >
        {calm ? <ZapOff /> : <Zap />}
      </button>
      <button
      className="sound"
      aria-label={muted ? "Enable sound" : "Mute sound"}
      onClick={() => {
        if (muted) note(620);
        mute(!muted);
      }}
    >
      {muted ? <VolumeX /> : <Volume2 />}
      </button>
    </span>
  );
  const focus = rounds[selected];
  const won = focus?.history.at(-1)?.matched;
  const preview =
    import.meta.env.VITE_PRACTICE === "1" ||
    (import.meta.env.DEV && !import.meta.env.VITE_LIVE);
  return (
    <main>
      <SketchDefs />
      {!g ? (
        <section className="start">
          {button}
          <Send className="plane" />
          <Star className="star" />
          <Sparkles className="spark" />
          <h1>
            SAY LESS<span>.</span>
          </h1>
          <em>See what they heard.</em>
          <div className="hero">
            <Bobo reaction="idle" />
            <aside>I'm listening!</aside>
          </div>
          <button
            disabled={busy}
            className="primary big"
            onClick={() => run("start", preview)}
          >
            <Play fill="currentColor" />
            {busy ? "Connecting…" : "Start playing"}
          </button>
          <p>Five words. Three clues each. Make Bobo guess!</p>
          {preview ? (
            <small>
              Local practice · Keyword guesses ·{" "}
              <button disabled={busy} onClick={() => run("start", false)}>
                Use live API
              </button>
            </small>
          ) : (
            retry && (
              <button onClick={() => run("start", true)}>
                Local practice (keywords)
              </button>
            )
          )}
          {error}
        </section>
      ) : (
        <>
          <header>
            <button
              aria-label="Leave game"
              disabled={busy}
              title="Leave game"
              onClick={home}
            >
              <House size={20} />{" "}
              <b>
                SAY LESS<span>.</span>
              </b>
            </button>
            <div>
              {local && <small>Practice · </small>}{" "}
              {g.status === "finished" ? "Results" : "Round " + g.round + "/5"}
            </div>
            <div>
              <Star fill="#ffd84d" />
              {g.score} {button}
            </div>
          </header>
          {g.status === "finished" && focus ? (
            <section className="report paper">
              <h2>Bobo’s report card</h2>
              <div className="stats">
                <strong>
                  {rounds.filter((x) => x.history.at(-1)?.matched).length}/5
                  solved
                </strong>
                <strong>{g.score} points</strong> Best {best}
              </div>
              <nav>
                {rounds.map((x, i) => (
                  <button
                    key={i}
                    aria-pressed={i === selected}
                    onClick={() => select(i)}
                  >
                    {x.target} {x.history.at(-1)?.matched ? "✓" : "×"}
                  </button>
                ))}
              </nav>
              <div className="replay">
                {focus.history.map((h, i) => (
                  <div
                    key={i}
                    className={
                      h.matched && i > 0 ? "turning-point" : undefined
                    }
                  >
                    {h.matched && i > 0 && <b>Turning point</b>}
                    <Sketchbook
                      guess={h.guess}
                      visualId={h.matched ? focus.target : h.visualId}
                      muted
                    />
                    <em>
                      {h.guess}
                      {h.matched ? " ✓" : "?"}
                    </em>
                    <small>“{h.clue}”</small>
                  </div>
                ))}
                {!focus.history.length && "Time ran out before the first clue."}
              </div>
              <div className="cheer">
                <Bobo reaction={won ? "celebrating" : "puzzled"} />
              </div>
              <em>
                {won
                  ? focus.history.length > 1
                    ? "You turned it around!"
                    : "Got it in one!"
                  : "Try describing what it does."}
              </em>
              {g.report?.misunderstanding && (
                <p className="coach-note">{g.report.misunderstanding}</p>
              )}
              <p>
                {g.report?.turningPoint}{" "}
                {g.report?.suggestion ||
                  "Try a real-life example when Bobo gets stuck."}
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() => run("start")}
              >
                <RotateCcw />
                Play again
              </button>
              {error}
            </section>
          ) : (
            <section className="game">
              <div className="target">
                <div className="row">
                  <mark>Describe</mark>
                  <strong className={time <= 5 ? "urgent" : ""}>
                    <Timer />
                    {time}s
                  </strong>
                </div>
                <h2
                  style={{
                    fontSize: "min(6vw, " + 78 / g.target.length + "vw, 78px)",
                  }}
                >
                  {g.target}
                </h2>
                <b>Don’t say</b>
                <div className="tags">
                  {g.forbidden.map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>
              </div>
              <div className="book paper" aria-live="polite">
                <div className="rings" />
                <small>BOBO’S SKETCHBOOK</small>
                <div className="drawing" key={g.history.length}>
                  <Sketchbook
                    guess={latest?.guess || ""}
                    visualId={latest?.matched ? g.target : latest?.visualId}
                    muted={muted || listening}
                  />
                  <em>
                    {busy
                      ? "Thinking…"
                      : listening
                        ? "Listening…"
                        : latest
                          ? latest.guess + (latest.matched ? "!" : "?")
                          : "Give me a clue!"}
                  </em>
                </div>
                <div className="mascot">
                  <Bobo
                    reaction={
                      latest?.matched
                        ? "celebrating"
                        : listening
                          ? "listening"
                          : !done && time <= 5
                            ? "panicking"
                            : latest?.reaction || "idle"
                    }
                  />
                </div>
                <small>
                  {g.attemptsLeft} {g.attemptsLeft === 1 ? "clue" : "clues"}{" "}
                  left
                </small>
              </div>
              <div className="controls">
                {done ? (
                  <>
                    <em>
                      {latest?.matched
                        ? "Bobo got it!"
                        : time <= 0
                          ? "Time’s up!"
                          : "Out of clues!"}
                    </em>
                    <button
                      autoFocus
                      disabled={busy || !!retry}
                      className="primary"
                      onClick={() => run("next")}
                    >
                      {g.round === 5 ? "See report" : "Next word"}
                      <ArrowRight />
                    </button>
                  </>
                ) : (
                  <>
                    <textarea
                      aria-label="Your clue"
                      ref={input}
                      value={draft}
                      disabled={busy || !!retry}
                      placeholder={
                        latest
                          ? "Try a different angle…"
                          : "Type a clue or tap the mic…"
                      }
                      maxLength={300}
                      onChange={(e) => write(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          !e.shiftKey &&
                          !e.nativeEvent.isComposing
                        ) {
                          e.preventDefault();
                          if (draft.trim() && !listening) run("clues");
                        }
                      }}
                    />
                    <div className="actions">
                      <button
                        className="primary"
                        disabled={busy || !!retry}
                        onClick={toggleMic}
                      >
                        {listening ? <Square /> : <Mic />}
                        {listening ? "Stop" : "Talk"}
                      </button>
                      <button
                        disabled={busy || !!retry || !draft.trim() || listening}
                        onClick={() => run("clues")}
                      >
                        Send <ArrowRight />
                      </button>
                      <button
                        disabled={!!g.hint || busy || !!retry || listening}
                        onClick={() => run("hint")}
                      >
                        <Lightbulb /> Hint −20
                      </button>
                    </div>
                    {g.hint && <p>{g.hint}</p>}
                  </>
                )}
                {error}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
