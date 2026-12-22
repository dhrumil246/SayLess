# SAY LESS.
*See what they heard.*

We’ve all had that moment in a viva when we know the answer but can’t find the word. In Say Less, you explain a hidden target to Bobo, see what he sketches, and try a different approach when he gets the wrong idea.

![Say Less start screen with Bobo and his sketchbook](docs/design/01-Start.png)

## Run the frontend

Use Node 22.12+ and npm. From the repository root run

```sh
cd web
npm ci
npm run dev
```

Open the local URL printed by Vite. **Start playing** runs five practice rounds with keyword guesses. This lets the team test the interface without an API key. Practice uses a fixed deck and simplified scoring.

- **B** — Start FastAPI on port 8000 and click **Use live API**. Set `API_ORIGIN` before starting Vite to change the proxy destination. The [client contract](web/src/api.ts) expects a round snapshot for each action and a final report from the last `next` request. Return blocked clues as a successful snapshot with `blockedWord`. Keep secrets on the server.
- **C** — [Bobo and Sketchbook](web/src/illustrations/) power the start screen, guesses and silent report replay. All 25 targets have drawings. Unknown guesses get a scribble and a handwritten label. Mute or start dictation to stop a spoken guess.
- **A** — Use `VITE_LIVE=1 npm run dev` to default to the API. Run `npm run build` for the type-checked production bundle in `web/dist`. Serve it with the API on the same origin. Production starts with the API and offers labeled practice if the server is unavailable.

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
