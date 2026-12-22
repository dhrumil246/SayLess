# Devpost submission draft

Fill in the bracketed items before submitting, and check the model line against what the live server actually runs (`SAYLESS_LLM_MODEL`).

## Links

- Playable URL: [public URL, tested in a signed-out browser; deploy with `render.yaml`, see README]
- Repository: https://github.com/dhrumil246/SayLess
- Demo video (90 s): [link, playback checked while signed out]

## Problem and solution (two sentences)

Students often know the answer in a viva but freeze when they can't find the word, and nobody shows them how their explanation actually landed. Say Less turns that into a 90-second game: you describe a hidden word to Bobo without the obvious words, see exactly what he understood in his sketch, and learn which kind of explanation got through.

## How it works

1. You get a word and a growing list of words you can't say. Type or speak a clue, review it, then send.
2. The server checks the clue for the answer and the forbidden words before anything else. A blocked clue costs 15 points and never reaches the AI.
3. Bobo, a blind listener, sees only your accepted clues and his earlier guesses from this round. He never sees the answer. His guess is drawn in the sketchbook, so a vague clue shows up as a ceiling fan instead of a helicopter.
4. You get three clues per word and the clock pauses while Bobo thinks. A first-guess win earns a bonus, and so does recovering with a different strategy (appearance, function, example or analogy).
5. After five words, the report card highlights the clue that turned Bobo around, and a coach gives one practical tip.

## AI model and APIs used

- **Meta Llama 3.3 70B** (open weights, `llama-3.3-70b-versatile`) on Groq's free tier for the public build; **Llama 3.2** via **Ollama** (open source) for fully local play. Both are called through the same OpenAI-compatible chat API, so any open model server works. Everything is free.
  - **Listener:** one call per accepted clue, asking for JSON (guess + explanation strategy) that the server validates with Pydantic, retrying once if the model's answer doesn't fit. The request is built from an explicit field list, so the answer key never reaches the model.
  - **Coach:** one call after the game. It may see the targets and the full history, and writes a misunderstanding, the quote that resolved it, and a tip. If it's unavailable, the report still shows the real replay and a rule-based tip.
- **Web Speech API** (browser) for voice input, editable before sending; typing always works.
- **FastAPI** (Python) for the game engine: word bank, timing, scoring, sessions. **React + TypeScript + Vite** for the interface. Matching guesses to answers and to drawings happens in code, not in the model.

## Team

| Role | Who | Built |
| --- | --- | --- |
| A · Gameplay UI | [name] | Screens, voice input, timer, report card, practice mode |
| B · Game engine and AI | [name] | FastAPI rules, word bank, listener and coach, tests, deployment |
| C · Bobo and sketchbook | [name] | Bobo reactions, sketchbook drawings and animation, demo recording |

## 90-second demo script

Record genuine gameplay on the live build: `python scripts/record_demo.py <url>` plays it for you (about 90 s), then add the voice-over below.

| Time | Show | Say |
| --- | --- | --- |
| 0–12 s | Start screen | "You know the answer in your viva, but the word won't come. Say Less lets you practise that moment." |
| 12–30 s | Round: type a clue with a forbidden word | "The obvious words are off limits. The server blocks this before the AI ever hears it." |
| 30–50 s | A vague clue; Bobo draws the wrong thing | "Bobo only hears my clue. His sketch shows what I actually said, not what I meant." |
| 50–70 s | A different strategy; Bobo gets it, celebrates | "Switching from how it looks to what it does turned him around, and that earns a recovery bonus." |
| 70–90 s | Report card: turning point and tip | "The report shows the exact clue that worked and one tip for next time. Built with open-source Llama and FastAPI, completely free." |

## Before submitting

- [ ] Play one full game on the public URL with the real model listener (not `SAYLESS_LISTENER=keyword`).
- [ ] Open the public URL signed out, deny the microphone, and finish a game with the keyboard.
- [ ] Confirm the model in this file matches the server's `SAYLESS_LLM_MODEL`.
- [ ] Submit by 5:40 PM IST, ahead of the 6 PM cutoff on December 22, 2026, and save the receipt.
