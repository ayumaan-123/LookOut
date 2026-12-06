import { ChevronDown, ChevronUp, Radio } from "lucide-react";

export const EventLog = ({ events, expanded, setExpanded }) => (
  <section className={`hud-card event-log ${expanded ? "is-expanded" : ""}`} data-testid="event-log-panel">
    <button
      type="button"
      className="event-log__header"
      data-testid="event-log-toggle-button"
      onClick={() => setExpanded(!expanded)}
    >
      <span><Radio size={15} /> Event log <em data-testid="event-log-count">{events.length}</em></span>
      {expanded ? <ChevronDown size={17} /> : <ChevronUp size={17} />}
    </button>
    {expanded && (
      <div className="event-log__stream" data-testid="event-log-stream" aria-live="polite">
        {[...events].reverse().map((event) => (
          <div className="event-row" key={event.id} data-testid={`event-${event.id}`}>
            <time data-testid={`event-${event.id}-time`}>{event.time}</time>
            <p data-testid={`event-${event.id}-message`}><strong>{event.agent}</strong> {event.text}</p>
          </div>
        ))}
      </div>
    )}
  </section>
);