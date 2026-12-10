import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import {
  CanvasTexture,
  LinearFilter,
  SRGBColorSpace,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
} from 'three';
import type { HotspotId } from '../game/types';
import { HIGHLIGHT_COLORS, type HotspotLayout } from './sceneConfig';

interface SceneHotspotProps {
  layout: HotspotLayout;
  /** Player is within interaction range — E will inspect this system. */
  isNearby: boolean;
  /** Matches the `highlightedHotspot` prop (the active mission objective). */
  isObjective: boolean;
  /** Attention beacon colour when the current status targets this system. */
  alertColor: string | null;
  indicatorColor: string;
  reducedMotion: boolean;
  onInspect: (id: HotspotId) => void;
  children: ReactNode;
}

interface HotspotLabelProps {
  label: string;
  isObjective: boolean;
  isNearby: boolean;
  indicatorColor: string;
}

function HotspotLabel({ label, isObjective, isNearby, indicatorColor }: HotspotLabelProps) {
  const { texture, worldWidth, worldHeight } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    const fontSpec = '800 82px "Space Grotesk", "Inter", "Segoe UI", system-ui, sans-serif';
    const keyFontSpec = '800 50px "JetBrains Mono", "Space Grotesk", system-ui, sans-serif';
    const canvasHeight = 228;
    const marginX = 42;
    const pillY = 38;
    const pillHeight = 152;
    const pillRadius = 76;

    let textWidth = label.length * 48;
    if (context) {
      context.font = fontSpec;
      textWidth = Math.ceil(context.measureText(label).width);
    }

    const leftPad = 104;
    const rightPad = isNearby ? 132 : 66;
    const pillWidth = Math.max(360, leftPad + textWidth + rightPad);
    const canvasWidth = pillWidth + marginX * 2;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      const accent = isObjective ? '#fbbf24' : isNearby ? '#38bdf8' : '#7dd3fc';
      const glowColor = isObjective
        ? 'rgba(251, 191, 36, 0.72)'
        : isNearby
          ? 'rgba(56, 189, 248, 0.72)'
          : 'rgba(125, 211, 252, 0.5)';

      // Outer luminous holographic pill
      ctx.save();
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 6;
      const bgGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillHeight);
      bgGrad.addColorStop(0, 'rgba(9, 18, 40, 0.96)');
      bgGrad.addColorStop(1, 'rgba(17, 32, 64, 0.96)');
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.roundRect(marginX, pillY, pillWidth, pillHeight, pillRadius);
      ctx.fill();
      ctx.restore();

      // Subtle top glass sheen clipped inside pill
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(marginX + 3, pillY + 3, pillWidth - 6, pillHeight - 6, pillRadius - 3);
      ctx.clip();
      const sheenGrad = ctx.createLinearGradient(0, pillY, 0, pillY + pillHeight * 0.52);
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(marginX, pillY, pillWidth, pillHeight * 0.52);
      ctx.restore();

      // Glowing crisp holographic border
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(marginX + 3, pillY + 3, pillWidth - 6, pillHeight - 6, pillRadius - 3);
      ctx.stroke();
      ctx.restore();

      // Left live status orb with halo
      const orbX = marginX + 54;
      const orbY = pillY + pillHeight / 2;
      const orbColor = isObjective ? '#fbbf24' : isNearby ? '#38bdf8' : indicatorColor;
      ctx.save();
      ctx.shadowColor = orbColor;
      ctx.shadowBlur = 18;
      ctx.fillStyle = orbColor;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(orbX - 5, orbY - 5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Large, bold, ultra-crisp white label text
      ctx.save();
      ctx.font = fontSpec;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;
      ctx.fillText(label, marginX + leftPad, pillY + pillHeight / 2 + 2);
      ctx.restore();

      // Optional golden [E] quick-interact badge when astronaut is nearby
      if (isNearby) {
        const badgeSize = 72;
        const badgeX = marginX + pillWidth - badgeSize - 34;
        const badgeY = pillY + (pillHeight - badgeSize) / 2;
        ctx.save();
        const keyGrad = ctx.createLinearGradient(0, badgeY, 0, badgeY + badgeSize);
        keyGrad.addColorStop(0, '#fde68a');
        keyGrad.addColorStop(1, '#f59e0b');
        ctx.fillStyle = keyGrad;
        ctx.shadowColor = 'rgba(245, 158, 11, 0.55)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(badgeX, badgeY, badgeSize, badgeSize, 18);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.font = keyFontSpec;
        ctx.fillStyle = '#091228';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('E', badgeX + badgeSize / 2, badgeY + badgeSize / 2 + 2);
        ctx.restore();
      }
    }

    const nextTexture = new CanvasTexture(canvas);
    nextTexture.colorSpace = SRGBColorSpace;
    nextTexture.minFilter = LinearFilter;
    nextTexture.magFilter = LinearFilter;
    nextTexture.generateMipmaps = false;
    nextTexture.needsUpdate = true;

    const height = 1.24;
    const width = height * (canvasWidth / canvasHeight);
    return { texture: nextTexture, worldWidth: width, worldHeight: height };
  }, [label, isObjective, isNearby, indicatorColor]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <sprite scale={[worldWidth, worldHeight, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

/**
 * Places one mission-system model and adds its interaction affordances:
 * proximity ring, objective marker, status beacon, label and pointer inspection.
 */
export default function SceneHotspot({
  layout,
  isNearby,
  isObjective,
  alertColor,
  indicatorColor,
  reducedMotion,
  onInspect,
  children,
}: SceneHotspotProps) {
  const [hovered, setHovered] = useState(false);
  const objectiveRingRef = useRef<Mesh>(null);
  const markerRef = useRef<Group>(null);
  const alertRingRef = useRef<Mesh>(null);

  useEffect(() => {
    if (!hovered || !isNearby) return;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, isNearby]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const pulse = reducedMotion ? 0 : (Math.sin(t * 3) + 1) / 2;
    if (objectiveRingRef.current) objectiveRingRef.current.scale.setScalar(1 + pulse * 0.08);
    if (markerRef.current) {
      markerRef.current.position.y = layout.labelHeight + 1.18 + (reducedMotion ? 0 : Math.sin(t * 2.2) * 0.15);
      if (!reducedMotion) markerRef.current.rotation.y = t * 1.5;
    }
    if (alertRingRef.current) {
      alertRingRef.current.scale.setScalar(1 + pulse * 0.15);
      (alertRingRef.current.material as MeshBasicMaterial).opacity = reducedMotion ? 0.7 : 0.45 + pulse * 0.4;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (!isNearby) return;
    onInspect(layout.id);
  };
  const handleOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
  };
  const handleOut = () => setHovered(false);

  const ringRadius = layout.radius + 0.35;
  const showLabel = isNearby || hovered || isObjective;

  return (
    <group position={[layout.x, 0, layout.z]} name={`hotspot-${layout.id}`}>
      <group
        rotation={[0, layout.rotationY, 0]}
        onClick={handleClick}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
      >
        {children}
      </group>

      {(isNearby || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[ringRadius, ringRadius + 0.2, 48]} />
          <meshBasicMaterial color={HIGHLIGHT_COLORS.nearby} transparent opacity={isNearby ? 0.95 : 0.6} />
        </mesh>
      )}

      {isObjective && (
        <>
          <mesh ref={objectiveRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
            <ringGeometry args={[ringRadius + 0.3, ringRadius + 0.55, 48]} />
            <meshBasicMaterial color={HIGHLIGHT_COLORS.objective} transparent opacity={0.9} />
          </mesh>
          <group ref={markerRef} position={[0, layout.labelHeight + 1.18, 0]}>
            <mesh rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.28, 0.55, 4]} />
              <meshStandardMaterial
                color={HIGHLIGHT_COLORS.objective}
                emissive={HIGHLIGHT_COLORS.objective}
                emissiveIntensity={0.7}
                flatShading
              />
            </mesh>
          </group>
        </>
      )}

      {alertColor && (
        <mesh ref={alertRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <ringGeometry args={[ringRadius + 0.75, ringRadius + 0.95, 48]} />
          <meshBasicMaterial color={alertColor} transparent opacity={0.7} />
        </mesh>
      )}

      {/* Small status light above each system */}
      <mesh position={[0, layout.labelHeight - 0.78, 0]}>
        <sphereGeometry args={[0.13, 10, 8]} />
        <meshStandardMaterial color={indicatorColor} emissive={indicatorColor} emissiveIntensity={1} />
      </mesh>

      {showLabel && (
        <group position={[0, layout.labelHeight, 0]} renderOrder={20}>
          <HotspotLabel
            label={layout.label}
            isObjective={isObjective}
            isNearby={isNearby}
            indicatorColor={indicatorColor}
          />
        </group>
      )}
    </group>
  );
}
