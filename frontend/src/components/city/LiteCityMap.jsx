const positions = {
  townhall: [50, 48], nsp: [28, 25], state: [72, 24], watch: [86, 48],
  private: [14, 48], library: [28, 75], opportunities: [72, 76], cafeteria: [50, 86],
};

export const LiteCityMap = ({ buildings, onSelectBuilding }) => (
  <div className="lite-map" data-testid="lite-two-dimensional-city-view">
    <div className="lite-map__grid" aria-hidden="true" />
    <div className="lite-map__orbit" aria-hidden="true" />
    <div className="lite-map__water" aria-hidden="true" />
    {buildings.map((building) => {
      const [left, top] = positions[building.id];
      return (
        <button
          key={building.id}
          type="button"
          className={`lite-landmark lite-landmark--${building.kind}`}
          style={{ left: `${left}%`, top: `${top}%`, "--accent": building.accent }}
          data-testid={`lite-building-${building.id}-button`}
          onClick={() => onSelectBuilding(building.id)}
        >
          <span data-testid={`lite-building-${building.id}-name`}>{building.name}</span>
          <strong data-testid={`lite-building-${building.id}-status`}>{building.status}</strong>
        </button>
      );
    })}
    <p className="lite-map__label" data-testid="lite-map-status">Lite 2D city · all audit data remains available</p>
  </div>
);