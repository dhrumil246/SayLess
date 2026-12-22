# Say Less · web

Gameplay UI (owner A): React + TypeScript + Vite.

```bash
cd web
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into web/dist (served by FastAPI)
```

## API mode

By default the UI plays against an in-browser mock engine (`src/api/mock.ts`) that follows the
Brain Freeze rules in `docs/BUILD.md`, so the screens work before the API exists.

When B's FastAPI service is running on port 8000, create `web/.env.local` with:

```
VITE_API_MODE=live
```

`/api` is proxied to `http://localhost:8000` in dev (`API_PROXY_TARGET` overrides it).

## Layout

| Path | What |
| --- | --- |
| `src/api/types.ts` | Snapshot and report shapes shared with B. Fields marked *proposed* need B's agreement. |
| `src/api/client.ts` | Fetch client for the four routes, with timeout and retry-safe `requestId`. |
| `src/screens/` | Start, Round and Report screens. |
| `src/illustrations/` | **C owns this.** `Bobo` and `Sketchbook` are placeholders with the agreed props. |
| `src/useSettings.ts` | Mute and reduced-motion settings (`useSettings()`), read by C's components. |

## Keyboard

Enter sends a clue (Shift+Enter for a new line) · Space or Enter on the mic button records while held ·
Alt+H hint · Alt+N next round · Alt+M mute.

## Contract notes for B

- `POST /api/games/{id}/next` on a round whose clock has run out should close it as a timeout and
  return that snapshot without advancing; the next call advances.
- A blocked clue returns the snapshot with `blocked: [...words]` and doesn't use an attempt.
- When `status` is `over`, the snapshot carries `report` (see `GameReport` in `src/api/types.ts`).
