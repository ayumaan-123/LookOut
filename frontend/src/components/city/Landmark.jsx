import { cityPalette } from "@/data/mockRun";

const BuildingMaterial = ({ accent, theme, metal = false }) => (
  <meshStandardMaterial
    color={theme === "night" ? "#183440" : metal ? "#dae5e6" : "#edf0e8"}
    metalness={metal ? 0.72 : 0.28}
    roughness={metal ? 0.26 : 0.58}
    emissive={accent}
    emissiveIntensity={cityPalette[theme].emissive * 0.08}
  />
);

const AccentMaterial = ({ accent, theme }) => (
  <meshStandardMaterial
    color={accent}
    emissive={accent}
    emissiveIntensity={cityPalette[theme].emissive}
    metalness={0.42}
    roughness={0.28}
  />
);

const TownHall = ({ accent, theme }) => (
  <>
    <mesh castShadow receiveShadow position={[0, 0.55, 0]}>
      <cylinderGeometry args={[2, 2.25, 0.75, 12]} />
      <BuildingMaterial accent={accent} theme={theme} />
    </mesh>
    <mesh castShadow position={[0, 1.12, 0]} scale={[1.7, 0.72, 1.7]}>
      <sphereGeometry args={[1, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <AccentMaterial accent={accent} theme={theme} />
    </mesh>
    <mesh position={[0, 0.92, 1.8]}>
      <boxGeometry args={[1.1, 0.18, 0.12]} />
      <AccentMaterial accent={accent} theme={theme} />
    </mesh>
  </>
);

const Spires = ({ accent, theme }) => (
  <>
    {[-0.72, 0.72].map((x) => (
      <group key={x} position={[x, 0, 0]}>
        <mesh castShadow position={[0, 2.15, 0]}>
          <cylinderGeometry args={[0.62, 0.9, 4.3, 6]} />
          <BuildingMaterial accent={accent} theme={theme} metal />
        </mesh>
        <mesh castShadow position={[0, 4.8, 0]}>
          <coneGeometry args={[0.58, 1.8, 5]} />
          <AccentMaterial accent={accent} theme={theme} />
        </mesh>
      </group>
    ))}
    <mesh position={[0, 1.25, 0.58]}>
      <boxGeometry args={[1.5, 0.22, 0.12]} />
      <AccentMaterial accent={accent} theme={theme} />
    </mesh>
  </>
);

const TallTower = ({ accent, theme, watch = false }) => (
  <>
    <mesh castShadow position={[0, watch ? 2.8 : 2.3, 0]}>
      <coneGeometry args={[watch ? 1.25 : 1.4, watch ? 5.6 : 4.6, watch ? 5 : 7]} />
      <BuildingMaterial accent={accent} theme={theme} metal />
    </mesh>
    <mesh position={[0, watch ? 3.2 : 2.65, 0.65]}>
      <boxGeometry args={[watch ? 0.45 : 1.15, 0.18, 0.16]} />
      <AccentMaterial accent={accent} theme={theme} />
    </mesh>
    <mesh castShadow position={[0, watch ? 6 : 4.95, 0]}>
      <coneGeometry args={[0.25, watch ? 1.25 : 0.9, 5]} />
      <AccentMaterial accent={accent} theme={theme} />
    </mesh>
  </>
);

const CivicBlock = ({ accent, theme, kind }) => {
  const isLibrary = kind === "library";
  const isHub = kind === "hub";
  const isCafe = kind === "cafeteria";
  return (
    <>
      <mesh castShadow position={[0, isLibrary ? 1.2 : 0.85, 0]}>
        {isLibrary ? <boxGeometry args={[3, 2.4, 1.65]} /> : <cylinderGeometry args={[isCafe ? 1.6 : 1.45, isCafe ? 1.8 : 1.65, isCafe ? 0.8 : 1.7, isHub ? 8 : 12]} />}
        <BuildingMaterial accent={accent} theme={theme} />
      </mesh>
      <mesh position={[0, isLibrary ? 1.2 : isCafe ? 1.35 : 1.4, isLibrary ? 0.86 : 0]} rotation={isCafe ? [0, 0, 0] : [0, 0, 0]}>
        {isLibrary ? <boxGeometry args={[2.3, 0.18, 0.12]} /> : <cylinderGeometry args={[isCafe ? 1.7 : 1.3, isCafe ? 0.3 : 1.3, isCafe ? 0.55 : 0.16, 12]} />}
        <AccentMaterial accent={accent} theme={theme} />
      </mesh>
    </>
  );
};

export const Landmark = ({ building, theme }) => {
  const { position, kind, accent } = building;

  return (
    <group position={position}>
      {kind === "townhall" && <TownHall accent={accent} theme={theme} />}
      {kind === "spires" && <Spires accent={accent} theme={theme} />}
      {kind === "state" && <TallTower accent={accent} theme={theme} />}
      {kind === "watch" && <TallTower accent={accent} theme={theme} watch />}
      {kind === "private" && <TallTower accent={accent} theme={theme} />}
      {["library", "hub", "cafeteria"].includes(kind) && <CivicBlock accent={accent} theme={theme} kind={kind} />}
    </group>
  );
};