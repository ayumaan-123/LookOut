import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { agents } from "@/data/mockRun";

const ROUTE = [
  [-1.8, 0, 1.4],
  [-4.7, 0, -0.8],
  [-1.5, 0, -3.2],
  [3.9, 0, -1.2],
  [5.2, 0, 3.4],
  [0.6, 0, 5.5],
  [-3.8, 0, 3.6],
];

const OfficeAgent = ({ agent, paused, speed, runId }) => {
  const ref = useRef();
  const progress = useRef(agent.offset);
  const points = useMemo(() => ROUTE.map((point) => new THREE.Vector3(...point)), []);
  useEffect(() => { progress.current = agent.offset; }, [agent.offset, runId]);

  useFrame((_, delta) => {
    if (!ref.current || paused) return;
    progress.current = (progress.current + delta * 0.035 * speed) % 1;
    const scaled = progress.current * points.length;
    const index = Math.floor(scaled) % points.length;
    const nextIndex = (index + 1) % points.length;
    const local = scaled - Math.floor(scaled);
    ref.current.position.lerpVectors(points[index], points[nextIndex], local);
    const direction = points[nextIndex].clone().sub(points[index]);
    ref.current.rotation.y = Math.atan2(direction.x, direction.z);
  });

  return (
    <group ref={ref} scale={0.56}>
      <mesh castShadow position={[-0.18, 0.3, 0]}>
        <boxGeometry args={[0.16, 0.6, 0.18]} />
        <meshStandardMaterial color="#1b2934" />
      </mesh>
      <mesh castShadow position={[0.18, 0.3, 0]}>
        <boxGeometry args={[0.16, 0.6, 0.18]} />
        <meshStandardMaterial color="#1b2934" />
      </mesh>
      <mesh castShadow position={[0, 0.95, 0]}>
        <boxGeometry args={[0.62, 0.76, 0.34]} />
        <meshStandardMaterial color={agent.color} roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.95, 0.19]}>
        <boxGeometry args={[0.12, 0.58, 0.035]} />
        <meshStandardMaterial color="#f5f0df" />
      </mesh>
      <mesh castShadow position={[0, 1.56, 0]}>
        <sphereGeometry args={[0.27, 8, 6]} />
        <meshStandardMaterial color="#d99d72" />
      </mesh>
      <mesh position={[0, 1.76, -0.03]}>
        <sphereGeometry args={[0.275, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#26313a" />
      </mesh>
      <mesh position={[0.48, 0.72, 0]}>
        <boxGeometry args={[0.36, 0.4, 0.16]} />
        <meshStandardMaterial color="#6a4938" />
      </mesh>
    </group>
  );
};

export const OfficeAgents = ({ paused, speed, runId }) => (
  <group position={[0, 0.05, 0]}>
    {agents.map((agent) => (
      <OfficeAgent key={agent.id} agent={agent} paused={paused} speed={speed} runId={runId} />
    ))}
  </group>
);