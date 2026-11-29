<div align="center">

<img src="docs/v2-banner.png" alt="ChanceClub" width="100%">

<br>

[![Play now](https://img.shields.io/badge/PLAY_NOW-aawal--code.github.io%2Fchanceclub-3dff7a?style=for-the-badge&labelColor=0b0b0c)](https://aawal-code.github.io/chanceclub/)

![React](https://img.shields.io/badge/React_19-0b0b0c?style=for-the-badge&logo=react&logoColor=61dafb)
![Vite](https://img.shields.io/badge/Vite_7-0b0b0c?style=for-the-badge&logo=vite&logoColor=a78bfa)
![TypeScript](https://img.shields.io/badge/TypeScript-0b0b0c?style=for-the-badge&logo=typescript&logoColor=3178c6)
![Laravel](https://img.shields.io/badge/Laravel_13-0b0b0c?style=for-the-badge&logo=laravel&logoColor=ff2d20)
![Node](https://img.shields.io/badge/Node_22-0b0b0c?style=for-the-badge&logo=nodedotjs&logoColor=5fa04e)
![Postgres](https://img.shields.io/badge/Postgres-0b0b0c?style=for-the-badge&logo=postgresql&logoColor=4169e1)

</div>

<table align="center">
<tr>
<td align="center"><b>18</b><br>games</td>
<td align="center"><b>20</b><br>players per room</td>
<td align="center"><b>3</b><br>languages (EN, Egyptian AR, DE)</td>
<td align="center"><b>16</b><br>themes</td>
<td align="center"><b>$0</b><br>free-tier hosting</td>
</tr>
</table>

<p align="center">
  <img src="docs/v2-hero.png" alt="Landing page" width="900">
</p>

## Features

| Feature | What it does |
|---|---|
| **Rooms, no accounts** | Open a lobby, share a six-letter code or QR, play as a guest. Sign up later and the guest history moves to the account. |
| **Server-side fairness** | Outcomes, turn order and private answers stay on the server. Wordle word lists never ship to the client. |
| **Tournaments** | A host chains games into one score. Placement points are 10, 7, 5, 4, 3, 2 for places 1 to 6. |
| **Live drawing** | Draw and Guess streams strokes over WebSocket in a normalised 4000-unit space, so every screen draws the same picture. |
| **Three languages** | English, Egyptian Arabic (full RTL) and German. All icons are SVG. |

<p align="center">
  <img src="docs/v2-games.png" alt="Game carousel and random picker" width="900">
</p>

### Games

| Solo or party (7) | Party only (11) |
|---|---|
| Wordle, Dice, Coin flip, Wheel, Number, Yes/No, Bracket | Draw and Guess, Trivia, Would You Rather, Most Likely, Categories, Charades, Who Am I, Imposter, Word Bomb, Two Truths and a Lie, Never Have I Ever |

<p align="center">
  <img src="docs/v2-catalog.png" alt="Game catalog" width="900">
</p>

### On a phone

<p align="center">
  <img src="docs/v2-mobile.png" alt="Phone layout" height="620">
</p>

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>Vite + React<br/>GitHub Pages"]
    subgraph R["Render free web service (Docker)"]
        G["Node gateway<br/>public port"]
        A["Apache + PHP 8.4<br/>Laravel 13 JSON API"]
        W["Draw and Guess rooms<br/>in memory"]
        G -- "reverse proxy :8080" --> A
        G --- W
    end
    N[("Postgres<br/>Neon free")]
    K["GitHub Actions<br/>keepalive, 10 min"]
    B -- "HTTPS + bearer token, polling" --> G
    B -. "WebSocket /ws" .-> G
    A -- "PDO pgsql" --> N
    W -- "signed score post" --> A
    K -- "GET /api/v1/up" --> G
```

- **Web** (`web/`): Vite 7, React 19, TypeScript, hash routing. No UI library. Deployed to the `gh-pages` branch under `/chanceclub/`. The only runtime dependency besides React is `qrcode-generator` for invite QR codes.
- **API** (`backend/`): Laravel. Players are accounts or guests. Both use bearer tokens, stored only as SHA-256 hashes. Guest tokens last 60 days. Rate limits: 240 requests a minute per token, 30 a minute on auth routes.
- **Gateway** (`backend/ws/server.js`): a 300-line Node process that owns the public port, spawns Apache, proxies HTTP to it, and runs the Draw and Guess rooms. When a game ends it posts scores to `/api/internal/draw-result`, signed with a key derived from `APP_KEY`.
- **Database:** Postgres. Parties, players, rounds, submissions, matches, match results and tournaments are plain tables with the unique and composite indexes the hot lookups need. The leaderboard is computed from `match_results`.

## How the key parts work

**Lobbies and rounds.** Party state lives in Postgres rows. The client polls `GET /parties/{code}` every 2 seconds, every 0.9 seconds for Imposter, Word Bomb and Two Truths, and five times slower in a hidden tab. Each poll runs `maintain()`, which settles quick-answer rounds, hands the host role to someone present after 30 seconds of silence, and runs the countdown into the next round. Presence is the `last_seen_at` column. Writes are throttled: presence updates at most every 8 seconds, and the API token's `last_used_at` every 5 minutes.

**Fairness and secrets.** Round outcomes, turn order and private answers are generated and kept on the server. Wordle answers (2,314 words) and allowed guesses (10,656) never reach the client bundle. Who Am I and Charades secrets are only returned to the player whose turn it is.

**Content.** Prompt banks are plain text files in `backend/content/{game}.{locale}.txt`, one prompt per line, with `question|answer;alternate` for answer-based games. English counts: trivia 520, imposter 428, who am I 380, would you rather 304, categories 302, charades 300, never have I ever 218, two truths 204, most likely 201.

**Answer matching.** `Content::norm` lowercases, converts Arabic-Indic digits, strips diacritics and tatweel, folds the alef forms into one, ta marbuta into ha, alef maqsura into ya, and drops punctuation and a leading Arabic definite article. In Draw and Guess a guess one letter off gets a "close" nudge.

**Draw and Guess.** Strokes are streamed over WebSocket in a normalised coordinate space (4000 units), so every screen size draws the same picture. The server picks three word choices (easy, medium, hard), reveals hint letters on a timer, scores a correct guess from 50 to 500 points by time left, pays the drawer a bonus, and skips absent drawers.

**Cold starts.** The free Render instance sleeps. `/api/v1/up` does not touch the database, so a GitHub Actions job pings it every 10 minutes (`.github/workflows/keepalive.yml`) without waking Neon. The client shows a wake screen and retries the health check while the server starts.

## Run it locally

```bash
# API
cd backend
composer install
cp .env.example .env && php artisan key:generate
php artisan migrate
php artisan serve --port=8000

# Web (in another terminal)
cd web
npm install
VITE_API_URL=http://localhost:8000/api/v1 npm run dev
```

Tests: `cd backend && php artisan test` (feature tests for auth, privacy, permissions and the party flow). Types: `cd web && npx tsc --noEmit`.

## Repo layout

```
web/        Vite + React app (the live site)
backend/    Laravel API, content banks, Wordle word lists, Node gateway (ws/)
frontend/   the original Expo / React Native client
render.yaml reference config for the Render service
```

Built by [aawal](https://aawal-code.github.io/).
