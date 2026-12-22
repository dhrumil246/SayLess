# SAY LESS.
*See what they heard.*

We’ve all had that moment in a viva when we know the answer but can’t find the word. In Say Less, you explain a hidden target to Bobo, see what he sketches, and try a different approach when he gets the wrong idea.

![Say Less start screen with Bobo and his sketchbook](docs/design/01-Start.png)

## Run the game

You need Node 22.12+ and Python 3.12+.

**1. API** (game engine and Bobo, port 8000)

```sh
cd api
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements-dev.txt   # macOS/Linux: .venv/bin/python
.venv/Scripts/python -m uvicorn app.main:app --port 8000
```

Bobo runs on a free, open-source model. Easiest: install [Ollama](https://ollama.com), run `ollama pull llama3.2`, and keep it running; no key needed. Or use a free hosted open model (Llama on Groq). Nothing installed yet? Set `SAYLESS_LISTENER=keyword` to play against an offline keyword stand-in. Details in [api/README.md](api/README.md).

**2. Frontend** (port 5173)

```sh
cd web
npm ci
VITE_LIVE=1 npm run dev
```

`VITE_LIVE=1` talks to the API through Vite's `/api` proxy (`API_ORIGIN` changes the target). Without it, **Start playing** runs five offline practice rounds with keyword guesses and **Use live API** switches over.

**Production:** one process serves both. Run `npm run build` in `web/`, then start the API: it serves `web/dist` on the same origin. Or run everything, model included, with Docker; it's free and needs no keys:

```sh
docker compose up --build   # first start downloads the model (about 2 GB)
```

Keep a single worker: sessions live in memory.

**Public URL:** `render.yaml` deploys the Dockerfile to [Render](https://render.com). Both are free: Render's free plan hosts the game, and Bobo uses Meta's open Llama model through Groq's free tier. Create a free key at console.groq.com, then in Render choose **New → Blueprint**, pick this repository, and paste the key when asked; it stays in Render, never in git. Any other Docker host works the same way: set the `SAYLESS_LLM_*` settings from [api/README.md](api/README.md), and `FORWARDED_ALLOW_IPS` if it sits behind a proxy, so the per-IP limits see real clients. A free instance sleeps when idle, so open the URL a minute before you demo.

**Tests:** `cd api && .venv/Scripts/python -m pytest -q`. CI also builds the web app, runs `web/tests/smoke.py`, and builds and boots the Docker image.

**Demo video:** `python scripts/record_demo.py <url> --out demo.webm` plays a real game (blocked clue, a miss, a recovery, the report card) and records it at 1280×720. Use a build with the real listener, then add narration from the script in `docs/SUBMISSION.md`.

### Where things live

- **A · Gameplay UI:** `web/src/main.tsx`, `web/src/api.ts` (client contract), `web/src/practice.ts` (offline deck). Mute and reduced motion are toggles on every screen; Alt+H takes a hint, Alt+M mutes, Enter sends.
- **B · Game engine and AI:** `api/`: rules, word bank, the blind listener and the coach.
- **C · Bobo and sketchbook:** `web/src/illustrations/`: `<Bobo reaction>` and `<Sketchbook guess visualId>`. Colour doodles for all 25 targets and common guesses (`doodles.ts`), line drawings for other guesses the API can send (`drawings.tsx`), and a scribble for anything else. With sound on, Bobo scratches his pencil and says his guess; mute or dictation stops it, and the report replay stays silent. `api/app/visuals.py` maps guesses to drawing IDs, and a test keeps the lists in step.
- `web-alt/` is an alternative UI kept for comparison until the team picks one.

Voice input requires a supported browser on localhost or HTTPS. Tap **Talk**, review the text and press **Send** or Enter. Typing works independently.

## How a round works

1. Describe **helicopter** without saying the answer or the five words on the red slips. Type or speak, review the transcript, then send.
2. “It has something spinning really fast on top.” Bobo might draw a ceiling fan. His drawing shows what the clue left open.
3. Try a different angle. “It can hover above a rooftop to rescue people.” If Bobo gets it, show which clue changed his guess.

![Gameplay showing the player's clue and Bobo's ceiling fan guess](docs/design/02-Gameplay.png)

The guesses in these mockups are examples. Let Bobo surprise us in the live game.

## Three-person build plan

| Owner | First milestone | Then |
| --- | --- | --- |
| A · Gameplay UI | Build the React, TypeScript and Vite round screen in `web/`. Send a typed clue and render the server response. | Own the start screen, timer display, editable voice input, keyboard controls, results and replay. |
| B · Game engine and AI | Build the FastAPI service in `api/`. Validate a clue, call the blind listener and return a scored guess. | Own the word bank, timing, scoring, coach, backend tests and deployment. |
| C · Bobo and sketchbook | Build the Bobo and sketchbook components in `web/src/illustrations/`. Render a fan sketch and a handwritten fallback from sample guesses. | Own mascot reactions, SVG drawings, animation, sound, visual testing and the 90-second recording. |

**First integration check** — A submits a blocked clue, then a valid one. B verifies that only the valid clue reaches the listener and that the answer key stays private. C checks that the sketchbook displays the actual guess, including an unfamiliar one. Then try a second clue together.

Agree on the [API and component handoffs](docs/BUILD.md) before splitting up.

## Visual references

[Character poses](docs/design/00-Bobo.png) · [Start](docs/design/01-Start.png) · [Gameplay](docs/design/02-Gameplay.png) · [Results](docs/design/03-Report.png)

Keep Bobo’s blue silhouette, looping curl and yellow pencil consistent. Use live text and controls, with the illustrations as separate layers. Animate the pencil, eyes and sketch strokes. A handwritten guess is the fallback when there’s no matching drawing.

![Bobo's report card recaps the fan, plane and helicopter guesses](docs/design/03-Report.png)
