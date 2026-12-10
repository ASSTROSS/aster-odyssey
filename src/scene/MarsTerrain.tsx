import { useEffect, useMemo } from 'react';
import { BufferAttribute, Color, PlaneGeometry } from 'three';
import { MAP_HALF_SIZE, ROCKS } from './sceneConfig';

const TERRAIN_SIZE = 96;
const TERRAIN_SEGMENTS = 128;
/** Ground stays flat inside this square half-size so the playable area is level. */
const FLAT_HALF_SIZE = MAP_HALF_SIZE + 3;

const GROUND_DARK = new Color('#7a351e');
const GROUND_BASE = new Color('#b35737');
const GROUND_LIGHT = new Color('#d68254');
const ROCK_DARK = new Color('#582618');
const ROCK_LIGHT = new Color('#964d32');

function terrainNoise(x: number, z: number): number {
  return (
    Math.sin(x * 0.35 + 1.3) * Math.cos(z * 0.29 - 0.7) * 0.5
    + Math.sin((x + z) * 0.17) * 0.3
    + Math.sin(x * 0.9 - z * 0.7) * 0.2
  );
}

/** Fine-grain ripples that break up the flat interior without moving gameplay height. */
function microRelief(x: number, z: number): number {
  return (
    Math.sin(x * 2.1 + 0.4) * Math.cos(z * 1.7 + 1.1) * 0.06
    + Math.sin((x * 0.8 - z * 1.3) * 2.4) * 0.03
  );
}

/** Impact craters carved into the hills, deterministic and outside the playable square. */
const CRATERS: readonly { x: number; z: number; radius: number; depth: number }[] = [
  { x: 26, z: 18, radius: 7, depth: 2.4 },
  { x: -30, z: 24, radius: 9, depth: 3.1 },
  { x: 22, z: -28, radius: 5.5, depth: 1.9 },
  { x: -24, z: -30, radius: 8, depth: 2.7 },
  { x: 38, z: -8, radius: 4.5, depth: 1.4 },
  { x: -40, z: 6, radius: 6, depth: 2.0 },
];

function craterDepth(x: number, z: number): number {
  let depth = 0;
  for (const crater of CRATERS) {
    const d = Math.hypot(x - crater.x, z - crater.z);
    if (d > crater.radius) continue;
    // Smooth bowl: deepest at the centre, raised rim at the edge.
    const t = d / crater.radius;
    const bowl = Math.cos(t * Math.PI) * 0.5 + 0.5;
    const rim = Math.exp(-Math.pow((t - 0.85) * 4, 2)) * 0.35;
    depth = Math.max(depth, crater.depth * (bowl * 0.85 + rim));
  }
  return depth;
}

function buildTerrainGeometry(): PlaneGeometry {
  const geometry = new PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGMENTS, TERRAIN_SEGMENTS);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const color = new Color();

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const n = terrainNoise(x, z);
    const edge = Math.max(Math.abs(x), Math.abs(z)) - FLAT_HALF_SIZE;
    let height = edge > 0 ? edge * 0.55 * (0.8 + 0.35 * n) : 0;
    if (edge > 0) height = Math.max(0, height - craterDepth(x, z));
    height += microRelief(x, z);
    position.setY(i, height);

    const t = Math.min(1, Math.max(0, 0.5 + n * 0.45 + microRelief(x, z) * 2));
    color.copy(GROUND_DARK).lerp(GROUND_BASE, t);
    if (height > 0) color.lerp(GROUND_LIGHT, Math.min(1, height / 10));
    const cratered = craterDepth(x, z);
    if (cratered > 0) color.lerp(GROUND_DARK, Math.min(0.5, cratered / 4));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Low-poly Martian ground with a level playable area ringed by hills, plus rocks. */
export default function MarsTerrain() {
  const geometry = useMemo(() => buildTerrainGeometry(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const rockColors = useMemo(
    () => ROCKS.map((rock) => `#${ROCK_DARK.clone().lerp(ROCK_LIGHT, rock.tint).getHexString()}`),
    [],
  );

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial vertexColors roughness={0.94} metalness={0.04} />
      </mesh>
      {ROCKS.map((rock, index) => (
        <mesh
          key={index}
          position={[rock.x, rock.scale * 0.34, rock.z]}
          rotation={rock.rotation}
          scale={[rock.scale, rock.scale * 0.72, rock.scale]}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={rockColors[index]} roughness={0.9} metalness={0.06} />
        </mesh>
      ))}
    </group>
  );
}
