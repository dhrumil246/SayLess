# Build handoff

## Brain Freeze

Ship one complete mode with 25 curated targets. Draw five distinct targets per game. Save the personal best locally. Other modes, accounts and leaderboards can wait.

| Round | Seconds | Forbidden words |
| --- | ---: | ---: |
| 1 | 40 | 3 |
| 2 | 35 | 4 |
| 3 | 30 | 5 |
| 4 | 25 | 5 |
| 5 | 25 | 6 |

- Allow three accepted clues per round. End on a match, the third miss or timeout. Move to the report after round five.
- Check confirmed text for the target, accepted aliases and restricted words before inference. Match whole words and configured variants, ignoring case and punctuation. A blocked clue costs 15 points and uses no attempt. Keep the clock running.
- Pause during inference. If a request fails, keep the draft and allow a retry without charging a guess. Resume play when the result appears.
- Award 100 for solving, plus 2 per whole second left. Add 30 for a first guess win or 20 once for recovering with a different strategy. One hint per round costs 20. Floor each round at zero. Unsolved rounds earn zero.
- Keep a replay of the clues and guesses. Highlight the exact turning point and one practical tip on the report card.

## Keep the listener blind

The game server owns targets, aliases, restrictions, timing, attempts and scores. The listener gets only the current valid clue and earlier accepted clues and guesses from this round. Build that request from an explicit field list. Never send the game object, word bank, artwork choices, blocked drafts or coach feedback.

Ask the model for one guess, reaction and explanation strategy. Validate with Pydantic. Map the returned guess to artwork locally. Compare the normalized guess against the accepted answers in code. For the recovery bonus, compare the winning strategy with the preceding miss. Use a small vocabulary such as appearance, function, example and analogy.

After the game, a separate coach request can see targets and history. Ask for a specific misunderstanding, a quote that resolved it and a suggestion. If unavailable, show the real replay and score anyway. Keep provider keys server-side, out of Git and out of the browser.

## Proposed API for the first integration

| Route | Behaviour |
| --- | --- |
| POST /api/games | Create a session and return the first round. |
| POST /api/games/{id}/clues | Accept requestId, round and text. Return an updated snapshot. Reuse requestId on retry. |
| POST /api/games/{id}/hint | Reveal a strategy prompt and charge once. |
| POST /api/games/{id}/next | Advance a finished round or return the final report. |

Example **browser** snapshot after a miss. The listener receives a separate, smaller request.

```json
{
  "id": "example",
  "round": 3,
  "status": "playing",
  "target": "helicopter",
  "forbidden": ["fly", "rotor", "aircraft", "pilot", "airplane"],
  "secondsLeft": 22,
  "attemptsLeft": 2,
  "score": 280,
  "history": [
    {
      "clue": "It has something spinning really fast on top.",
      "guess": "ceiling fan",
      "visualId": "fan",
      "reaction": "puzzled",
      "matched": false
    }
  ]
}
```

## Art and interaction

![Bobo pose guide](design/00-Bobo.png)

Use warm paper #FFF8E7, ink #222222, tomato #FF503D, yellow #FFD84D, blue #79C7FF, mint #70D79B and lavender #BFA4FF. Try Bricolage Grotesque for headings, Caveat for notes and Space Mono for counters. Keep each guess readable as text. Support keyboard controls, mute and reduced motion.

## Release checks

- Check a blocked clue never reaches the listener. Test a synonym, a wrong guess, a recovery, three misses and a timeout.
- Deny microphone access and finish using the keyboard. Retry a failed request and verify a single score update. Start a second game with empty history.
- Serve the Vite build and API from one FastAPI process. Use a single worker for in-memory sessions. Test the public URL in a signed-out browser.
- Aim for a playable loop by 3 PM IST, freeze by 5 PM and submit by 5:40 PM ahead of the 6 PM cutoff on December 22, 2026.
- Record 90 seconds of genuine gameplay. Open with the viva problem, show a misunderstanding and recovery, then the coaching takeaway. Include the playable URL, public repo, two-sentence problem and solution, and the actual AI model and APIs used in the submission.

[Event overview](https://larpathon1.devpost.com/) · [Rules](https://larpathon1.devpost.com/rules)
