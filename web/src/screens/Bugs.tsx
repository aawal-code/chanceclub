import type { Strings } from '../i18n';
import { Trophy } from '../components/Trophy';
import { bugHunters } from '../data/bugHunters';

const SLOTS = 8;

export default function Bugs({ t }: { t: Strings }) {
  const empty = Math.max(SLOTS - bugHunters.length, 3);
  return (
    <div className="stage fade-up stack gap-16 wall">
      <section className="wall-hero">
        <Trophy size={72} />
        <p className="eyebrow wall-eyebrow">{t.bugsTitle}</p>
        <h1 className="wall-title">{t.bugsWall}</h1>
        <p className="wall-perk">{t.bugsPerk}</p>
        <p className="caption wall-intro">{t.bugsIntro}</p>
        <a className="wall-cta" href="https://www.instagram.com/1.chanceclub/" target="_blank" rel="noopener noreferrer">{t.bugsCta}</a>
      </section>

      <ol className="wall-steps">
        {[t.bugsStep1, t.bugsStep2, t.bugsStep3].map((s, i) => (
          <li key={i}><span className="wall-step-n">{i + 1}</span><span>{s}</span></li>
        ))}
      </ol>

      <ul className="wall-slots">
        {bugHunters.map((h) => {
          const name = typeof h === 'string' ? h : h.name;
          const ig = typeof h === 'string' ? '' : (h.ig || '').replace(/^@/, '');
          return (
            <li key={name} className="wall-slot filled">
              <Trophy size={18} />
              {ig ? <a href={`https://www.instagram.com/${ig}/`} target="_blank" rel="noopener noreferrer"><span>{name}</span></a> : <span>{name}</span>}
            </li>
          );
        })}
        {Array.from({ length: empty }).map((_, i) => (
          <li key={'e' + i} className="wall-slot"><span>{t.bugsSlot}</span></li>
        ))}
      </ul>
    </div>
  );
}
