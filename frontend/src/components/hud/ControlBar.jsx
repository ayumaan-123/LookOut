import { Eye, Pause, Play, RotateCcw } from "lucide-react";

export const ControlBar = ({ status, mode, setMode, paused, setPaused, speed, setSpeed, restart, onViewPlan }) => (
  <section className="hud-card control-bar" data-testid="run-control-bar">
    <div className="run-status" data-testid="run-status-text">
      <span className={`status-dot status-dot--${mode}`} />
      {status}
    </div>
    <div className="segmented" data-testid="data-mode-controls">
      {["live", "replay", "mock"].map((item) => (
        <button
          key={item}
          type="button"
          className={mode === item ? "is-active" : ""}
          data-testid={`mode-${item}-button`}
          onClick={() => setMode(item)}
        >
          {item[0].toUpperCase() + item.slice(1)}
        </button>
      ))}
    </div>
    <div className="control-actions">
      <button type="button" className="icon-text-button" data-testid="restart-run-button" onClick={restart}>
        <RotateCcw size={15} /> Restart run
      </button>
      <button type="button" className="icon-text-button" data-testid="pause-run-button" onClick={() => setPaused(!paused)}>
        {paused ? <Play size={15} /> : <Pause size={15} />} {paused ? "Resume" : "Pause"}
      </button>
    </div>
    <div className="speed-controls" data-testid="speed-controls">
      {[1, 2, 4].map((value) => (
        <button
          key={value}
          type="button"
          className={speed === value ? "is-active" : ""}
          data-testid={`speed-${value}x-button`}
          onClick={() => setSpeed(value)}
        >
          {value}x
        </button>
      ))}
    </div>
    <button type="button" className="primary-button" data-testid="view-plan-button" onClick={onViewPlan}>
      <Eye size={16} /> View plan
    </button>
  </section>
);