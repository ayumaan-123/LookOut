import { LANDMARKS } from './layout.js';
import { placeName } from '../ui/agentStyle.js';

const pct = (value) => `${((value + 38) / 76) * 100}%`;
const CORE_AGENTS = new Set(['mayor', 'nsp-scout', 'mahadbt-scout', 'foundations-scout']);

export default function LiteCity({ state, selected, onSelect }) {
  return (
    <section className="litecity" aria-label="Lite 2D Lookout city" data-testid="lite-city-fallback">
      <div className="litecity__roads" aria-hidden />
      {LANDMARKS.map((landmark) => {
        const building = state.buildings[landmark.id];
        return (
          <button
            key={landmark.id}
            type="button"
            className={`litecity__building${selected?.type === 'building' && selected.id === landmark.id ? ' is-selected' : ''}`}
            style={{ left: pct(landmark.x), top: pct(landmark.z) }}
            onClick={() => onSelect({ type: 'building', id: landmark.id })}
          >
            <span>{landmark.icon}</span>
            <strong>{landmark.short}</strong>
            <small>{building?.status ?? 'idle'}</small>
          </button>
        );
      })}
      <aside className="litecity__agents" aria-label="Office agents">
        <b>Office agents</b>
        {state.agentOrder.filter((id) => CORE_AGENTS.has(id)).map((id) => {
          const agent = state.agents[id];
          return <button key={id} type="button" onClick={() => onSelect({ type: 'agent', id })}><strong>{agent.name}</strong><span>{agent.status} · {placeName(agent.target)}</span></button>;
        })}
      </aside>
      <p className="litecity__notice">3D is unavailable on this device. Lite city mode keeps every workflow accessible.</p>
    </section>
  );
}