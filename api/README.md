# Say Less · api

Game engine and blind listener (owner B): FastAPI plus free, open-source models. Bobo and the coach
call any OpenAI-compatible chat server: [Ollama](https://ollama.com) on your machine by default, or a
free hosted open model such as Meta's Llama on Groq.
It implements the Brain Freeze rules and the four routes in `docs/BUILD.md`, using the
snapshot shape `web/src/api.ts` expects.

## Run

```bash
cd api
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements-dev.txt   # macOS/Linux: .venv/bin/python
.venv/Scripts/python -m uvicorn app.main:app --port 8000      # single worker: sessions are in memory
```

Bobo's brain, free either way (settings below):

- **Local, no key:** install [Ollama](https://ollama.com), run `ollama pull llama3.2`, and leave it running.
  The defaults point at it.
- **Hosted, free key:** create a free key at console.groq.com, then set
  `SAYLESS_LLM_BASE_URL=https://api.groq.com/openai/v1`, `SAYLESS_LLM_MODEL=llama-3.3-70b-versatile`
  and `SAYLESS_LLM_API_KEY`. Keys stay server-side, never in the browser or Git.

No key yet? `SAYLESS_LISTENER=keyword` swaps Bobo for an offline keyword stand-in so the full game
can be played and tested locally.

Then start the frontend against it:

```bash
cd web
VITE_LIVE=1 API_ORIGIN=http://127.0.0.1:8000 npm run dev
```

For production, run `npm run build` in `web/`; the API serves `web/dist` from the same origin
(`SAYLESS_WEB_DIST` overrides the path).

## Settings

| Variable | Default | |
| --- | --- | --- |
| `SAYLESS_LLM_BASE_URL` | `http://localhost:11434/v1` | OpenAI-compatible server (Ollama, Groq, OpenRouter, llama.cpp, vLLM…) |
| `SAYLESS_LLM_MODEL` | `llama3.2` | Open model for the listener and coach |
| `SAYLESS_LLM_API_KEY` | | Only for hosted servers; Ollama needs none |
| `SAYLESS_LISTENER_TIMEOUT` | `25` | Seconds before a listener call fails (the web client gives up at 30) |
| `SAYLESS_LISTENER` | | `keyword` for the offline stand-in; also disables the coach |
| `SAYLESS_CORS_ORIGINS` | | Comma-separated origins, only if the web app is served elsewhere |
| `SAYLESS_RATE_GAMES` | `20` | New games per minute per client IP (`0` turns the limit off) |
| `SAYLESS_RATE_CLUES` | `40` | Listener calls per minute per client IP; replays of an answered request are free |
| `SAYLESS_MAX_CONCURRENT_LISTENS` | `16` | Model calls in flight at once across all players |
| `FORWARDED_ALLOW_IPS` | | Read by uvicorn. Set it to your proxy's address (or `*` behind a trusted platform proxy) so limits see real client IPs |

## Routes

| Route | Body | Behaviour |
| --- | --- | --- |
| `POST /api/games` | none | New session, round 1 |
| `POST /api/games/{id}/clues` | `{requestId, round, text}` | Blocked clue: `blockedWord`, −15 on solve, no attempt used, clock keeps running. Otherwise calls the listener (clock paused) and returns the guess |
| `POST /api/games/{id}/hint` | `{requestId?, round?}` | Adds `hint`, charged once (−20 on solve) |
| `POST /api/games/{id}/next` | `{requestId?, round?}` | Ends the round (skips it if still in play) and starts the next; after round 5 returns `status: "finished"` with `report` and `rounds` |

A `requestId` is applied once: a retry returns the same snapshot without calling Bobo again.
A listener failure returns `503 {"retry": true}` and charges nothing. Going over a rate limit returns `429`.

Snapshot `status` is `playing`, `round_over` or `finished`. Each history entry has `clue`, `guess`,
`visualId` (when there's a drawing), `reaction` (`puzzled` / `celebrating`), `matched` and `strategy`.

## Keeping the listener blind

`app/listener.py` builds Bobo's request only from the current accepted clue and this round's earlier
clues and guesses. Targets, aliases, restricted words, artwork, blocked drafts and coach notes never
reach it. The guess is validated with Pydantic, compared with the accepted answers in code
(`app/text.py`), and mapped to artwork locally (`app/visuals.py`). Safety declines fall back to another
model in the same call (`fallbacks: "default"`); a refusal that still comes back counts as a retryable failure.

The coach (`app/coach.py`) runs once after round 5 and may see targets and history. If it's unavailable,
the report still shows the real turning point and a rule-based tip.

## Tests

```bash
.venv/Scripts/python -m pytest -q
```

They cover the release checks: blocked clues never reaching the listener, synonyms, wrong guesses,
recovery, three misses, timeout, paused clock during inference, retry with a single score update, and
session isolation. They use a fake clock and a scripted listener, so they need no key.
