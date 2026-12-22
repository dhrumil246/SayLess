# SAY LESS.
*See what they heard.*

We’ve all had that moment in a viva when we know the answer but can’t find the word. In Say Less, you explain a hidden target to Bobo, see what he sketches, and try a different approach when he gets the wrong idea.

![Say Less start screen with Bobo and his sketchbook](docs/design/01-Start.png)

**Project status** — Design handoff for Larpathon. This commit contains the mockups and build plan. The playable app is still to come.

## How a round works

1. Describe **helicopter** without saying the answer or the five words on the red slips. Type or speak, review the transcript, then send.
2. “It has something spinning really fast on top.” Bobo might draw a ceiling fan. His drawing shows what the clue left open.
3. Try a different angle. “It can hover above a rooftop to rescue people.” If Bobo gets it, show which clue changed his guess.

![Gameplay showing the player's clue and Bobo's ceiling fan guess](docs/design/02-Gameplay.png)

The guesses in these mockups are examples. Let Bobo surprise us in the live game.

## Start here, team

| Owner | First milestone | Then |
| --- | --- | --- |
| A · Experience | Build the round screen in React, TypeScript and Vite under `web/`. Wire a typed clue to the API. | Add SVG sketches, Bobo reactions, editable speech input, results and demo recording. |
| B · Game and AI | Build a FastAPI service under `api/`. Start one round, validate a clue, call the blind listener and return a scored guess. | Add the word bank, five rounds, coach, tests and deployment. |

**First integration check** — Play one typed round together. Submit a blocked word, get a real guess for a valid clue, then refine it. Check the listener request contains no answer key. Read the [build handoff](docs/BUILD.md) before splitting up.

## Visual references

[Character poses](docs/design/00-Bobo.png) · [Start](docs/design/01-Start.png) · [Gameplay](docs/design/02-Gameplay.png) · [Results](docs/design/03-Report.png)

Keep Bobo’s blue silhouette, looping curl and yellow pencil consistent. Use live text and controls, with the illustrations as separate layers. Animate the pencil, eyes and sketch strokes. A handwritten guess is the fallback when there’s no matching drawing.

![Bobo's report card recaps the fan, plane and helicopter guesses](docs/design/03-Report.png)
