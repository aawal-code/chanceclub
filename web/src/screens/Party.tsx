import { GAME_GROUPS, TOURNAMENT_POOL } from '../games/meta';
import { friendlyError } from '../friendly';
import { QR } from '../components/QR';
import { Avatar, FounderMark, AVATAR_PRESETS } from '../components/Avatar';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, getAvatarPreset, setAvatarPreset, type Party } from '../api';
import TournamentCard from './TournamentCard';
import type { Locale, Strings } from '../i18n';
import { lcw } from '../i18n';
import { Glyph } from '../components/brand';
import { SetupForm, buildTeams, defaultSetup } from '../games/Bracket';
import type { SetupState } from '../games/Bracket';
import { Btn, Card, CopyButton, Field, Seg, useToast } from '../components/ui';
import { FirstGuide, GameWords, OWN_GAMES_LIST, RequestsBar, WaitingRoom } from '../components/PartyFlow';


/** "Friday night", "Sunday night": the party is named after the day it is played. */
export function dayPartyName(t: Strings, locale: Locale): string {
  let day = '';
  try { day = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : locale, { weekday: 'long' }).format(new Date()); } catch { /* ignore */ }
  return day ? t.partyNameDay.replace('{day}', day) : t.partyNamePh;
}

/** A guest gets a random face the first time, so two friends do not look the same. */
function useFirstAvatar(enabled: boolean) {
  const touched = useRef(false);
  const [preset, setPreset] = useState<string | null>(() => {
    const saved = getAvatarPreset();
    if (saved || !enabled) return saved;
    const random = AVATAR_PRESETS[Math.floor(Math.random() * AVATAR_PRESETS.length)];
    setAvatarPreset(random);
    return random;
  });
  const avoid = (other: string | null) => {
    if (!enabled || !other || preset !== other || touched.current) return;
    const options = AVATAR_PRESETS.filter((x) => x !== other);
    const next = options[Math.floor(Math.random() * options.length)];
    setAvatarPreset(next); setPreset(next);
  };
  return { preset, show: enabled, avoid, pick: (value: string) => { touched.current = true; setAvatarPreset(value); setPreset(value); } };
}

function AvatarRow({ t, preset, onPick }: { t: Strings; preset: string | null; onPick: (value: string) => void }) {
  return (
    <div className="stack gap-6">
      <p className="caption">{t.pickAvatar}</p>
      <div className="avatar-row">
        {AVATAR_PRESETS.map((value) => (
          <button key={value} type="button" className="avatar-pick" data-selected={preset === value} onClick={() => onPick(value)} aria-label={value}>
            <Avatar avatar={{ preset: value, custom: false, url: null } as any} name="" size={40} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** A small dot. Words only when the connection is really bad, and never for someone alone. */
function ConnDot({ rtt, online, alone, label }: { rtt: number | null | undefined; online: boolean; alone: boolean; label: string }) {
  const bad = online && typeof rtt === 'number' && rtt >= 2500 && !alone;
  const color = !online ? '#adb5bd' : bad ? '#e03131' : typeof rtt === 'number' && rtt >= 900 && !alone ? '#f08c00' : '#2f9e44';
  return (
    <span className="row gap-4 center" style={{ fontSize: 11, color: 'var(--muted)', display: 'inline-flex' }} title={typeof rtt === 'number' ? `${rtt} ms` : undefined}>
      <span style={{ width: 8, height: 8, borderRadius: 99, background: color, display: 'inline-block' }} />
      {bad ? label : null}
    </span>
  );
}

const GAMES = ['wordle', 'draw', 'bracket', 'trivia', 'charades', 'whoami', 'imposter', 'wordbomb', 'truths', 'neverhave', 'wyr', 'likely', 'categories', 'dice', 'coin', 'wheel', 'number', 'yesno'];

export default function PartyScreen({
  t, locale, identity, guestName, setGuestName, parties, activeParty, busy, initialCode,
  onCreate, onJoin, onOpen, onReady, onStart, onLeave, onOpenGame, onSignIn, onTournament, onRename, onLeaveGroup,
  pending, onClaim, onCancelPending, onDecide, onHost, onKick,
}: {
  pending: { code: string; status: 'pending' | 'denied' } | null;
  onClaim: (code: string, playerId: string) => void;
  onCancelPending: () => void;
  onDecide: (id: string, action: 'approve' | 'deny') => void;
  onHost: (playerId: string) => void;
  onKick: (playerId: string, ban: boolean) => void;
  t: Strings;
  locale: Locale;
  identity: { kind: 'user' | 'guest'; name: string } | null;
  guestName: string;
  setGuestName: (name: string) => void;
  parties: Party[];
  activeParty: Party | null;
  busy: boolean;
  initialCode?: string;
  onCreate: (name: string) => void;
  onJoin: (code: string) => void;
  onOpen: (code: string) => void;
  onReady: (ready: boolean) => void;
  onStart: (game: string, opts?: { entries?: string[]; eliminate?: boolean; teams?: { name: string; members: string[] }[] }) => void;
  onLeave: () => void;
  onOpenGame: () => void;
  onSignIn: () => void;
  onTournament: (party: Party, started?: boolean) => void;
  onRename: (party: Party) => void;
  onLeaveGroup: (code: string) => void;
}) {
  const toast = useToast();
  const [kickTarget, setKickTarget] = useState<{ id: string; name: string } | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);
  const [partyName, setPartyName] = useState('');
  const [hostName, setHostName] = useState<string | null>(null);
  const face = useFirstAvatar(!identity || identity.kind === 'guest');
  const [joinCode, setJoinCode] = useState(initialCode || '');
  const [picked, setPicked] = useState('wordle');
  const [wheelText, setWheelText] = useState('');
  const [bSetup, setBSetup] = useState<SetupState>(defaultSetup);
  const [wheelMode, setWheelMode] = useState<'keep' | 'remove'>('keep');
  const [mode, setMode] = useState<'one' | 'tour'>('one');
  const [tourPicked, setTourPicked] = useState<string[]>([]);
  const [tourBusy, setTourBusy] = useState(false);

  useEffect(() => {
    if (initialCode) setJoinCode(initialCode.toUpperCase());
  }, [initialCode]);
  useEffect(() => {
    setHostName(null);
    if (!initialCode || initialCode.length < 4) return;
    let live = true;
    api.peekParty(initialCode).then((r) => { if (!live) return; setHostName(r.data.host); face.avoid(r.data.host_preset || null); }).catch(() => { /* ignore */ });
    return () => { live = false; };
  }, [initialCode]);

  /* ---------- waiting for a host to let me in ---------- */
  if (pending && !activeParty) {
    return <WaitingRoom t={t} code={pending.code} status={pending.status} onClaim={(id) => onClaim(pending.code, id)} onCancel={onCancelPending} />;
  }

  /* ---------- lobby ---------- */
  if (activeParty && activeParty.status === 'lobby') {
    const me = activeParty.members.find((member) => member.id === activeParty.self_player_id);
    const present = activeParty.members.filter((member) => member.online || member.is_host);
    const everyoneReady = present.every((member) => member.ready);
    const canStart = activeParty.is_host && present.length >= 2 && everyoneReady;
    const invite = `${window.location.origin}${window.location.pathname}#/party/${activeParty.code}`;
    const hostMember = activeParty.members.find((member) => member.is_host);
    const noTournament = !(activeParty.tournament && activeParty.tournament.status === 'active');
    const status = present.length < 2 ? t.stNeedFriends : !everyoneReady ? t.stNeedReady : t.stReadyGo;
    const startLabel = canStart ? t.startGame : present.length < 2 ? t.btnNeedPlayer : t.btnNeedReady;
    const doStart = () => onStart(picked, picked === 'bracket' ? { teams: buildTeams(bSetup, activeParty.members.map((x) => x.name)) } : picked === 'wheel' ? { entries: wheelText.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 24), eliminate: wheelMode === 'remove' } : undefined);

    const startTournament = async () => {
      setTourBusy(true);
      try {
        await api.tournamentCreate(activeParty.code, tourPicked, tourPicked.length);
        const r = await api.tournamentAct(activeParty.code, 'next', { locale });
        onTournament(r.data, true);
      } catch (e: any) { toast(friendlyError(e, t)); } finally { setTourBusy(false); }
    };
    const tourLabel = !canStart ? startLabel : tourPicked.length < 2 ? t.tourNeedTwo : t.tourStart;
    const togglePick = (game: string) => setTourPicked((list) => (list.includes(game) ? list.filter((x) => x !== game) : [...list, game]));
    const inTour = mode === 'tour';
    const saveRename = async () => {
      const name = renameValue.trim();
      if (!name || renameBusy) return;
      setRenameBusy(true);
      try {
        const r = await api.renameParty(activeParty.code, name);
        onRename(r.data);
        setRenaming(false);
        toast(t.saved);
      } catch (e: any) { toast(friendlyError(e, t)); } finally { setRenameBusy(false); }
    };

    return (
      <div className="lobby fade-up">
        <div className="stack gap-16">
          <RequestsBar t={t} party={activeParty} onDecide={onDecide} />
          <Card pad="lg" className="stack gap-16">
            <div className="row between center wrap gap-10">
              <div className="stack gap-4" style={{ flex: 1, minWidth: 0 }}>
                <p className="eyebrow">{t.lobby}</p>
                {renaming ? (
                  <div className="row gap-8 wrap" style={{ alignItems: 'flex-end' }}>
                    <div style={{ flex: 1, minWidth: 180 }}><Field label={t.partyName} value={renameValue} onChange={setRenameValue} placeholder={t.partyNamePh} maxLength={80} /></div>
                    <Btn size="sm" disabled={renameBusy || renameValue.trim().length === 0} onClick={saveRename}>{t.save}</Btn>
                    <Btn size="sm" variant="ghost" disabled={renameBusy} onClick={() => setRenaming(false)}>{t.pendCancel}</Btn>
                  </div>
                ) : (
                  <div className="row gap-8 center">
                    <h1 className="h1">{activeParty.name}</h1>
                    {activeParty.is_host && <button className="icon-btn" aria-label={t.renameParty} title={t.renameParty} onClick={() => { setRenameValue(activeParty.name); setRenaming(true); }}><Glyph name="pen" size={15} /></button>}
                  </div>
                )}
              </div>
              <span className="seg" style={{ padding: '6px 14px' }}>
                <b style={{ fontSize: 12, letterSpacing: '.08em' }}>{activeParty.members.length} {activeParty.members.length === 1 ? t.playerOne : lcw(t.members)}</b>
              </span>
            </div>

            {activeParty.is_host && (
              <div className="code-block">
                <div className="stack gap-4">
                  <p className="caption">{t.invite}</p>
                  <span className="code-value">{activeParty.code}</span>
                </div>
                <div className="row gap-8 wrap" style={{ alignItems: 'center' }}>
                  <div className="stack gap-4" style={{ alignItems: 'center' }}><QR value={invite} size={112} label={t.scanToJoin} /><span className="caption" style={{ fontSize: 11 }}>{t.scanToJoin}</span></div>
                  <CopyButton value={invite} label={t.copyLink} onCopied={() => toast(t.copied)} />
                  <Btn size="sm" variant="soft" onClick={async () => {
                    try {
                      if ((navigator as any).share) await (navigator as any).share({ title: 'ChanceClub', text: `${t.shareText} (${activeParty.code})`, url: invite });
                      else { await navigator.clipboard.writeText(invite); toast(t.copied); }
                    } catch { /* cancelled */ }
                  }}>{t.shareInvite}</Btn>
                </div>
              </div>
            )}

            <p className="status-line">{activeParty.is_host ? status : t.waitHost.replace('{host}', hostMember?.name || '')}</p>

            <div className="stack gap-4">
              <p className="caption">{t.members}</p>
              {kickTarget && createPortal(
                <div className="kick-scrim" onClick={() => setKickTarget(null)}>
                  <div className="kick-card stack gap-14" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                    <h3 className="h3">{t.kickTitle.replace('{name}', kickTarget.name)}</h3>
                    <div className="stack gap-8">
                      <Btn variant="solid" onClick={() => { onKick(kickTarget.id, false); setKickTarget(null); }}>{t.kickKeep}</Btn>
                      <Btn variant="ghost" onClick={() => { onKick(kickTarget.id, true); setKickTarget(null); }}>{t.kickBan}</Btn>
                      <Btn variant="ghost" onClick={() => setKickTarget(null)}>{t.kickCancel}</Btn>
                    </div>
                  </div>
                </div>,
                document.body
              )}
              {activeParty.members.map((member) => (
                <div key={member.id} className="member">
                  <Avatar avatar={member.avatar} name={member.name} size={38} />
                  <div className="grow stack">
                    <span className="name">
                      {member.name}<FounderMark avatar={member.avatar} label={t.founder} />
                      {member.is_host ? <span className="caption" style={{ marginLeft: 8 }}>· {t.host}</span> : null}
                      {member.id === activeParty.self_player_id ? <span className="caption" style={{ marginLeft: 8 }}>· {t.you}</span> : null}
                    </span>
                    <span className="meta">{member.online ? t.connected : <span className="sit-out">{t.sittingOut}</span>} · {member.ready ? <span className="ready-pop"><Glyph name="check" size={13} /> {t.ready}</span> : t.notReady} · <ConnDot rtt={member.rtt} online={member.online} alone={activeParty.members.length < 2} label={t.slowConn} /></span>
                  </div>
                  {activeParty.is_host && !member.is_host ? <Btn size="sm" variant="ghost" onClick={() => onHost(member.id)}>{t.makeHost}</Btn> : null}
                  {activeParty.is_host && !member.is_host ? <Btn size="sm" variant="ghost" onClick={() => setKickTarget({ id: member.id, name: member.name })}>{t.kickBtn}</Btn> : null}
                  <span className="mono" style={{ fontWeight: 700 }}>{member.score}</span>
                </div>
              ))}
            </div>

            <div className="row gap-10 wrap">
              <Btn variant={me?.ready ? 'ghost' : 'solid'} onClick={() => onReady(!me?.ready)}>
                {me?.ready ? t.notReady : t.ready}
              </Btn>
              <Btn variant="ghost" onClick={onLeave}>{t.leave}</Btn>
            </div>
          </Card>

          {activeParty.is_host && noTournament && (
            <Card pad="lg" className="stack gap-12">
              <div className="section-head">
                <h2 className="h2">{t.chooseGame}</h2>
              </div>
              <Seg value={mode} onChange={setMode} options={[{ value: 'one', label: t.modeOne }, { value: 'tour', label: t.modeTour }]} />
              {inTour && (
                <div className="row between center wrap gap-8">
                  <p className="caption grow">{t.tourPick}</p>
                  <Btn size="sm" variant="ghost" onClick={() => setTourPicked(tourPicked.length === TOURNAMENT_POOL.length ? [] : [...TOURNAMENT_POOL])}>{t.tourAll}</Btn>
                </div>
              )}
              {GAME_GROUPS.map((grp) => {
                const ids = GAMES.filter((g) => grp.ids.includes(g) && (!inTour || TOURNAMENT_POOL.includes(g)));
                if (ids.length === 0) return null;
                return (
                <div key={grp.key} className="stack gap-8">
                  <p className="caption" style={{ fontWeight: 700 }}>{t[grp.key]}</p>
                  <div className="game-grid">
                    {ids.map((game) => {
                      const sel = inTour ? tourPicked.includes(game) : picked === game;
                      return (
                      <button
                        key={game}
                        className="game-card"
                        data-selected={sel}
                        onClick={() => (inTour ? togglePick(game) : setPicked(game))}
                        style={sel ? { borderColor: 'var(--ink)', background: 'var(--surface-2)' } : undefined}
                      >
                        {inTour && sel ? <span className="pick-order mono">{tourPicked.indexOf(game) + 1}</span> : null}
                        <span className="glyph"><Glyph name={game} /></span>
                        <span className="name">{t.gameNames[game]}</span>
                        <span className="desc">{t.gameDesc[game]}</span>
                      </button>
                      );
                    })}
                  </div>
                </div>
                );
              })}
              {!inTour && picked === 'bracket' && <SetupForm t={t} setup={bSetup} onChange={setBSetup} hint={t.bracketPartyHint} />}
              {!inTour && picked === 'wheel' && (
                <div className="stack gap-10">
                  <label className="field">
                    <span>{t.wheelEntries}</span>
                    <textarea className="input" rows={5} value={wheelText} placeholder={t.wheelPartyHint} onChange={(e) => setWheelText(e.target.value)} />
                  </label>
                  <p className="caption">{t.wheelMode}</p>
                  <Seg value={wheelMode} onChange={setWheelMode} options={[{ value: 'keep', label: t.wheelKeep }, { value: 'remove', label: t.wheelRemove }]} />
                </div>
              )}
              {!inTour && OWN_GAMES_LIST.includes(picked) && <GameWords key={picked} t={t} party={activeParty} game={picked} />}
              <div className="sticky-start">
                {inTour
                  ? <Btn size="lg" disabled={!canStart || busy || tourBusy || tourPicked.length < 2} onClick={startTournament}>{tourLabel}</Btn>
                  : <Btn size="lg" disabled={!canStart || busy} onClick={doStart}>{startLabel}</Btn>}
              </div>
            </Card>
          )}

          {activeParty.tournament && <TournamentCard t={t} locale={locale} party={activeParty} onParty={onTournament} />}
          {activeParty.is_host && (
            <details className="more-options">
              <summary>{t.moreOptions}</summary>
              <div className="stack gap-12" style={{ marginTop: 12 }}>
                <div><Btn variant="ghost" onClick={() => { if (window.confirm(t.deleteConfirm)) { onLeaveGroup(activeParty.code); onLeave(); } }}>{t.deleteParty}</Btn></div>
              </div>
            </details>
          )}
        </div>

        <div className="stack gap-16">
          {parties.filter((party) => party.code !== activeParty.code).length > 0 && (
            <Card className="stack gap-10">
              <h3 className="h3">{t.yourParties}</h3>
              {parties.filter((party) => party.code !== activeParty.code).map((party) => (
                <button key={party.code} className="member" onClick={() => onOpen(party.code)} style={{ border: 0, background: 'none', textAlign: 'left', cursor: 'pointer' }}>
                  <span className="avatar-chip">{party.name.charAt(0).toUpperCase()}</span>
                  <div className="grow stack">
                    <span className="name">{party.name}</span>
                    <span className="meta">{party.code} · {party.status === 'playing' ? t.multiplayer : t.lobby} · {party.players.length} {party.players.length === 1 ? t.playerOne : lcw(t.members)}</span>
                  </div>
                  <Glyph name="arrow" size={18} />
                </button>
              ))}
            </Card>
          )}
        </div>
      </div>
    );
  }

  /* ---------- game in progress ---------- */
  if (activeParty && activeParty.status === 'playing') {
    return (
      <div className="fade-up" style={{ maxWidth: 620 }}>
        <RequestsBar t={t} party={activeParty} onDecide={onDecide} />
        <Card pad="lg" className="stack gap-16">
          <p className="eyebrow">{t.round} {activeParty.round?.number ?? 1}</p>
          <h1 className="h1">{activeParty.name}</h1>
          <p className="body">{t.gameNames[activeParty.game || ''] || activeParty.game}</p>
          <div className="row gap-10 wrap">
            <Btn onClick={onOpenGame}>{t.open}<Glyph name="arrow" size={16} /></Btn>
            <Btn variant="ghost" onClick={onLeave}>{t.leave}</Btn>
          </div>
        </Card>
      </div>
    );
  }

  /* ---------- create / join ---------- */
  const needName = !identity && (guestName.trim().length < 2 || /^(Player|Spieler|لاعب)-\d+$/.test(guestName.trim()));
  const isLink = !!initialCode && initialCode.length >= 4;
  return (
    <div className="fade-up stack gap-16" style={{ maxWidth: 560 }}>
      {isLink ? (
        <Card pad="lg" className="stack gap-14">
          <div className="stack gap-6">
            <p className="eyebrow">{t.party}</p>
            <h1 className="h1">{hostName ? t.joinHostTitle.replace('{host}', hostName) : t.joinParty}</h1>
          </div>
          <Field label={t.code} value={joinCode} onChange={(value) => setJoinCode(value.toUpperCase())} placeholder={t.codePh} maxLength={12} />
          {!identity && <Field label={t.yourNameLabel} value={guestName} onChange={setGuestName} placeholder={t.guestNamePh} maxLength={60} />}
          {face.show && <AvatarRow t={t} preset={face.preset} onPick={face.pick} />}
          <Btn size="lg" disabled={busy || joinCode.trim().length < 4 || needName} onClick={() => onJoin(joinCode)}>{needName ? t.nameFirst : t.joinAction}</Btn>
        </Card>
      ) : (
        <Card pad="lg" className="stack gap-14">
          <FirstGuide t={t} />
          <div className="stack gap-6">
            <p className="eyebrow">{t.party}</p>
            <h1 className="h1">{t.startParty}</h1>
          </div>
          {!identity && <Field label={t.yourNameLabel} value={guestName} onChange={setGuestName} placeholder={t.guestNamePh} maxLength={60} />}
          <Field label={t.partyNameOpt} value={partyName} onChange={setPartyName} placeholder={dayPartyName(t, locale)} maxLength={80} />
          {face.show && <AvatarRow t={t} preset={face.preset} onPick={face.pick} />}
          <Btn size="lg" disabled={busy || needName} onClick={() => onCreate(partyName.trim() || dayPartyName(t, locale))}>{needName ? t.nameFirst : t.createLobby}</Btn>
        </Card>
      )}

      {!isLink && (
        <Card pad="lg" className="stack gap-12">
          <h2 className="h3">{t.joinParty}</h2>
          <Field label={t.code} value={joinCode} onChange={(value) => setJoinCode(value.toUpperCase())} placeholder={t.codePh} maxLength={12} />
          <Btn variant="ghost" disabled={busy || joinCode.trim().length < 4} onClick={() => { if (needName) { window.location.hash = `#/party/${joinCode.trim().toUpperCase()}`; } else onJoin(joinCode); }}>{t.joinAction}</Btn>
        </Card>
      )}

      {parties.length > 0 && (
        <Card className="stack gap-8">
          <h3 className="h3">{t.groupsTitle}</h3>
          {parties.map((party) => (
            <div key={party.code} className="member" style={{ alignItems: 'flex-start' }}>
              <button onClick={() => onOpen(party.code)} style={{ border: 0, background: 'none', textAlign: 'start', cursor: 'pointer', display: 'flex', gap: 12, flex: 1, minWidth: 0, color: 'inherit', padding: 0 }}>
                <span className="avatar-chip">{party.name.charAt(0).toUpperCase()}</span>
                <div className="grow stack" style={{ minWidth: 0 }}>
                  <span className="name">{party.name}</span>
                  <span className="meta">{party.members.map((m) => m.name).join(', ')}</span>
                  <span className="meta">
                    {party.status === 'playing' ? t.multiplayer : t.lobby} · {party.games_played ? `${party.games_played}× · ${t.yourWins} ${party.my_wins ?? 0}` : t.noGamesYet}
                    {party.last_played ? ` · ${t.lastPlayed} ${new Date(party.last_played.replace(' ', 'T') + 'Z').toLocaleDateString()}` : ''}
                  </span>
                </div>
              </button>
              <div className="stack gap-6" style={{ alignItems: 'flex-end' }}>
                <Btn size="sm" onClick={() => onOpen(party.code)}>{t.open}</Btn>
                <Btn size="sm" variant="ghost" onClick={() => { if (window.confirm(`${t.leaveGroup}: ${party.name}?`)) onLeaveGroup(party.code); }}>{t.leaveGroup}</Btn>
              </div>
            </div>
          ))}
        </Card>
      )}

      {!identity && (
        <p className="caption">{t.guestNote} <button onClick={onSignIn} style={{ background: 'none', border: 0, color: 'var(--ink)', textDecoration: 'underline', cursor: 'pointer', padding: 0 }}>{t.signIn}</button></p>
      )}
    </div>
  );
}
