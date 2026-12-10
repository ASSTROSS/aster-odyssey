import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BackSide,
  Color,
  ShaderMaterial,
  type AmbientLight,
  type BufferGeometry,
  type DirectionalLight,
  type Fog,
  type Points,
  type PointsMaterial,
} from 'three';
import type { SceneStatus } from '../game/types';
import { STATUS_VISUALS } from './sceneConfig';
import { createRandom, dampFactor } from './sceneMath';

interface SceneAtmosphereProps {
  status: SceneStatus;
  reducedMotion: boolean;
}

const COLOR_TARGETS = Object.fromEntries(
  Object.entries(STATUS_VISUALS).map(([key, v]) => [
    key,
    { sky: new Color(v.sky), ambient: new Color(v.ambientColor), sun: new Color(v.sunColor) },
  ]),
) as Record<SceneStatus, { sky: Color; ambient: Color; sun: Color }>;

/** Status transitions blend over ~1s (instant with reduced motion) so the screen never flashes black. */
const TRANSITION_LAMBDA = 2.5;

/**
 * Sky, fog and lighting driven purely by `status`. Visual only — no gameplay logic.
 * One ambient + one shadow-casting directional light (plus a soft hemisphere
 * fill) and a gradient sky dome.
 */
export default function SceneAtmosphere({ status, reducedMotion }: SceneAtmosphereProps) {
  // Initial values only; later status changes are blended imperatively in useFrame.
  const [initial] = useState(() => STATUS_VISUALS[status]);
  const backgroundRef = useRef<Color>(null);
  const fogRef = useRef<Fog>(null);
  const ambientRef = useRef<AmbientLight>(null);
  const sunRef = useRef<DirectionalLight>(null);

  // Rich multi-stop Martian sky dome — warm glowing horizon fading into dusty rose and deep twilight zenith.
  const domeMaterial = useMemo(() => {
    const sky = new Color(initial.sky);
    return new ShaderMaterial({
      uniforms: {
        top: { value: sky.clone().multiplyScalar(0.36) },
        mid: { value: sky.clone().multiplyScalar(0.76) },
        bottom: { value: sky.clone().multiplyScalar(1.06) },
      },
      side: BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 top;
        uniform vec3 mid;
        uniform vec3 bottom;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 col = mix(bottom, mid, smoothstep(0.35, 0.65, h));
          col = mix(col, top, smoothstep(0.62, 0.96, h));
          // Soft Martian sun atmospheric glow toward the sun direction
          vec3 sunDir = normalize(vec3(14.0, 22.0, 10.0));
          float sunGlow = pow(max(dot(dir, sunDir), 0.0), 12.0) * 0.22;
          col += vec3(1.0, 0.82, 0.62) * sunGlow;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [initial]);

  useFrame((_, delta) => {
    const visual = STATUS_VISUALS[status];
    const colors = COLOR_TARGETS[status];
    const k = reducedMotion ? 1 : dampFactor(TRANSITION_LAMBDA, delta);
    backgroundRef.current?.lerp(colors.sky, k);
    const fog = fogRef.current;
    if (fog) {
      fog.color.lerp(colors.sky, k);
      fog.near += (visual.fogNear - fog.near) * k;
      fog.far += (visual.fogFar - fog.far) * k;
    }
    const ambient = ambientRef.current;
    if (ambient) {
      ambient.color.lerp(colors.ambient, k);
      ambient.intensity += (visual.ambientIntensity - ambient.intensity) * k;
    }
    const sun = sunRef.current;
    if (sun) {
      sun.color.lerp(colors.sun, k);
      sun.intensity += (visual.sunIntensity - sun.intensity) * k;
    }
    const dome = domeMaterial.uniforms;
    dome.bottom.value.lerp(colors.sky, k);
    dome.mid.value.copy(dome.bottom.value).multiplyScalar(0.76);
    dome.top.value.copy(dome.bottom.value).multiplyScalar(0.36);
  });

  return (
    <>
      <color ref={backgroundRef} attach="background" args={[initial.sky]} />
      <fog ref={fogRef} attach="fog" args={[initial.sky, initial.fogNear, initial.fogFar]} />
      <ambientLight ref={ambientRef} color={initial.ambientColor} intensity={initial.ambientIntensity * 0.82} />
      <hemisphereLight args={['#fff0dc', '#7d341c', 0.5]} />
      {/* Cool planetary rim light opposite the sun so metallic suits, visors & domes gleam */}
      <directionalLight position={[-16, 12, -14]} color="#8fd3ff" intensity={0.55} />
      <directionalLight
        ref={sunRef}
        position={[14, 22, 10]}
        color={initial.sunColor}
        intensity={initial.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      {/* Sky dome — inverted sphere, drawn first, behind everything. */}
      <mesh name="sky-dome" frustumCulled={false} renderOrder={-1} material={domeMaterial}>
        <sphereGeometry args={[130, 24, 12]} />
      </mesh>
      <DustParticles active={STATUS_VISUALS[status].dust} reducedMotion={reducedMotion} />
    </>
  );
}

// ---------------------------------------------------------------------------

const DUST_COUNT = 700;
const DUST_HALF_EXTENT = 24;
const DUST_HEIGHT = 6;
const DUST_OPACITY = 0.82;
const CALM_MOTE_OPACITY = 0.22;
const WIND_SPEED = 2.4;

function buildDustPositions(): Float32Array {
  const random = createRandom(4242);
  const positions = new Float32Array(DUST_COUNT * 3);
  for (let i = 0; i < DUST_COUNT; i += 1) {
    positions[i * 3] = (random() * 2 - 1) * DUST_HALF_EXTENT;
    positions[i * 3 + 1] = 0.2 + random() * DUST_HEIGHT;
    positions[i * 3 + 2] = (random() * 2 - 1) * DUST_HALF_EXTENT;
  }
  return positions;
}

/** Lightweight drifting dust for the `dust` status; static (but still visible) with reduced motion. */
function DustParticles({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }) {
  const positions = useMemo(() => buildDustPositions(), []);
  const pointsRef = useRef<Points>(null);
  const geometryRef = useRef<BufferGeometry>(null);
  const materialRef = useRef<PointsMaterial>(null);

  useFrame((state, delta) => {
    const material = materialRef.current;
    const points = pointsRef.current;
    if (!material || !points) return;
    const targetOpacity = active ? DUST_OPACITY : CALM_MOTE_OPACITY;
    material.opacity += (targetOpacity - material.opacity) * (reducedMotion ? 1 : dampFactor(2.5, delta));
    points.visible = material.opacity > 0.01;
    if (!points.visible || reducedMotion) return;

    const attribute = geometryRef.current?.getAttribute('position');
    if (!attribute) return;
    const array = attribute.array as Float32Array;
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const speed = active ? WIND_SPEED : WIND_SPEED * 0.25;
    for (let i = 0; i < DUST_COUNT; i += 1) {
      const ix = i * 3;
      let x = array[ix] + speed * dt * (0.7 + (i % 5) * 0.12);
      if (x > DUST_HALF_EXTENT) x -= DUST_HALF_EXTENT * 2;
      array[ix] = x;
      array[ix + 1] += Math.sin(t * 1.3 + i) * 0.15 * dt;
    }
    attribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} visible={false} frustumCulled={false}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={materialRef}
        color="#f0bf92"
        size={3}
        sizeAttenuation={false}
        transparent
        opacity={0}
        depthWrite={false}
      />
    </points>
  );
}
