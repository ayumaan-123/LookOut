import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cityPalette } from "@/data/mockRun";

export const SceneAtmosphere = ({ theme }) => {
  const { scene } = useThree();
  const ambientRef = useRef();
  const sunRef = useRef();

  useEffect(() => {
    if (!scene.background) scene.background = new THREE.Color(cityPalette[theme].sky);
    if (!scene.fog) scene.fog = new THREE.Fog(cityPalette[theme].fog, 18, 42);
  }, [scene, theme]);

  useFrame((_, delta) => {
    const palette = cityPalette[theme];
    const amount = Math.min(1, delta * 1.8);
    scene.background.lerp(new THREE.Color(palette.sky), amount);
    scene.fog.color.lerp(new THREE.Color(palette.fog), amount);
    ambientRef.current?.color.lerp(new THREE.Color(palette.ambient), amount);
    sunRef.current?.color.lerp(new THREE.Color(palette.sun), amount);
    if (ambientRef.current) ambientRef.current.intensity = THREE.MathUtils.lerp(ambientRef.current.intensity, theme === "night" ? 0.75 : 1.25, amount);
    if (sunRef.current) sunRef.current.intensity = THREE.MathUtils.lerp(sunRef.current.intensity, theme === "night" ? 1.1 : 2.5, amount);
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={1.2} />
      <directionalLight
        ref={sunRef}
        castShadow
        intensity={2.3}
        position={[12, 18, 9]}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-far={45}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <hemisphereLight args={[cityPalette[theme].sky, cityPalette[theme].ground, 0.8]} />
    </>
  );
};