import { useMemo, useRef } from "react";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BackSide,
  Group,
  Mesh,
  Vector3,
} from "three";
import type { WorldLocation } from "../world/locations";
import { createTerrainGeometry } from "../world/terrain";

interface GlobeViewProps {
  seed: number;
  locations: WorldLocation[];
  showCities: boolean;
  showAirports: boolean;
  selectedId: string;
  onSelect: (id: string) => void;
}

function locationPosition(latitude: number, longitude: number) {
  const phi = (longitude * Math.PI) / 180;
  const theta = ((90 - latitude) * Math.PI) / 180;
  const radius = 5.055;
  return new Vector3(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function LocationMarker({
  location,
  selected,
  onSelect,
}: {
  location: WorldLocation;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const position = useMemo(
    () => locationPosition(location.latitude, location.longitude),
    [location.latitude, location.longitude],
  );
  const isAirport = location.kind === "airport";
  const markerColor = selected ? "#ffffff" : isAirport ? "#67d8ff" : "#8bffc9";

  return (
    <group position={position.toArray()}>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect(location.id);
        }}
      >
        <sphereGeometry args={[selected ? 0.065 : isAirport ? 0.043 : 0.032, 14, 14]} />
        <meshBasicMaterial color={markerColor} />
      </mesh>
      {selected && (
        <mesh>
          <sphereGeometry args={[0.12, 16, 16]} />
          <meshBasicMaterial color={markerColor} transparent opacity={0.2} />
        </mesh>
      )}
      {selected && (
        <Html distanceFactor={10} position={[0.12, 0.08, 0]} center={false}>
          <div className="map-label">
            <span>{location.shortName}</span>
            <strong>{location.name}</strong>
          </div>
        </Html>
      )}
    </group>
  );
}

function Planet({
  seed,
  locations,
  showCities,
  showAirports,
  selectedId,
  onSelect,
}: GlobeViewProps) {
  const planetGroup = useRef<Group>(null);
  const cloudGroup = useRef<Group>(null);
  const terrain = useMemo(() => createTerrainGeometry(seed), [seed]);

  useFrame((_state, delta) => {
    if (planetGroup.current) planetGroup.current.rotation.y += delta * 0.012;
    if (cloudGroup.current) cloudGroup.current.rotation.y += delta * 0.016;
  });

  const visibleLocations = locations.filter((location) =>
    location.kind === "airport" ? showAirports : showCities,
  );

  return (
    <>
      <Stars radius={90} depth={55} count={2600} factor={3.1} saturation={0} fade speed={0.18} />
      <ambientLight intensity={0.68} />
      <directionalLight position={[-8, 5, 8]} intensity={2.35} color="#d7ecff" />
      <pointLight position={[8, -2, -6]} intensity={0.8} color="#2379c7" />
      <group ref={planetGroup} rotation={[0.05, -0.55, 0.06]}>
        <mesh geometry={terrain} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.94} metalness={0.025} />
        </mesh>
        <mesh scale={1.012}>
          <sphereGeometry args={[5, 96, 72]} />
          <meshBasicMaterial
            color="#3c9ed6"
            transparent
            opacity={0.055}
            side={BackSide}
            depthWrite={false}
          />
        </mesh>
        {visibleLocations.map((location) => (
          <LocationMarker
            key={location.id}
            location={location}
            selected={location.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </group>
      <group ref={cloudGroup}>
        <mesh scale={1.018}>
          <sphereGeometry args={[5, 96, 72]} />
          <meshBasicMaterial
            color="#c5e8ff"
            transparent
            opacity={0.035}
            wireframe
            depthWrite={false}
          />
        </mesh>
      </group>
      <mesh scale={1.09}>
        <sphereGeometry args={[5, 64, 48]} />
        <meshBasicMaterial
          color="#3b9fff"
          transparent
          opacity={0.09}
          side={BackSide}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

export default function GlobeView(props: GlobeViewProps) {
  return (
    <div className="globe-canvas">
      <Canvas
        camera={{ position: [0, 0, 14.5], fov: 38, near: 0.1, far: 150 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#06111d"]} />
        <Planet {...props} />
        <OrbitControls
          enableDamping
          dampingFactor={0.055}
          enablePan={false}
          minDistance={6.4}
          maxDistance={17}
          autoRotate
          autoRotateSpeed={0.2}
          rotateSpeed={0.52}
        />
      </Canvas>
      <div className="globe-vignette" />
    </div>
  );
}
