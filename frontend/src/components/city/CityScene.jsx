import { useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { SceneAtmosphere } from "./SceneAtmosphere";
import { CityGround } from "./CityGround";
import { Landmark } from "./Landmark";
import { OfficeAgents } from "./OfficeAgents";
import { BadgeProjector } from "./BadgeProjector";

export const CityScene = ({ active, buildings, theme, paused, speed, runId, onSelectBuilding }) => {
  const badgeRefs = useRef({});
  return (
    <div className="city-canvas" data-testid="three-dimensional-city-view">
    <Canvas
      shadows="basic"
      frameloop={active ? "always" : "demand"}
      dpr={[1, 1.5]}
      camera={{ position: [15, 12, 19], fov: 42, near: 0.1, far: 80 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <SceneAtmosphere theme={theme} />
      <CityGround theme={theme} paused={paused} speed={speed} runId={runId} />
      {buildings.map((building) => (
        <Landmark key={building.id} building={building} theme={theme} />
      ))}
      <OfficeAgents paused={paused} speed={speed} runId={runId} />
      <BadgeProjector badgeRefs={badgeRefs} buildings={buildings} />
    </Canvas>
    <div className="city-badge-layer" data-testid="city-building-status-layer">
      {buildings.map((building) => {
        return (
          <button
            key={building.id}
            ref={(node) => { badgeRefs.current[building.id] = node; }}
            type="button"
            className="city-badge"
            data-testid={`building-${building.id}-button`}
            onClick={() => onSelectBuilding(building.id)}
          >
            <span data-testid={`building-${building.id}-name`}>{building.name}</span>
            <strong data-testid={`building-${building.id}-status`}>{building.status}</strong>
          </button>
        );
      })}
    </div>
  </div>
  );
};