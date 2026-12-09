import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import type * as THREE from 'three';
import {
  ANTENNAS,
  BUSES,
  DESTINATIONS,
  POWER_SYSTEMS,
  PROPULSION_KITS,
  type SpacecraftConfig,
} from './catalog';

interface SpacecraftViewport3DProps {
  config: SpacecraftConfig;
  mode: 'design' | 'ascent' | 'cruise' | 'ops';
  flightProgress: number; // 0..1
  signalLost?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

function ProceduralSpacecraft({
  config,
  spin = true,
}: {
  config: SpacecraftConfig;
  spin?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const bus = useMemo(
    () => BUSES.find((b) => b.id === config.busId) ?? BUSES[1],
    [config.busId],
  );
  const power = useMemo(
    () => POWER_SYSTEMS.find((p) => p.id === config.powerId) ?? POWER_SYSTEMS[1],
    [config.powerId],
  );
  const antenna = useMemo(
    () => ANTENNAS.find((a) => a.id === config.antennaId) ?? ANTENNAS[2],
    [config.antennaId],
  );
  const propulsion = useMemo(
    () => PROPULSION_KITS.find((p) => p.id === config.propulsionId) ?? PROPULSION_KITS[1],
    [config.propulsionId],
  );

  useFrame((_, delta) => {
    if (groupRef.current && spin) {
      groupRef.current.rotation.y += delta * 0.35;
    }
  });

  const s = bus.scale;
  const instCount = config.instrumentIds.length;

  return (
    <group ref={groupRef} scale={[s, s, s]}>
      {/* Gold MLI Thermal Foil Main Bus */}
      <mesh castShadow>
        <boxGeometry args={[1.05, 1.15, 1.05]} />
        <meshStandardMaterial color="#d49b35" metalness={0.78} roughness={0.28} />
      </mesh>

      {/* Dark Carbon Structural Ribs */}
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.42, 0.56, 0.16, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
      </mesh>

      {/* Power System: Solar Wings OR MMRTG Nuclear Finned Generator */}
      {power.isNuclear ? (
        <group position={[0.85, -0.1, 0]} rotation={[0, 0, -0.35]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.2, 0.85, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
          </mesh>
          {[0, 1, 2, 3].map((idx) => (
            <mesh key={idx} rotation={[0, (idx * Math.PI) / 2, 0]}>
              <boxGeometry args={[0.52, 0.72, 0.04]} />
              <meshStandardMaterial
                color="#ea580c"
                emissive="#f97316"
                emissiveIntensity={0.38}
                metalness={0.4}
                roughness={0.4}
              />
            </mesh>
          ))}
        </group>
      ) : (
        <group>
          {/* Left Solar Wing */}
          <mesh position={[-(0.62 + power.wingSpan * 0.5), 0, 0]}>
            <boxGeometry args={[power.wingSpan, 0.04, 0.68]} />
            <meshStandardMaterial
              color="#0c4a6e"
              emissive="#0284c7"
              emissiveIntensity={0.25}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
          {/* Right Solar Wing */}
          <mesh position={[0.62 + power.wingSpan * 0.5, 0, 0]}>
            <boxGeometry args={[power.wingSpan, 0.04, 0.68]} />
            <meshStandardMaterial
              color="#0c4a6e"
              emissive="#0284c7"
              emissiveIntensity={0.25}
              metalness={0.6}
              roughness={0.2}
            />
          </mesh>
          {/* Solar Boom Struts */}
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.04, 0.04, 1.3 + power.wingSpan * 2, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Antenna Assembly */}
      {antenna.id === 'ant-omni' ? (
        <mesh position={[0, 1.15, 0]}>
          <cylinderGeometry args={[0.025, 0.03, 0.95, 8]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
        </mesh>
      ) : (
        <group position={[0, 0.92, 0]} rotation={[0.22, 0, 0]}>
          <mesh>
            <cylinderGeometry
              args={[antenna.dishRadius, antenna.dishRadius * 0.25, 0.24, 24, 1, true]}
            />
            <meshStandardMaterial
              color="#f1f5f9"
              metalness={0.45}
              roughness={0.25}
              side={2}
            />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>
      )}

      {/* Propulsion Engine Bell / Mars EDL Aeroshell */}
      {propulsion.supportsMarsLanding ? (
        <mesh position={[0, -0.82, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.05, 0.52, 24]} />
          <meshStandardMaterial color="#9a3412" metalness={0.35} roughness={0.6} />
        </mesh>
      ) : (
        <group position={[0, -0.78, 0]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.3, 0.42, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.25} />
          </mesh>
          {propulsion.id === 'prop-ion' && (
            <mesh position={[0, -0.26, 0]}>
              <sphereGeometry args={[0.14, 12, 12]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#38bdf8"
                emissiveIntensity={1.6}
              />
            </mesh>
          )}
        </group>
      )}

      {/* Mounted Science Instrument Pods */}
      {Array.from({ length: Math.min(instCount, 4) }).map((_, i) => {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        return (
          <group
            key={i}
            position={[Math.cos(angle) * 0.62, -0.1, Math.sin(angle) * 0.62]}
          >
            <mesh>
              <boxGeometry args={[0.28, 0.32, 0.28]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.16]}>
              <cylinderGeometry args={[0.08, 0.08, 0.06, 12]} />
              <meshStandardMaterial
                color="#38bdf8"
                emissive="#4ade80"
                emissiveIntensity={0.65}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function AscentRocket({ progress }: { progress: number }) {
  const rocketRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (rocketRef.current) {
      rocketRef.current.position.y = -1.8 + progress * 3.8;
      rocketRef.current.position.x = Math.sin(state.clock.elapsedTime * 28) * 0.025;
      rocketRef.current.rotation.z = -progress * 0.22;
    }
  });

  return (
    <group ref={rocketRef}>
      {/* Fairing */}
      <mesh position={[0, 1.35, 0]}>
        <coneGeometry args={[0.3, 0.75, 20]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.3} roughness={0.3} />
      </mesh>
      {/* Core Stage */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.28, 0.3, 1.75, 20]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.4} roughness={0.35} />
      </mesh>
      {/* Side Boosters */}
      <mesh position={[-0.45, -0.1, 0]}>
        <cylinderGeometry args={[0.14, 0.15, 1.35, 14]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.35} />
      </mesh>
      <mesh position={[0.45, -0.1, 0]}>
        <cylinderGeometry args={[0.14, 0.15, 1.35, 14]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.45} roughness={0.35} />
      </mesh>
      {/* Exhaust Plume */}
      <mesh position={[0, -1.2, 0]}>
        <coneGeometry args={[0.36, 1.15, 16]} />
        <meshStandardMaterial
          color="#fb923c"
          emissive="#f97316"
          emissiveIntensity={2.2}
          transparent
          opacity={0.9}
        />
      </mesh>
    </group>
  );
}

function PlanetaryCruiseScene({
  config,
  progress,
  signalLost,
}: {
  config: SpacecraftConfig;
  progress: number;
  signalLost?: boolean;
}) {
  const planetRef = useRef<THREE.Mesh>(null);
  const shipRef = useRef<THREE.Group>(null);
  const dest = DESTINATIONS.find((d) => d.id === config.destinationId) ?? DESTINATIONS[4];
  const isMars = dest.id === 'mars-orbit' || dest.id === 'mars-surface';
  const isLunar = dest.id === 'lunar';

  useFrame((_, delta) => {
    if (planetRef.current) {
      planetRef.current.rotation.y += delta * 0.2;
    }
    if (shipRef.current) {
      const angle = progress * Math.PI * 1.4 - 0.6;
      shipRef.current.position.x = Math.cos(angle) * 2.15;
      shipRef.current.position.z = Math.sin(angle) * 1.35;
      shipRef.current.position.y = Math.sin(angle * 2) * 0.28;
      shipRef.current.rotation.y = -angle;
    }
  });

  const planetColor = isMars ? '#d9532f' : isLunar ? '#94a3b8' : '#2563eb';
  const ringColor = signalLost ? '#f85149' : '#38bdf8';

  return (
    <group>
      {/* Target Planet */}
      <mesh ref={planetRef}>
        <sphereGeometry args={[1.18, 32, 32]} />
        <meshStandardMaterial
          color={planetColor}
          roughness={isMars || isLunar ? 0.8 : 0.45}
          metalness={0.1}
        />
      </mesh>

      {/* Orbital Ring */}
      <mesh rotation={[Math.PI / 2.2, 0.12, 0]}>
        <torusGeometry args={[2.15, 0.022, 12, 64]} />
        <meshStandardMaterial
          color={ringColor}
          emissive={ringColor}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Orbiting Spacecraft */}
      <group ref={shipRef} scale={[0.26, 0.26, 0.26]}>
        <ProceduralSpacecraft config={config} spin={false} />
      </group>
    </group>
  );
}

export function SpacecraftViewport3D({
  config,
  mode,
  flightProgress,
  signalLost = false,
  expanded = false,
  onToggleExpand,
}: SpacecraftViewport3DProps) {
  return (
    <div className={`xp-viewport ${expanded ? 'xp-viewport--expanded' : ''}`}>
      <div className="xp-viewport__header">
        <span className="xp-viewport__label">
          {mode === 'design'
            ? 'LIVE 3D SPACECRAFT ASSEMBLY'
            : mode === 'ascent'
              ? 'LAUNCH TELEMETRY — ASCENT'
              : signalLost
                ? 'CARRIER LOST — SIGNAL FAILURE'
                : 'ORBITAL TELEMETRY VIEW'}
        </span>
        {onToggleExpand && (
          <button
            type="button"
            className="xp-btn-ghost xp-btn-xs"
            onClick={onToggleExpand}
          >
            {expanded ? 'Shrink 3D view' : 'Expand 3D view'}
          </button>
        )}
      </div>
      <div className="xp-viewport__canvas">
        <Canvas camera={{ position: [0, 1.4, 4.4], fov: 44 }}>
          <color attach="background" args={['#060a14']} />
          <ambientLight intensity={0.75} />
          <directionalLight position={[5, 6, 4]} intensity={1.7} color="#fff7ed" />
          <pointLight position={[-4, -2, -3]} intensity={0.9} color="#38bdf8" />
          <Stars radius={45} depth={30} count={900} factor={2.5} fade speed={0.8} />

          {mode === 'design' && <ProceduralSpacecraft config={config} spin />}
          {mode === 'ascent' && <AscentRocket progress={flightProgress} />}
          {(mode === 'cruise' || mode === 'ops') && (
            <PlanetaryCruiseScene
              config={config}
              progress={flightProgress}
              signalLost={signalLost}
            />
          )}

          <OrbitControls enablePan={false} minDistance={2.4} maxDistance={8} />
        </Canvas>
      </div>
    </div>
  );
}
