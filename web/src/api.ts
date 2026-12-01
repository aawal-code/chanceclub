const BASE = (import.meta.env.VITE_API_URL as string | undefined) || 'https://chanceclub-api-eu.onrender.com/api/v1';
export const HEALTH_URL = `${BASE}/up`;
export const WS_URL = `${BASE.replace(/^http/, 'ws').replace(/\/api\/v1$/, '')}/ws`;

/** Absolute url for a server-relative asset path such as an avatar. */
export const assetUrl = (path: string) => (/^https?:/i.test(path) ? path : BASE + path);

const TOKEN_KEY = 'cc.token';
const USER_KEY = 'cc.user';
const GUEST_KEY = 'cc.guest';

export type AvatarInfo = { preset: string; custom: boolean; url: string | null; badge?: 'founder' | null };

export type Member = {
  id: string;
  name: string;
  avatar?: AvatarInfo;
  ready: boolean;
  score: number;
  is_host: boolean;
  online: boolean;
  /** Away or disconnected: the room carries on without them and their seat and score wait. */
  sitting_out?: boolean;
  rtt: number | null;
};

export type Round = {
  number: number;
  /** Round of this game (1-based) and the most it runs, when capped. */
  of?: number | null;
  cap?: number | null;
  game: string;
  prompt: string;
  options?: string[] | null;
  status: 'active' | 'complete';
  ends_at?: number | null;
  server_now?: number;
  turn_player_id: string | null;
  private_clue: string | null;
  result: any;
  submitted: boolean;
  submission_count: number;
  scored_player_ids: string[];
  submission_status: { player_id: string; submitted: boolean }[];
  wordle?: { length: number; max: number; attempts: { word: string; pattern: string[] }[]; solved: boolean } | null;
};

export type Party = {
  id: string;
  name: string;
  code: string;
  players: string[];
  members: Member[];
  self_player_id: string | null;
  is_host: boolean;
  status: 'lobby' | 'playing';
  game: string | null;
  bracket?: { teams: { name: string; members: string[] }[]; rounds: { a: number | null; b: number | null; w: number | null }[][] } | null;
  wheel?: { entries: string[]; remaining: string[]; eliminate: boolean } | null;
  round: Round | null;
  last_played?: string | null;
  games_played?: number;
  my_wins?: number;
  tournament?: Tournament | null;
  game_state?: Record<string, any> | null;
  /** Milliseconds until the next round starts by itself, or null when nothing is counting down. */
  next_in_ms?: number | null;
  content_mode?: 'builtin' | 'mix' | 'only';
  /** Host only: people asking to join, or to take over an abandoned seat. */
  requests?: JoinRequest[];
  custom_counts?: Record<string, number>;
  createdAt: string;
};

export type JoinRequest = { id: string; name: string; claim_player_id: string | null; claim_name: string | null };
export type MyRequest = { id: string; status: 'pending' | 'approved' | 'denied'; claim_player_id: string | null } | null;
export type Seat = { id: string; name: string; score: number };
export type CustomPrompt = { id: string; game: string; prompt: string; answer: string | null };
export type CustomPrompts = { mode: 'builtin' | 'mix' | 'only'; items: CustomPrompt[]; saved?: Record<string, number> };
export type JoinResult = { data?: Party; requested?: boolean; request?: MyRequest; message?: string };

export type Tournament = { id: string; status: 'active' | 'done'; total: number; index: number; lineup: string[]; next: string | null; standings: { player_key: string; name: string; points: number; wins: number }[] };

export type Team = { id: string; name: string; code: string; members?: { id: string; name: string }[] };

export type WordleGame = {
  id: string;
  length: number;
  max: number;
  attempts: { word: string; pattern: string[] }[];
  solved: boolean;
  done: boolean;
  word: string | null;
};

export function getToken(): string | null {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* ignore */ }
}
const REFRESH_KEY = 'cc.refresh';
const RENEWED_KEY = 'cc.renewed';
export function getRefreshToken(): string | null {
  try { return localStorage.getItem(REFRESH_KEY); } catch { return null; }
}
/** Store a full signed-in session: short-lived access token plus the long-lived refresh token. */
export function setSession(result: { token: string; refresh_token?: string }) {
  setToken(result.token);
  try {
    if (result.refresh_token) localStorage.setItem(REFRESH_KEY, result.refresh_token);
    localStorage.setItem(RENEWED_KEY, String(Date.now()));
  } catch { /* ignore */ }
  try { void navigator.storage?.persist?.(); } catch { /* ignore */ }
}
export function clearSession() {
  setToken(null);
  try { localStorage.removeItem(REFRESH_KEY); localStorage.removeItem(RENEWED_KEY); localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
}
const expiredListeners = new Set<() => void>();
export function onSessionExpired(fn: () => void): () => void { expiredListeners.add(fn); return () => { expiredListeners.delete(fn); }; }

let refreshInFlight: Promise<'ok' | 'rejected' | 'network'> | null = null;
/** Renew the access token. Only a real rejection (401/422) ends the session; network trouble never does. */
export function renewSession(): Promise<'ok' | 'rejected' | 'network'> {
  const refresh = getRefreshToken();
  if (!refresh) return Promise.resolve('rejected');
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (response.ok) {
        const payload = await response.json();
        if (payload?.token) { setSession({ token: payload.token, refresh_token: payload.refresh_token || refresh }); return 'ok' as const; }
        return 'network' as const;
      }
      if (response.status === 401 || response.status === 422) return 'rejected' as const;
      return 'network' as const;
    } catch { return 'network' as const; }
    finally { window.setTimeout(() => { refreshInFlight = null; }, 0); }
  })();
  return refreshInFlight;
}
/** Quiet background renewal: refresh when the last renewal is older than 12 hours. */
export async function renewIfStale(force = false): Promise<'ok' | 'rejected' | 'network' | 'skipped'> {
  if (!getRefreshToken()) return 'skipped';
  let last = 0;
  try { last = Number(localStorage.getItem(RENEWED_KEY) || 0); } catch { /* ignore */ }
  if (!force && Date.now() - last < 12 * 3600 * 1000) return 'skipped';
  const r = await renewSession();
  if (r === 'rejected') { clearSession(); expiredListeners.forEach((fn) => fn()); }
  return r;
}

export function getSavedUser(): { name: string } | null {
  try { const raw = localStorage.getItem(USER_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export function setSavedUser(user: { name: string } | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch { /* ignore */ }
}
export function getGuestName(): string {
  try { return localStorage.getItem(GUEST_KEY) || ''; } catch { return ''; }
}
export function setGuestName(name: string) {
  try { localStorage.setItem(GUEST_KEY, name); } catch { /* ignore */ }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export type Session = {
  identity: { kind: 'user' | 'guest'; id: string; name: string } | null;
  user: { id: string; name: string; email?: string; preferred_language?: string; theme?: string | null; avatar?: AvatarInfo } | null;
  guest: { id: string; name: string; avatar?: AvatarInfo } | null;
};

/** A guest token can expire or be cleared. Mint a fresh guest from the saved name instead of 401-ing. */
async function healGuest(): Promise<boolean> {
  let name = getGuestName().trim();
  if (name.length < 2) {
    const saved = (getSavedUser()?.name || '').trim();
    name = saved.length >= 2 ? saved : `Player-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  try {
    const response = await fetch(`${BASE}/guest`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) return false;
    const payload = await response.json();
    if (!payload?.token) return false;
    setToken(payload.token);
    setGuestName(name);
    return true;
  } catch {
    return false;
  }
}

/* Slow-request signal: any API call pending longer than ~3s means a cold start or a bad connection. */
const slowListeners = new Set<(slow: boolean) => void>();
let slowPending = 0;
let slowOn = false;
function emitSlow(value: boolean) {
  if (slowOn === value) return;
  slowOn = value;
  slowListeners.forEach((fn) => fn(value));
}
export function onSlowRequest(fn: (slow: boolean) => void): () => void {
  slowListeners.add(fn);
  return () => { slowListeners.delete(fn); };
}

async function request<T>(path: string, method = 'GET', body?: unknown, retry = true): Promise<T> {
  slowPending += 1;
  const slowTimer = window.setTimeout(() => emitSlow(true), 3000);
  try {
    return await requestInner<T>(path, method, body, retry);
  } finally {
    window.clearTimeout(slowTimer);
    slowPending -= 1;
    if (slowPending <= 0) { slowPending = 0; emitSlow(false); }
  }
}

async function requestInner<T>(path: string, method = 'GET', body?: unknown, retry = true): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Network error — check your connection and try again.', 0);
  }
  const text = await response.text();
  let payload: any = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = null; }
  if (!response.ok) {
    const message =
      payload?.message ||
      (payload?.errors ? Object.values(payload.errors).flat().join(' ') : '') ||
      `Request failed (${response.status})`;
    const authRoute = path === '/guest' || path === '/login' || path === '/register';
    if (response.status === 401 && retry && !authRoute) {
      if (getRefreshToken() || getSavedUser()) {
        // A signed-in account: renew quietly. Only a genuine rejection signs the person out.
        const renewed = getRefreshToken() ? await renewSession() : 'rejected';
        if (renewed === 'ok') return request<T>(path, method, body, false);
        if (renewed === 'rejected') { clearSession(); expiredListeners.forEach((fn) => fn()); }
        else throw new ApiError('Network error. Check your connection and try again.', 0);
      } else if (await healGuest()) return request<T>(path, method, body, false);
    }
    throw new ApiError(String(message), response.status);
  }
  return payload as T;
}

export const getAvatarPreset = () => { try { return localStorage.getItem('cc.avatar'); } catch { return null; } };
export const setAvatarPreset = (preset: string) => { try { localStorage.setItem('cc.avatar', preset); } catch { /* ignore */ } };

/** Upload with real progress, because a 200 KB body over mobile data is not instant. */
export function avatarUploadWithProgress(data: string, onProgress: (pct: number) => void): Promise<{ avatar: AvatarInfo }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', BASE + '/me/avatar');
    xhr.setRequestHeader('content-type', 'application/json');
    xhr.setRequestHeader('accept', 'application/json');
    const token = getToken();
    if (token) xhr.setRequestHeader('authorization', 'Bearer ' + token);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };
    xhr.onerror = () => reject(new Error('network'));
    xhr.onload = () => {
      let body: any = null;
      try { body = JSON.parse(xhr.responseText); } catch { /* ignore */ }
      if (xhr.status >= 200 && xhr.status < 300 && body && body.avatar) {
        onProgress(100);
        resolve(body as { avatar: AvatarInfo });
        return;
      }
      reject(new Error((body && body.message) || 'upload'));
    };
    xhr.send(JSON.stringify({ data }));
  });
}

export const api = {
  guest: (name: string) => request<{ token: string; guest: { id: string; name: string } }>('/guest', 'POST', { name }),
  guestMe: () => request<{ guest: { id: string; name: string } }>('/guest/me'),
  register: (name: string, email: string, password: string) =>
    request<{ token: string; refresh_token?: string; user: { id: string; name: string } }>('/register', 'POST', { name, email, password }),
  login: (email: string, password: string) =>
    request<{ token: string; refresh_token?: string; user: { id: string; name: string } }>('/login', 'POST', { email, password }),
  me: () => request<Session>('/me'),
  updateMe: (body: Record<string, unknown>) => request<{ user?: any; guest?: any }>('/me', 'PATCH', body),
  avatarUpload: (data: string) => request<{ avatar: AvatarInfo }>('/me/avatar', 'POST', { data }),
  avatarRemove: () => request<{ avatar: AvatarInfo }>('/me/avatar', 'DELETE'),
  logout: () => request<{ message: string }>('/logout', 'POST'),
  parties: () => request<{ data: Party[] }>('/parties'),
  createParty: (name: string, avatarPreset?: string | null) => request<{ data: Party }>('/parties', 'POST', { name, avatar_preset: avatarPreset || undefined }),
  renameParty: (code: string, name: string) => request<{ data: Party }>(`/parties/${encodeURIComponent(code)}`, 'PATCH', { name }),
  party: (code: string) => request<{ data: Party }>(`/parties/${encodeURIComponent(code)}`),
  joinParty: (code: string, avatarPreset?: string | null) => request<JoinResult>(`/parties/${encodeURIComponent(code)}/join`, 'POST', { avatar_preset: avatarPreset || undefined }),
  ready: (code: string, ready: boolean) => request<{ data: Party }>(`/parties/${encodeURIComponent(code)}/ready`, 'POST', { ready }),
  start: (code: string, game: string, locale: string, opts?: { entries?: string[]; eliminate?: boolean; teams?: { name: string; members: string[] }[] }) =>
    request<{ data: Party }>(`/parties/${encodeURIComponent(code)}/start`, 'POST', { game, locale, ...(opts || {}) }),
  action: (code: string, body: Record<string, unknown>) =>
    request<{ data: Party }>(`/parties/${encodeURIComponent(code)}/action`, 'POST', body),
  advance: (code: string) => request<{ data: Party }>(`/parties/${encodeURIComponent(code)}/advance`, 'POST'),
  history: () => request<{ data: { games: number; wins: number; recent: HistoryRow[] } }>('/history'),
  globalBoard: (game: string, days: number) => request<{ data: Board }>(`/leaderboard?days=${days}${game ? `&game=${game}` : ''}`),
  partyBoard: (code: string, game: string, days: number) => request<{ data: Board }>(`/parties/${encodeURIComponent(code)}/leaderboard?days=${days}${game ? `&game=${game}` : ''}`),
  tournamentCreate: (code: string, games: string[], count: number) => request<{ data: Party }>(`/parties/${encodeURIComponent(code)}/tournament`, 'POST', { games, count }),
  tournamentAct: (code: string, action: 'next' | 'shuffle' | 'reorder' | 'cancel', body?: Record<string, unknown>) => request<{ data: Party }>(`/parties/${encodeURIComponent(code)}/tournament/${action}`, 'POST', body),
  leave: (code: string) => request<{ ok: boolean }>(`/parties/${encodeURIComponent(code)}/leave`, 'POST'),
  finish: (code: string) => request<{ data: Party }>(`/parties/${encodeURIComponent(code)}/finish`, 'POST'),
  heartbeat: (code: string, rttMs: number) =>
    request<{ ok: boolean }>(`/parties/${encodeURIComponent(code)}/heartbeat`, 'POST', { rtt_ms: rttMs }),
  seats: (code: string) => request<{ member: boolean; name?: string; status?: string; seats: Seat[]; request?: MyRequest }>(`/parties/${encodeURIComponent(code)}/seats`),
  claim: (code: string, playerId: string, avatarPreset?: string | null) => request<{ requested: boolean; request: MyRequest }>(`/parties/${encodeURIComponent(code)}/claim`, 'POST', { player_id: Number(playerId), avatar_preset: avatarPreset || undefined }),
  myRequest: (code: string) => request<{ request: MyRequest }>(`/parties/${encodeURIComponent(code)}/request`),
  decide: (code: string, id: string, action: 'approve' | 'deny') => request<{ ok: boolean }>(`/parties/${encodeURIComponent(code)}/requests/${id}/${action}`, 'POST'),
  kickPlayer: (code: string, playerId: string, ban: boolean) => request<{ ok: boolean }>(`/parties/${encodeURIComponent(code)}/kick`, 'POST', { player_id: Number(playerId), ban }),
  makeHost: (code: string, playerId: string) => request<{ ok: boolean }>(`/parties/${encodeURIComponent(code)}/host`, 'POST', { player_id: Number(playerId) }),
  prompts: (code: string) => request<{ data: CustomPrompts }>(`/parties/${encodeURIComponent(code)}/prompts`),
  addPrompts: (code: string, game: string, lines: string[]) => request<{ data: CustomPrompts; added: number; skipped: number }>(`/parties/${encodeURIComponent(code)}/prompts`, 'POST', { game, lines }),
  removePrompt: (code: string, id: string) => request<{ data: CustomPrompts }>(`/parties/${encodeURIComponent(code)}/prompts/${id}`, 'DELETE'),
  loadSavedPrompts: (code: string, game: string) => request<{ data: CustomPrompts; added: number }>(`/parties/${encodeURIComponent(code)}/prompts/load-saved`, 'POST', { game }),
  peekParty: (code: string) => request<{ data: { name: string; host: string | null; host_preset?: string | null; status: string } }>(`/parties/${encodeURIComponent(code)}/peek`),
  promptMode: (code: string, mode: string) => request<{ data: CustomPrompts }>(`/parties/${encodeURIComponent(code)}/prompt-mode`, 'POST', { mode }),
  teams: () => request<{ data: Team[] }>('/teams'),
  createTeam: (name: string) => request<{ data: Team }>('/teams', 'POST', { name }),
  joinTeam: (code: string) => request<{ data: Team }>(`/teams/${encodeURIComponent(code)}/join`, 'POST'),
  wordleStart: () => request<{ data: WordleGame }>('/wordle/solo', 'POST'),
  wordleShow: (id: string) => request<{ data: WordleGame }>(`/wordle/solo/${id}`),
  wordleGuess: (id: string, word: string) => request<{ data: WordleGame }>(`/wordle/solo/${id}/guess`, 'POST', { word }),
};

export type HistoryRow = { id: string; game: string; mode: string; party: string | null; score: number; place: number | null; winner: boolean; finished_at: string; rounds: number };
export type BoardRow = { badge?: 'founder' | null; rank: number; player_key: string; name: string; games: number; wins: number; points: number };
export type Board = { game: string | null; days: number; rows: BoardRow[]; me: string; mine?: BoardRow | null; most_winner: BoardRow | null };
