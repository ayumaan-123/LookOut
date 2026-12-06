import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { cityPalette } from "@/data/mockRun";

const TransitPod = ({ curve, paused, speed, runId }) => {
  const ref = useRef();
  const progress = useRef(0.08);
  useEffect(() => { progress.current = 0.08; }, [runId]);
  useFrame((_, delta) => {
    if (!ref.current || paused) return;
    progress.current = (progress.current + delta * 0.025 * speed) % 1;
    const point = curve.getPointAt(progress.current);
    const tangent = curve.getTangentAt(progress.current);
    ref.current.position.copy(point);
    ref.current.rotation.y = Math.atan2(tangent.x, tangent.z);
  });

  return (
    <group ref={ref}>
      <mesh castShadow>
        <boxGeometry args={[0.72, 0.38, 1.65]} />
        <meshStandardMaterial color="#f7fbfb" metalness={0.65} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.08, 0.86]}>
        <boxGeometry args={[0.5, 0.18, 0.04]} />
        <meshStandardMaterial color="#36c9e8" emissive="#36c9e8" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
};

export const CityGround = ({ theme, paused, speed, runId }) => {
  const trackCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-10, 2, 6),
          new THREE.Vector3(-9, 2.2, -3),
          new THREE.Vector3(-2, 1.8, -7),
          new THREE.Vector3(7, 2.1, -5),
          new THREE.Vector3(10, 2.35, 2),
          new THREE.Vector3(6, 2, 8),
          new THREE.Vector3(-3, 1.8, 9),
        ],
        true,
        "catmullrom",
        0.45,
      ),
    [],
  );

  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
        <circleGeometry args={[15, 48]} />
        <meshStandardMaterial color={cityPalette[theme].ground} roughness={0.86} />
      </mesh>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[2.55, 3.25, 24]} />
        <meshStandardMaterial color={theme === "night" ? "#264454" : "#dce2dd"} roughness={0.72} />
      </mesh>
      {[[-6.1, 0.02, -0.1], [6.1, 0.02, -0.1], [0, 0.02, 4.4]].map((position, index) => (
        <mesh key={index} receiveShadow position={position} rotation={[-Math.PI / 2, 0, index === 2 ? Math.PI / 2 : 0]}>
          <planeGeometry args={[5.6, 0.62]} />
          <meshStandardMaterial color={theme === "night" ? "#315266" : "#e5e8e2"} />
        </mesh>
      ))}
      <mesh position={[0, 0.03, 2.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.8, 0.5]} />
        <meshStandardMaterial color="#3ba8c7" emissive="#2e9dbd" emissiveIntensity={cityPalette[theme].emissive * 0.45} />
      </mesh>
      <mesh>
        <tubeGeometry args={[trackCurve, 180, 0.11, 5, true]} />
        <meshStandardMaterial color="#d4dbde" metalness={0.72} roughness={0.3} />
      </mesh>
      <mesh>
        <tubeGeometry args={[trackCurve, 180, 0.032, 5, true]} />
        <meshStandardMaterial color="#59e6ff" emissive="#59e6ff" emissiveIntensity={cityPalette[theme].emissive + 0.4} />
      </mesh>
      <TransitPod curve={trackCurve} paused={paused} speed={speed} runId={runId} />
    </group>
  );
};