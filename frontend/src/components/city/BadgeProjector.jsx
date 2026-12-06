import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const heights = { townhall: 2.7, spires: 6, state: 5.8, watch: 6.7, private: 5.8, library: 2.8, hub: 2.9, cafeteria: 2.6 };
const screenOffsets = { nsp: [0, 22], state: [-45, 34], watch: [24, -6], private: [-18, 8] };

export const BadgeProjector = ({ badgeRefs, buildings }) => {
  const { camera, size } = useThree();
  const point = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    buildings.forEach((building) => {
      const element = badgeRefs.current[building.id];
      if (!element) return;
      if (size.width <= 720) {
        element.style.removeProperty("transform");
        element.style.removeProperty("visibility");
        return;
      }
      point.set(...building.position);
      point.y += heights[building.kind] || 3;
      point.project(camera);
      const [offsetX, offsetY] = screenOffsets[building.id] || [0, 0];
      const x = (point.x * 0.5 + 0.5) * size.width + offsetX;
      const y = (-point.y * 0.5 + 0.5) * size.height + offsetY;
      element.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
      element.style.visibility = point.z > -1 && point.z < 1 ? "visible" : "hidden";
    });
  });

  return null;
};