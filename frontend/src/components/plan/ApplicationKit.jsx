import { ExternalLink, FileCheck2, ListChecks, ShieldCheck } from "lucide-react";

export const ApplicationKit = ({ item }) => (
  <article className="application-kit" data-testid={`application-kit-${item.id}`}>
    <header>
      <p className="eyebrow">Read-only kit</p>
      <h3 data-testid={`application-kit-${item.id}-title`}>{item.title}</h3>
      <a href={item.sourceUrl} target="_blank" rel="noreferrer" data-testid={`application-kit-${item.id}-source-link`}>
        Open source <ExternalLink size={14} />
      </a>
    </header>
    <div className="kit-section">
      <h4><FileCheck2 size={16} /> Required documents</h4>
      <ul data-testid={`application-kit-${item.id}-documents`}>{item.documents.map((text) => <li key={text}>{text}</li>)}</ul>
    </div>
    <div className="kit-section">
      <h4><ShieldCheck size={16} /> Eligibility to confirm</h4>
      <ul data-testid={`application-kit-${item.id}-criteria`}>{item.criteria.map((text) => <li key={text}>{text}</li>)}</ul>
    </div>
    <div className="kit-section">
      <h4><ListChecks size={16} /> Official portal steps</h4>
      <ol data-testid={`application-kit-${item.id}-steps`}>{item.steps.map((text) => <li key={text}>{text}</li>)}</ol>
    </div>
  </article>
);