import { Activity, Bot, Database, X } from "lucide-react";

export const SystemPanel = ({ open, onClose, progress, liveState }) => {
  if (!open) return null;
  const checks = [
    { icon: Database, label: "Replay sources", value: `${Math.min(4, Math.floor(progress * 4))} / 4 processed` },
    { icon: Bot, label: "Office agents", value: "4 active" },
    { icon: Activity, label: "Run progress", value: `${Math.round(progress * 100)}%` },
  ];
  return (
    <aside className="hud-card system-panel" data-testid="system-panel">
      <div className="system-panel__header">
        <div><p className="eyebrow">System view</p><h2 data-testid="system-panel-title">Audit network</h2></div>
        <button type="button" className="icon-button" data-testid="system-panel-close-button" onClick={onClose} aria-label="Close system view"><X size={17} /></button>
      </div>
      {checks.map(({ icon: Icon, label, value }) => (
        <div className="system-metric" key={label} data-testid={`system-${label.toLowerCase().replaceAll(" ", "-")}`}>
          <Icon size={16} /><span>{label}</span><strong>{value}</strong>
        </div>
      ))}
      <p className={`connector-state connector-state--${liveState}`} data-testid="live-connector-state">
        TinyFish connector · {liveState === "success" ? "available" : liveState === "loading" ? "checking" : "standby"}
      </p>
    </aside>
  );
};