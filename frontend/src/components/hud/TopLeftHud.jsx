import { History, Network, UserRound } from "lucide-react";

const themes = ["day", "night", "dusk", "cycle"];

export const TopLeftHud = ({ profileSummary, themeMode, setThemeMode, onSystem, onHistory, onProfile }) => (
  <section className="hud-card identity-hud" data-testid="lookout-identity-panel">
    <div className="brand-lockup">
      <div className="brand-mark" aria-hidden="true"><span /></div>
      <div>
        <p className="eyebrow" data-testid="lookout-product-label">Opportunity intelligence</p>
        <h1 data-testid="lookout-title">Lookout</h1>
      </div>
    </div>
    <p className="profile-summary" data-testid="active-profile-summary">{profileSummary}</p>
    <div className="theme-controls" data-testid="theme-controls">
      {themes.map((theme) => (
        <button
          key={theme}
          type="button"
          className={`pill-button ${themeMode === theme ? "is-active" : ""}`}
          data-testid={`theme-${theme}-button`}
          onClick={() => setThemeMode(theme)}
        >
          {theme[0].toUpperCase() + theme.slice(1)}
        </button>
      ))}
    </div>
    <div className="utility-controls">
      <button type="button" className="text-button" data-testid="system-view-button" onClick={onSystem}>
        <Network size={15} /> System view
      </button>
      <button type="button" className="text-button" data-testid="history-button" onClick={onHistory}>
        <History size={15} /> History
      </button>
      <button type="button" className="text-button" data-testid="profile-button" onClick={onProfile}>
        <UserRound size={15} /> Your profile
      </button>
    </div>
  </section>
);