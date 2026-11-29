import type { Strings } from '../i18n';
import { Card } from '../components/ui';
import { bugHunters } from '../data/bugHunters';

export default function Bugs({ t }: { t: Strings }) {
  return (
    <div className="stage fade-up stack gap-16">
      <div className="stack gap-6">
        <p className="eyebrow">{t.bugsTitle}</p>
        <h1 className="h1">{t.bugsTitle}</h1>
        <p className="caption">{t.bugsIntro}</p>
      </div>
      <Card>
        {bugHunters.length === 0 ? (
          <p className="caption">{t.bugsEmpty}</p>
        ) : (
          <ul className="bug-list">
            {bugHunters.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
