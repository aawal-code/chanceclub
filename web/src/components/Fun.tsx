import React, { useEffect, useRef, useState } from 'react';
import type { Strings } from '../i18n';
import { Glyph } from './brand';
import { GAMES } from '../games/meta';

/* ---------- flick-able dice and cards with momentum ---------- */
type Body = { x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; drag: boolean };

function DieFace({ pips }: { pips: number[] }) {
  const spots: Record<number, [number, number][]> = {
    1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
  };
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <rect x="4" y="4" width="92" height="92" rx="20" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="4" />
      {spots[pips[0]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="8" fill="var(--ink)" />)}
    </svg>
  );
}
function CardFace({ mark }: { mark: 'a' | 'b' }) {
  return (
    <svg viewBox="0 0 70 100" width="100%" height="100%" aria-hidden="true">
      <rect x="3" y="3" width="64" height="94" rx="10" fill="var(--surface)" stroke="var(--ink)" strokeWidth="3" />
      <path d={mark === 'a' ? 'M35 30 L52 50 L35 70 L18 50 Z' : 'M35 28 C20 28 18 48 35 72 C52 48 50 28 35 28 Z'} fill="var(--ink)" />
      <circle cx="14" cy="14" r="3" fill="var(--ink)" /><circle cx="56" cy="86" r="3" fill="var(--ink)" />
    </svg>
  );
}

export function FlickToys({ hint }: { hint: string }) {
  const box = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const bodies = useRef<Body[]>([]);
  const [die] = useState(() => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const el = box.current; if (!el) return;
    const W = el.clientWidth, H = el.clientHeight;
    const sizes: [number, number][] = [[64, 64], [52, 74], [64, 64], [52, 74]];
    bodies.current = sizes.map(([w, h], i) => ({
      x: W * (0.18 + 0.22 * i) - w / 2, y: H * 0.7 - h / 2, vx: 0, vy: 0, r: (i - 1.5) * 12, vr: 0, w, h, drag: false,
    }));
    let raf = 0; let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000); last = now;
      const bw = el.clientWidth, bh = el.clientHeight;
      bodies.current.forEach((b, i) => {
        if (!b.drag) {
          b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
          const f = Math.pow(0.04, dt); b.vx *= f; b.vy *= f; b.vr *= f;
          if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) * 0.7; }
          if (b.x > bw - b.w) { b.x = bw - b.w; b.vx = -Math.abs(b.vx) * 0.7; }
          if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) * 0.7; }
          if (b.y > bh - b.h) { b.y = bh - b.h; b.vy = -Math.abs(b.vy) * 0.7; }
        }
        const n = els.current[i];
        if (n) n.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.r}deg)`;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const down = (i: number) => (e: React.PointerEvent) => {
    const b = bodies.current[i]; const n = els.current[i]; if (!b || !n) return;
    n.setPointerCapture(e.pointerId);
    b.drag = true; b.vx = b.vy = b.vr = 0;
    let lx = e.clientX, ly = e.clientY, lt = performance.now();
    const move = (ev: PointerEvent) => {
      const now = performance.now(); const dt = Math.max(0.008, (now - lt) / 1000);
      const dx = ev.clientX - lx, dy = ev.clientY - ly;
      b.x += dx; b.y += dy;
      const box2 = box.current!;
      b.x = Math.max(0, Math.min(box2.clientWidth - b.w, b.x)); b.y = Math.max(0, Math.min(box2.clientHeight - b.h, b.y));
      b.vx = b.vx * 0.5 + (dx / dt) * 0.5; b.vy = b.vy * 0.5 + (dy / dt) * 0.5;
      lx = ev.clientX; ly = ev.clientY; lt = now;
    };
    const up = () => {
      b.drag = false;
      const cap = 2400; b.vx = Math.max(-cap, Math.min(cap, b.vx)); b.vy = Math.max(-cap, Math.min(cap, b.vy));
      b.vr = (b.vx + b.vy) * 0.25 * (Math.random() > 0.5 ? 1 : -1);
      if (reduced) { b.vx *= 0.2; b.vy *= 0.2; b.vr = 0; }
      n.removeEventListener('pointermove', move); n.removeEventListener('pointerup', up); n.removeEventListener('pointercancel', up);
    };
    n.addEventListener('pointermove', move); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up);
  };

  return (
    <div className="toys" ref={box} dir="ltr">
      <p className="toys-hint">{hint}</p>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="toy" ref={(n) => { els.current[i] = n; }} onPointerDown={down(i)}
          style={{ width: i % 2 === 0 ? 64 : 52, height: i % 2 === 0 ? 64 : 74 }}>
          {i % 2 === 0 ? <DieFace pips={[die[i / 2]]} /> : <CardFace mark={i === 1 ? 'a' : 'b'} />}
        </div>
      ))}
    </div>
  );
}

/* ---------- 3D cylinder carousel of every game ---------- */
export function GameCylinder({ t, onGame }: { t: Strings; onGame: (id: string) => void }) {
  const ids = GAMES.map((g) => g.id);
  const n = ids.length;
  const [angle, setAngle] = useState(0);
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
        onWheel={(e) => { setAngle((a) => snap(a - Math.sign(e.deltaX || e.deltaY) * step)); }}>
        <div className="cyl-ring" style={{ transform: `translateZ(${-radius}px) rotateY(${angle}deg)` }}>
          {ids.map((id, i) => (
            <button key={id} className="cyl-card" data-front={i === front} tabIndex={i === front ? 0 : -1}
              style={{ width: cardW, transform: `rotateY(${i * step}deg) translateZ(${radius}px)` }}
              onClick={() => { if (drag.current?.moved) return; if (i === front) onGame(id); else { let d = ((i - front) % n + n) % n; if (d > n / 2) d -= n; setAngle(snap(angle) - d * step); } }}>
              <span className="glyph"><Glyph name={id} /></span>
              <span className="name">{t.gameNames[id]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="cyl-ctl">
        <button className="icon-btn" aria-label="previous" onClick={() => setAngle((a) => snap(a + step))}><span style={{ display: 'inline-flex', transform: 'scaleX(-1)' }}><Glyph name="arrow" size={16} /></span></button>
        <span className="caption cyl-label">{t.gameDesc[ids[front]]}</span>
        <button className="icon-btn" aria-label="next" onClick={() => setAngle((a) => snap(a - step))}><Glyph name="arrow" size={16} /></button>
      </div>
    </div>
  );
}

/* ---------- card that flips in 3D to show the rules ---------- */
export function FlipCard({ id, badge, t, onOpen }: { id: string; badge: string; t: Strings; onOpen: () => void }) {
  const [flipped, setFlipped] = useState(false);
  const how = (t.gameHow as Record<string, { what?: string; round?: string }>)[id];
  return (
    <div className="flip" data-flipped={flipped}>
      <div className="flip-inner">
        <div className="game-card flip-face" onClick={onOpen} role="button" tabIndex={flipped ? -1 : 0} onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}>
          <span className="badge">{badge}</span>
          <span className="glyph"><Glyph name={id} /></span>
          <span className="name">{t.gameNames[id]}</span>
          <span className="desc">{t.gameDesc[id]}</span>
        </div>
        <div className="game-card flip-face flip-back" aria-hidden={!flipped}>
          <span className="name">{t.gameNames[id]}</span>
          <span className="desc flip-text">{how?.what || t.gameDesc[id]}</span>
          <button className="btn-link" tabIndex={flipped ? 0 : -1} onClick={onOpen} aria-label={t.gameNames[id]}><Glyph name="arrow" size={14} /></button>
        </div>
      </div>
      <button className="flip-btn" aria-label={t.howItWorks} aria-pressed={flipped} onClick={(e) => { e.stopPropagation(); setFlipped((v) => !v); }}>
        <Glyph name="bulb" size={15} />
      </button>
    </div>
  );
}
