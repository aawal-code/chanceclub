import React, { useEffect, useRef, useState } from 'react';
import type { Strings } from '../i18n';
import { Glyph } from './brand';
import { GAMES } from '../games/meta';
import { THEMES } from '../themes';
import type { ThemeName } from '../App';

/* ---------- hero die: real 3D cube, click rolls, drag spins ---------- */
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
};
const FACES: { n: number; t: string }[] = [
  { n: 1, t: 'rotateY(0deg)' }, { n: 6, t: 'rotateY(180deg)' }, { n: 2, t: 'rotateY(90deg)' },
  { n: 5, t: 'rotateY(-90deg)' }, { n: 3, t: 'rotateX(90deg)' }, { n: 4, t: 'rotateX(-90deg)' },
];

export function Die3D({ size = 190, hint }: { size?: number; hint: string }) {
  const cube = useRef<HTMLDivElement>(null);
  const st = useRef({ rx: -24, ry: 32, vx: 0, vy: 0, drag: false, roll: 0, moved: 0, lx: 0, ly: 0, lt: 0 });
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [lift, setLift] = useState(0);
  useEffect(() => {
    let raf = 0; let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000); last = now;
      const s = st.current;
      if (!s.drag) {
        s.ry += s.vy * dt; s.rx += s.vx * dt;
        const f = Math.pow(s.roll > 0 ? 0.35 : 0.06, dt); s.vx *= f; s.vy *= f;
        if (s.roll > 0) { s.roll -= dt; setLift(Math.max(0, Math.sin(Math.min(1, s.roll / 0.9) * Math.PI)) * 46); if (s.roll <= 0) setLift(0); }
        else if (Math.abs(s.vx) + Math.abs(s.vy) < 4 && !reduced) { s.ry += 8 * dt; }
      }
      if (cube.current) cube.current.style.transform = `rotateX(${s.rx}deg) rotateY(${s.ry}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);
  const h = size / 2;
  return (
    <div className="die3d-wrap" style={{ width: size * 1.75, height: size * 1.75 }}>
      <div className="die3d" style={{ width: size, height: size, transform: `translateY(${-lift}px)` }}
        role="button" tabIndex={0} aria-label={hint}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const s = st.current; s.vx = 700; s.vy = 900; s.roll = 0.9; } }}
        onPointerDown={(e) => { const s = st.current; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); s.drag = true; s.vx = s.vy = 0; s.moved = 0; s.lx = e.clientX; s.ly = e.clientY; s.lt = performance.now(); }}
        onPointerMove={(e) => { const s = st.current; if (!s.drag) return; const now = performance.now(); const dt = Math.max(0.008, (now - s.lt) / 1000); const dx = e.clientX - s.lx, dy = e.clientY - s.ly; s.ry += dx * 0.6; s.rx -= dy * 0.6; s.vy = s.vy * 0.5 + (dx * 0.6 / dt) * 0.5; s.vx = s.vx * 0.5 + (-dy * 0.6 / dt) * 0.5; s.moved += Math.abs(dx) + Math.abs(dy); s.lx = e.clientX; s.ly = e.clientY; s.lt = now; }}
        onPointerUp={() => { const s = st.current; s.drag = false; if (s.moved < 6) { s.vx = (Math.random() > 0.5 ? 1 : -1) * (600 + Math.random() * 500); s.vy = (Math.random() > 0.5 ? 1 : -1) * (800 + Math.random() * 600); s.roll = 0.9; } else { const cap = 1400; s.vx = Math.max(-cap, Math.min(cap, s.vx)); s.vy = Math.max(-cap, Math.min(cap, s.vy)); } }}>
        <div className="die3d-cube" ref={cube}>
          {FACES.map((f) => (
            <div key={f.n} className="die3d-face" style={{ transform: `${f.t} translateZ(${h}px)` }}>
              <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
                {PIPS[f.n].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="8.5" fill="var(--ink)" />)}
              </svg>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- 3D cylinder carousel of every game ---------- */
export function GameCylinder({ t, onGame }: { t: Strings; onGame: (id: string) => void }) {
  const ids = GAMES.map((g) => g.id);
  const n = ids.length;
  const [angle, setAngle] = useState(0);
  const [flipped, setFlipped] = useState<string | null>(null);
  const drag = useRef<{ x: number; a: number; moved: boolean } | null>(null);
  const [width, setWidth] = useState(360);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth)); ro.observe(el); setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const cardW = width < 520 ? 150 : 180;
  const radius = Math.round((cardW / 2) / Math.tan(Math.PI / n)) + 24;
  const step = 360 / n;
  const front = ((Math.round(-angle / step) % n) + n) % n;
  const snap = (a: number) => Math.round(a / step) * step;

  return (
    <div className="cyl" ref={wrap} dir="ltr">
      <div className="cyl-stage"
        onPointerDown={(e) => { drag.current = { x: e.clientX, a: angle, moved: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true; setAngle(d.a + dx * 0.4); }}
        onPointerUp={() => { const d = drag.current; drag.current = null; if (d) setAngle((a) => snap(a)); }}
        onWheel={(e) => { setFlipped(null); setAngle((a) => snap(a - Math.sign(e.deltaX || e.deltaY) * step)); }}>
        <div className="cyl-ring" style={{ transform: `translateZ(${-radius}px) rotateY(${angle}deg)` }}>
          {ids.map((id, i) => (
            <div key={id} className="cyl-card" data-front={i === front} data-flipped={flipped === id && i === front}
              style={{ width: cardW, transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}
              onClick={() => { if (drag.current?.moved) return; if (i === front) setFlipped((v) => (v === id ? null : id)); else { let d = ((i - front) % n + n) % n; if (d > n / 2) d -= n; setFlipped(null); setAngle(snap(angle) - d * step); } }}>
              <div className="cyl-flip">
                <div className="cyl-side">
                  <span className="glyph"><Glyph name={id} /></span>
                  <span className="name">{t.gameNames[id]}</span>
                </div>
                <div className="cyl-side cyl-back">
                  <span className="cyl-what">{(t.gameHow as Record<string, { what?: string }>)[id]?.what || t.gameDesc[id]}</span>
                  <button className="cyl-play" tabIndex={i === front ? 0 : -1} onClick={(e) => { e.stopPropagation(); onGame(id); }}>{t.playAction}<Glyph name="arrow" size={13} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="cyl-ctl">
        <button className="icon-btn" aria-label="previous" onClick={() => { setFlipped(null); setAngle((a) => snap(a + step)); }}><span style={{ display: 'inline-flex', transform: 'scaleX(-1)' }}><Glyph name="arrow" size={16} /></span></button>
        <span className="caption cyl-label">{t.gameDesc[ids[front]]}</span>
        <button className="icon-btn" aria-label="next" onClick={() => { setFlipped(null); setAngle((a) => snap(a - step)); }}><Glyph name="arrow" size={16} /></button>
      </div>
    </div>
  );
}

/* ---------- theme carousel: same ring as the games, tap a card to switch the site's theme ---------- */
export function ThemeCylinder({ t, theme, setTheme }: { t: Strings; theme: ThemeName; setTheme: (theme: ThemeName) => void }) {
  const n = THEMES.length;
  const step = 360 / n;
  const snap = (a: number) => Math.round(a / step) * step;
  const [angle, setAngle] = useState(() => -Math.max(0, THEMES.findIndex((o) => o.id === theme)) * step);
  const drag = useRef<{ x: number; a: number; moved: boolean } | null>(null);
  const [width, setWidth] = useState(360);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth)); ro.observe(el); setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const cardW = width < 520 ? 150 : 180;
  const radius = Math.round((cardW / 2) / Math.tan(Math.PI / n)) + 24;
  const front = ((Math.round(-angle / step) % n) + n) % n;
  const themeLabels: Record<ThemeName, string> = {
    ink: t.themeInk, paper: t.themePaper, midnight: t.themeMidnight, sand: t.themeSand, neon: t.themeNeon, brutal: t.themeBrutal, terminal: t.themeTerminal, candy: t.themeCandy, forest: t.themeForest, newsprint: t.themeNewsprint, amber: t.themeAmber, ocean: t.themeOcean, sunset: t.themeSunset, arctic: t.themeArctic, blueprint: t.themeBlueprint, handheld: t.themeHandheld,
  };
  const goTo = (i: number) => {
    let d = (((i - front) % n) + n) % n; if (d > n / 2) d -= n;
    setAngle(snap(angle) - d * step);
  };

  return (
    <div className="cyl" ref={wrap} dir="ltr">
      <div className="cyl-stage"
        onPointerDown={(e) => { drag.current = { x: e.clientX, a: angle, moved: false }; }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4 && !d.moved) { d.moved = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ } } if (d.moved) setAngle(d.a + dx * 0.4); }}
        onPointerUp={() => { const d = drag.current; if (d?.moved) { window.setTimeout(() => { if (drag.current === d) drag.current = null; }, 0); setAngle((a) => snap(a)); } else drag.current = null; }}
        onWheel={(e) => { setAngle((a) => snap(a - Math.sign(e.deltaX || e.deltaY) * step)); }}>
        <div className="cyl-ring" style={{ transform: `translateZ(${-radius}px) rotateY(${angle}deg)` }}>
          {THEMES.map((option, i) => (
            <div key={option.id} className="cyl-card" data-front={i === front} data-on={theme === option.id}
              style={{ width: cardW, transform: `rotateY(${i * step}deg) translateZ(${radius}px)`, background: option.bg, color: option.ink }}
              role="button" aria-pressed={theme === option.id}
              onClick={() => { if (drag.current?.moved) return; goTo(i); setTheme(option.id); }}>
              <span className="name theme-name" style={{ color: option.ink }}>{themeLabels[option.id]}</span>
              <span className="theme-dots" aria-hidden="true">
                <span className="swatch-chip" style={{ background: option.ink }} />
                <span className="swatch-chip" style={{ background: option.surface, outline: `1px solid ${option.ink}` }} />
              </span>
              {theme === option.id && <span className="cyl-active" aria-hidden="true"><Glyph name="check" size={12} /></span>}
            </div>
          ))}
        </div>
      </div>
      <div className="cyl-ctl">
        <button className="icon-btn" aria-label="previous" onClick={() => setAngle((a) => snap(a + step))}><span style={{ display: 'inline-flex', transform: 'scaleX(-1)' }}><Glyph name="arrow" size={16} /></span></button>
        <span className="caption cyl-label"><Glyph name="check" size={12} /> {themeLabels[theme]}</span>
        <button className="icon-btn" aria-label="next" onClick={() => setAngle((a) => snap(a - step))}><Glyph name="arrow" size={16} /></button>
      </div>
    </div>
  );
}

/* ---------- can't decide: random game picker ---------- */
export function GamePicker({ t, onGame }: { t: Strings; onGame: (id: string) => void }) {
  const ids = GAMES.map((g) => g.id);
  const [shown, setShown] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    const final = ids[Math.floor(Math.random() * ids.length)];
    const total = 22 + Math.floor(Math.random() * 6);
    let i = 0; let cur = Math.floor(Math.random() * ids.length);
    const tick = () => {
      i += 1; cur = (cur + 1) % ids.length;
      const id = i >= total ? final : ids[cur];
      setShown(id);
      if (i >= total) { setSpinning(false); return; }
      timer.current = window.setTimeout(tick, 45 + i * i * 0.45);
    };
    tick();
  };
  return (
    <div className="picker">
      <h2 className="h1">{t.pickTitle}</h2>
      <div className="picker-slot" data-spinning={spinning} aria-live="polite">
        {shown ? (<><span className="glyph"><Glyph name={shown} /></span><span className="name">{t.gameNames[shown]}</span></>) : <span className="caption">{t.pickHint}</span>}
      </div>
      <div className="row gap-8 center wrap">
        <button className="btn" data-size="lg" disabled={spinning} onClick={spin}>{shown ? t.pickAgain : t.pickBtn}</button>
        {shown && !spinning && <button className="btn" data-variant="ghost" data-size="lg" onClick={() => onGame(shown)}>{t.playAction}<Glyph name="arrow" size={14} /></button>}
      </div>
    </div>
  );
}
