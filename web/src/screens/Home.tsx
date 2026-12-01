import React, { useMemo, useState } from 'react';
import type { Party } from '../api';
import type { Strings } from '../i18n';
import { lcw } from '../i18n';
import { DieLogo, Glyph } from '../components/brand';
import { Btn, Card, Field } from '../components/ui';
import { Die3D, GameCylinder, GamePicker } from '../components/Fun';
import { THEMES } from '../themes';
import type { ThemeName } from '../App';

export default function Home({
  t, parties, identity, guestName, setGuestName, onStart, onJoin, onOpen, onBrowse, onSolo, onGame, busy, theme, setTheme,
}: {
  t: Strings;
  parties: Party[];
  identity: { kind: 'user' | 'guest'; name: string } | null;
  guestName: string;
  setGuestName: (name: string) => void;
  onStart: (name: string) => void;
  onJoin: (code: string) => void;
  onOpen: (code: string) => void;
  onBrowse: () => void;
  onSolo: () => void;
  onGame: (id: string) => void;
  busy: boolean;
  theme: ThemeName;
  setTheme: (t: ThemeName) => void;
}) {
  const [joinCode, setJoinCode] = useState('');
  const themeLabels: Record<ThemeName, string> = useMemo(
    () => ({ ink: t.themeInk, paper: t.themePaper, midnight: t.themeMidnight, sand: t.themeSand, neon: t.themeNeon, brutal: t.themeBrutal, terminal: t.themeTerminal, candy: t.themeCandy, forest: t.themeForest, newsprint: t.themeNewsprint, amber: t.themeAmber, ocean: t.themeOcean, sunset: t.themeSunset, arctic: t.themeArctic, blueprint: t.themeBlueprint, handheld: t.themeHandheld }),
    [t],
  );
  const [tipOpen, setTipOpen] = useState(() => { try { return !localStorage.getItem('cc.tip1'); } catch { return false; } });

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">ChanceClub</p>
          <h1 className="display">{t.heroTitle}</h1>
          <p className="lead">{t.heroLead}</p>
          {tipOpen && (
            <p className="tip-line" onClick={() => { setTipOpen(false); try { localStorage.setItem('cc.tip1', '1'); } catch { /* ignore */ } }}>
              <Glyph name="bulb" size={18} /> <span style={{ flex: 1 }}>{t.firstTip}</span> <Glyph name="close" size={16} />
            </p>
          )}
          <div className="hero-actions">
            <Btn size="lg" disabled={busy} onClick={() => onStart(t.partyNamePh)}>{t.playFriends}</Btn>
            <Btn size="lg" variant="ghost" onClick={onSolo}>{t.playSolo}</Btn>
          </div>
          <div className="row gap-8" style={{ marginTop: 14, alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <Field label={t.joinParty} value={joinCode} onChange={(value) => setJoinCode(value.toUpperCase())} placeholder={t.codePh} maxLength={12} />
            </div>
            <Btn variant="soft" disabled={busy || joinCode.trim().length < 4} onClick={() => { if (!identity && guestName.trim().length < 2) window.location.hash = `#/party/${joinCode.trim().toUpperCase()}`; else onJoin(joinCode); }}>{t.joinAction}</Btn>
          </div>
          {!identity && (
            <div style={{ marginTop: 10 }}>
              <Field label={t.nameOptional} value={guestName} onChange={setGuestName} placeholder={t.guestNamePh} maxLength={60} />
            </div>
          )}
          <div className="hero-meta">
            <span><Glyph name="check" size={14} /> {t.hostedFree}</span>
            <span><Glyph name="check" size={14} /> {t.noAccount}</span>
            <span><Glyph name="check" size={14} /> {t.instant}</span>
          </div>
        </div>
        <div className="hero-art">
          <Die3D size={150} hint={t.dieHint} />
        </div>
      </section>

      <section className="section how">
        <div className="section-head">
          <h2 className="h1">{t.howItWorks}</h2>
        </div>
        <p className="lead">{t.whatBody}</p>
        <div className="band">
          {[
            { n: '01', title: t.step1T, body: t.step1B },
            { n: '02', title: t.step2T, body: t.step2B },
            { n: '03', title: t.step3T, body: t.step3B },
          ].map((step) => (
            <div className="band-card" key={step.n}>
              <span className="step-num">{step.n}</span>
              <span className="h3">{step.title}</span>
              <span className="caption">{step.body}</span>
            </div>
          ))}
        </div>
        <div className="band">
          {[
            { title: t.moreRoomT, body: t.moreRoomB },
            { title: t.moreGamesT, body: t.moreGamesB },
            { title: t.moreRankT, body: t.moreRankB },
          ].map((item) => (
            <div className="band-card" key={item.title}>
              <span className="h3">{item.title}</span>
              <span className="caption">{item.body}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-title"><h2 className="h1">{t.allGames}</h2></div>
        <GameCylinder t={t} onGame={onGame} />
      </section>

      <section className="section">
        <GamePicker t={t} onGame={onGame} />
      </section>

      <section className="section">
        <div className="section-title">
          <div className="stack gap-4">
            <h2 className="h1">{t.themesTitle}</h2>
            <p className="section-sub">{t.themesHint}</p>
          </div>
        </div>
        <div className="theme-grid">
          {THEMES.map((option) => (
            <button key={option.id} className="theme-swatch" data-on={theme === option.id} onClick={() => setTheme(option.id)} aria-pressed={theme === option.id}>
              <span className="swatch-preview" style={{ background: option.bg }}>
                <span className="swatch-chip" style={{ background: option.ink }} />
                <span className="swatch-chip" style={{ background: option.surface }} />
              </span>
              <span className="swatch-name">{themeLabels[option.id]}</span>
            </button>
          ))}
        </div>
      </section>

      {parties.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="h1">{t.yourParties}</h2>
          </div>
          <div className="game-grid stagger">
            {parties.map((party) => (
              <button key={party.code} className="game-card" onClick={() => onOpen(party.code)}>
                <span className="badge">{party.status === 'playing' ? t.multiplayer : t.lobby}</span>
                <span className="glyph"><Glyph name="party" /></span>
                <span className="name">{party.name}</span>
                <span className="cat">{party.code} · {party.players.length} {party.players.length === 1 ? t.playerOne : lcw(t.members)}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <footer className="home-footer">
        <p className="caption home-tagline">CHANCECLUB · PLAY MORE, SCROLL LESS</p>
        <a className="footer-link" href="#/bugs">{t.bugsLink}</a>
        <a className="credit" href="https://aawal-code.github.io/" target="_blank" rel="noopener noreferrer">
          <span className="credit-dot" aria-hidden="true" />
          <span className="credit-text">
            {t.madeBy} <span className="credit-name">aawal</span>
          </span>
          <Glyph name="arrow" size={13} />
        </a>
      </footer>
    </div>
  );
}
