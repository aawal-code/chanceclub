<div align="center">

# ChanceClub

**Party games for the room. Open a lobby, share a code, let chance do the rest.**

[![Live](https://img.shields.io/badge/live-aawal--code.github.io%2Fchanceclub-3dff7a?style=for-the-badge&labelColor=0b0b0c)](https://aawal-code.github.io/chanceclub/)
![React](https://img.shields.io/badge/React_19-0b0b0c?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite_7-0b0b0c?style=flat-square&logo=vite)
![TypeScript](https://img.shields.io/badge/TypeScript-0b0b0c?style=flat-square&logo=typescript)
![Laravel](https://img.shields.io/badge/Laravel_13-0b0b0c?style=flat-square&logo=laravel)
![Node](https://img.shields.io/badge/Node_22_ws-0b0b0c?style=flat-square&logo=nodedotjs)
![Postgres](https://img.shields.io/badge/Postgres_(Neon)-0b0b0c?style=flat-square&logo=postgresql)
![Free tier](https://img.shields.io/badge/hosting-free_tier-0b0b0c?style=flat-square)

<img src="docs/hero.png" alt="ChanceClub landing page" width="820">

</div>

18 games, up to 20 players per room, no account needed. English, Egyptian Arabic (RTL) and German. 16 themes. Every icon is SVG.

<p align="center">
  <img src="docs/games.png" alt="3D game carousel and random picker" height="300">
  &nbsp;
  <img src="docs/mobile.png" alt="Phone layout" height="300">
</p>

## Games

- **Solo or party (7):** Wordle, Dice, Coin flip, Wheel, Number, Yes/No, Bracket.
- **Party only (11):** Draw and Guess, Trivia, Would You Rather, Most Likely, Categories, Charades, Who Am I, Imposter, Word Bomb, Two Truths and a Lie, Never Have I Ever.
- **Tournaments:** a host chains games into one score. Placement points are 10, 7, 5, 4, 3, 2 for places 1 to 6.

## Architecture

```
 browser (Vite + React, GitHub Pages)
    |  HTTPS, bearer token, polling            WebSocket /ws (Draw and Guess only)
    v                                                  v
 Render free web service (Docker)
 +-------------------------------------------------------------+
 | Node gateway on the public port                             |
 |   /ws            -> in-memory Draw and Guess rooms          |
 |   everything else -> reverse proxy to Apache :8080          |
 | Apache + PHP 8.4 + Laravel 13 JSON API                      |
 +---------------------------+---------------------------------+
                             |  PDO pgsql
                             v
                    Postgres on Neon (free)
```

- **Web** (`web/`): Vite 7, React 19, TypeScript, hash routing. No UI library. Deployed to the `gh-pages` branch under `/chanceclub/`. The only runtime dependency besides React is `qrcode-generator` for invite QR codes.
- **API** (`backend/`): Laravel. Players are either accounts or guests. Both authenticate with bearer tokens, stored only as SHA-256 hashes. Guest tokens last 60 days and move to an account on sign-up. Rate limits: 240 requests a minute per token, 30 a minute on auth routes.
- **Gateway** (`backend/ws/server.js`): a 300-line Node process that owns the public port, spawns Apache, proxies HTTP to it, and runs the Draw and Guess rooms. When a game ends it posts the scores to the API at `/api/internal/draw-result`, signed with a key derived from `APP_KEY`.
- **Database:** Postgres. Parties, players, rounds, submissions, matches, match results and tournaments are plain tables with the unique and composite indexes the hot lookups need. The leaderboard is computed from `match_results`, there is no separate table.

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
