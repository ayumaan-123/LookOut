import { AlertTriangle, ArrowUpRight, CalendarDays, CheckCircle2, Clock3 } from "lucide-react";

export const OpportunityCard = ({ item }) => (
  <article className="opportunity-card" data-testid={`opportunity-${item.id}-card`}>
    <div className="opportunity-card__head">
      <div>
        <p className="provider" data-testid={`opportunity-${item.id}-provider`}>{item.provider}</p>
        <h3 data-testid={`opportunity-${item.id}-title`}>{item.title}</h3>
      </div>
      <div className="score" data-testid={`opportunity-${item.id}-score`}>
        <strong>{item.localScore}</strong><span>local fit</span>
      </div>
    </div>
    <p className="score-note" data-testid={`opportunity-${item.id}-score-note`}>Calculated locally from your profile · not source-provided</p>
    <dl className="opportunity-meta">
      <div><CalendarDays size={15} /><dt>Deadline</dt><dd data-testid={`opportunity-${item.id}-deadline`}>{item.deadline || "No deadline listed"}</dd></div>
      <div><Clock3 size={15} /><dt>Last verified</dt><dd data-testid={`opportunity-${item.id}-verified`}>{item.lastVerified}</dd></div>
    </dl>
    <div className="flag-list" data-testid={`opportunity-${item.id}-flags`}>
      {item.flags.map((flag) => <span key={flag}><AlertTriangle size={13} />{flag}</span>)}
    </div>
    <a
      href={item.sourceUrl}
      target="_blank"
      rel="noreferrer"
      className="source-link"
      data-testid={`opportunity-${item.id}-source-link`}
    >
      <CheckCircle2 size={15} /> Official/source page <ArrowUpRight size={15} />
    </a>
    <code className="source-url" data-testid={`opportunity-${item.id}-source-url`}>{item.sourceUrl}</code>
  </article>
);