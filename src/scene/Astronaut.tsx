import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Texture, type Group, type MeshStandardMaterial } from "three";
import { dampFactor } from "./sceneMath";
import type { AvatarId } from "../pages/__stubs__/avatarAdapter";

export interface AstronautMotion {
  moving: boolean;
}

interface AstronautProps {
  motionRef: RefObject<AstronautMotion>;
  reducedMotion: boolean;
  avatarId: AvatarId;
  customPhotoUrl?: string | null;
}

const SUIT = "#f5f4f0";
const SUIT_SHADE = "#d8dce3";
const CARBON = "#2b3240";
const METAL = "#9aa7b8";
const BOOT_SOLE = "#232833";
const VISOR_GOLD = "#f5a534";

const AVATAR_ACCENTS: Record<AvatarId, string> = {
  "avatar-01": "#ff7b2e",
  "avatar-02": "#38bdf8",
  "avatar-03": "#b985ff",
  "avatar-04": "#34d399",
  "avatar-custom": "#facc15",
};

const VISOR_TINTS: Record<AvatarId, string> = {
  "avatar-01": "#f59e0b",
  "avatar-02": "#38bdf8",
  "avatar-03": "#a78bfa",
  "avatar-04": "#2dd4bf",
  "avatar-custom": VISOR_GOLD,
};

/**
 * Stylized, high-craft NASA Artemis-inspired 3D astronaut character.
 * Local +Z is the facing direction (visor and chest DCM), so parent Y rotation shows heading.
 */
export default function Astronaut({
  motionRef,
  reducedMotion,
  avatarId,
  customPhotoUrl,
}: AstronautProps) {
  const accent = AVATAR_ACCENTS[avatarId] || "#ff7b2e";
  const visorColor = VISOR_TINTS[avatarId] || VISOR_GOLD;

  const photoTexture = useMemo(() => {
    if (!customPhotoUrl) return null;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = customPhotoUrl;
    const tex = new Texture(img);
    img.onload = () => {
      tex.needsUpdate = true;
    };
    return tex;
  }, [customPhotoUrl]);

  useEffect(() => () => photoTexture?.dispose(), [photoTexture]);

  const bodyRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);
  const leftLegRef = useRef<Group>(null);
  const rightLegRef = useRef<Group>(null);
  const leftArmRef = useRef<Group>(null);
  const rightArmRef = useRef<Group>(null);
  const beaconMatRef = useRef<MeshStandardMaterial>(null);
  const thrusterRef = useRef<Group>(null);

  const phaseRef = useRef(0);
  const swingRef = useRef(0);
  const idleTimeRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const moving = motionRef.current.moving && !reducedMotion;
    const target = moving ? 1 : 0;

    swingRef.current += (target - swingRef.current) * dampFactor(11, dt);
    if (moving) phaseRef.current += dt * 10.5;
    if (!reducedMotion) idleTimeRef.current += dt;

    const swing = Math.sin(phaseRef.current) * 0.62 * swingRef.current;
    const idleBreath = reducedMotion ? 0 : Math.sin(idleTimeRef.current * 2.4) * 0.014;
    const idleLook = reducedMotion
      ? 0
      : Math.sin(idleTimeRef.current * 1.1) * 0.16 * (1 - swingRef.current);

    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = -swing * 0.85;
      leftArmRef.current.rotation.z = 0.08 + Math.abs(swing) * 0.08;
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = swing * 0.85;
      rightArmRef.current.rotation.z = -(0.08 + Math.abs(swing) * 0.08);
    }
    if (bodyRef.current) {
      bodyRef.current.position.y =
        Math.abs(Math.sin(phaseRef.current)) * 0.065 * swingRef.current + idleBreath;
      // Subtle athletic forward lean while walking
      bodyRef.current.rotation.x = 0.09 * swingRef.current;
    }
    if (headRef.current) {
      headRef.current.rotation.y = idleLook;
      headRef.current.rotation.z = Math.sin(phaseRef.current) * 0.04 * swingRef.current;
    }
    if (beaconMatRef.current) {
      beaconMatRef.current.emissiveIntensity =
        0.55 + (reducedMotion ? 0.25 : (Math.sin(idleTimeRef.current * 4.2) * 0.5 + 0.5) * 0.9);
    }
    if (thrusterRef.current) {
      thrusterRef.current.visible = swingRef.current > 0.25;
      const scale = 0.65 + swingRef.current * 0.55 + Math.sin(idleTimeRef.current * 26) * 0.12;
      thrusterRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <group>
      {/* Soft grounded contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} name="contact-shadow">
        <circleGeometry args={[0.52, 28]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Articulated Legs with knee pads & chunky Martian tread boots */}
        {(
          [
            [-0.155, leftLegRef],
            [0.155, rightLegRef],
          ] as const
        ).map(([x, ref]) => (
          <group key={x} ref={ref} position={[x, 0.64, 0]}>
            {/* Upper & lower leg suit */}
            <mesh position={[0, -0.28, 0]}>
              <capsuleGeometry args={[0.105, 0.36, 8, 16]} />
              <meshStandardMaterial color={SUIT_SHADE} roughness={0.42} metalness={0.12} />
            </mesh>
            {/* Knee armor pad */}
            <mesh position={[0, -0.26, 0.085]}>
              <boxGeometry args={[0.14, 0.11, 0.06]} />
              <meshStandardMaterial color={CARBON} roughness={0.45} metalness={0.35} />
            </mesh>
            {/* Accent knee stripe */}
            <mesh position={[0, -0.18, 0]}>
              <cylinderGeometry args={[0.112, 0.112, 0.045, 16]} />
              <meshStandardMaterial color={accent} roughness={0.35} metalness={0.2} />
            </mesh>
            {/* Boot ankle cuff */}
            <mesh position={[0, -0.49, 0.01]}>
              <cylinderGeometry args={[0.105, 0.115, 0.1, 16]} />
              <meshStandardMaterial color={SUIT} roughness={0.38} metalness={0.15} />
            </mesh>
            {/* Boot upper */}
            <mesh position={[0, -0.555, 0.05]}>
              <boxGeometry args={[0.21, 0.095, 0.31]} />
              <meshStandardMaterial color={CARBON} roughness={0.5} metalness={0.28} />
            </mesh>
            {/* Boot tread sole */}
            <mesh position={[0, -0.605, 0.05]}>
              <boxGeometry args={[0.225, 0.045, 0.33]} />
              <meshStandardMaterial color={BOOT_SOLE} roughness={0.85} metalness={0.1} />
            </mesh>
            {/* Metallic toe cap */}
            <mesh position={[0, -0.56, 0.19]}>
              <sphereGeometry args={[0.085, 12, 10]} />
              <meshStandardMaterial color={METAL} roughness={0.3} metalness={0.65} />
            </mesh>
          </group>
        ))}

        {/* Sculpted Torso */}
        <mesh position={[0, 0.96, 0]}>
          <capsuleGeometry args={[0.295, 0.38, 10, 20]} />
          <meshStandardMaterial color={SUIT} roughness={0.34} metalness={0.12} />
        </mesh>

        {/* Carbon Waist Belt & Metallic Buckle */}
        <mesh position={[0, 0.69, 0]}>
          <cylinderGeometry args={[0.285, 0.275, 0.095, 20]} />
          <meshStandardMaterial color={CARBON} roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, 0.69, 0.275]}>
          <boxGeometry args={[0.14, 0.08, 0.05]} />
          <meshStandardMaterial color={accent} roughness={0.3} metalness={0.55} />
        </mesh>

        {/* Metallic Neck Locking Ring */}
        <mesh position={[0, 1.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.23, 0.042, 12, 24]} />
          <meshStandardMaterial color={METAL} roughness={0.26} metalness={0.72} />
        </mesh>

        {/* Chest Display & Control Module (DCM) */}
        <group position={[0, 0.98, 0.275]}>
          <mesh>
            <boxGeometry args={[0.3, 0.22, 0.08]} />
            <meshStandardMaterial color={CARBON} roughness={0.38} metalness={0.45} />
          </mesh>
          {/* Glowing Telemetry Screen */}
          <mesh position={[-0.04, 0.02, 0.043]}>
            <boxGeometry args={[0.14, 0.09, 0.01]} />
            <meshStandardMaterial
              color={accent}
              emissive={accent}
              emissiveIntensity={0.65}
              roughness={0.2}
            />
          </mesh>
          {/* Life-support Green LED */}
          <mesh position={[0.085, 0.045, 0.044]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial color="#4ade80" emissive="#4ade80" emissiveIntensity={1.2} />
          </mesh>
          {/* Accent button bar */}
          <mesh position={[0.085, -0.025, 0.044]}>
            <boxGeometry args={[0.045, 0.04, 0.015]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.5} />
          </mesh>
        </group>

        {/* Signature Per-Avatar Gear */}
        {avatarId === "avatar-01" && (
          <group>
            {/* Commander Chest Beacon & Shoulder Chevrons */}
            <mesh position={[0, 1.18, 0.29]}>
              <boxGeometry args={[0.14, 0.06, 0.045]} />
              <meshStandardMaterial color="#fff2d6" emissive={accent} emissiveIntensity={0.7} />
            </mesh>
            {[-0.32, 0.32].map((sx) => (
              <mesh key={sx} position={[sx, 1.24, 0]}>
                <boxGeometry args={[0.14, 0.055, 0.16]} />
                <meshStandardMaterial color={accent} roughness={0.3} metalness={0.4} />
              </mesh>
            ))}
          </group>
        )}

        {avatarId === "avatar-03" && (
          <group>
            {/* Luminous Cosmic Halo Rings on Shoulders */}
            {[-0.4, 0.4].map((sx) => (
              <mesh key={sx} position={[sx, 1.22, 0]} rotation={[0, 0, Math.PI / 2]}>
                <torusGeometry args={[0.115, 0.024, 10, 20]} />
                <meshStandardMaterial
                  color={accent}
                  emissive={accent}
                  emissiveIntensity={0.65}
                  roughness={0.25}
                />
              </mesh>
            ))}
          </group>
        )}

        {avatarId === "avatar-04" && (
          <mesh position={[0, 0.82, 0.305]}>
            <torusGeometry args={[0.095, 0.025, 10, 20]} />
            <meshStandardMaterial
              color={accent}
              emissive={accent}
              emissiveIntensity={0.75}
              roughness={0.2}
            />
          </mesh>
        )}

        {/* Detailed PLSS Life-Support Backpack (local -Z) */}
        <group position={[0, 1.0, -0.32]}>
          <mesh>
            <boxGeometry args={[0.48, 0.56, 0.22]} />
            <meshStandardMaterial color={SUIT_SHADE} roughness={0.38} metalness={0.2} />
          </mesh>
          {/* Twin Pressurized O2 Cylinders */}
          {[-0.14, 0.14].map((cx) => (
            <mesh key={cx} position={[cx, 0, -0.11]}>
              <capsuleGeometry args={[0.08, 0.32, 8, 14]} />
              <meshStandardMaterial color={METAL} roughness={0.28} metalness={0.68} />
            </mesh>
          ))}
          {/* Accent Trim Stripe */}
          <mesh position={[0, 0.14, -0.12]}>
            <boxGeometry args={[0.42, 0.06, 0.04]} />
            <meshStandardMaterial color={accent} roughness={0.35} metalness={0.3} />
          </mesh>
          {/* Pulsing Life-Support Beacon on Top of Pack */}
          <mesh position={[0.17, 0.31, -0.02]}>
            <sphereGeometry args={[0.038, 12, 12]} />
            <meshStandardMaterial
              ref={beaconMatRef}
              color="#4ade80"
              emissive="#4ade80"
              emissiveIntensity={0.9}
            />
          </mesh>
          {/* Subtle Thruster Micro-Glow while moving */}
          <group ref={thrusterRef} position={[0, -0.32, -0.04]} visible={false}>
            {[-0.12, 0.12].map((tx) => (
              <mesh key={tx} position={[tx, 0, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.055, 0.18, 10]} />
                <meshStandardMaterial
                  color="#7dd3fc"
                  emissive="#38bdf8"
                  emissiveIntensity={1.6}
                  transparent
                  opacity={0.75}
                />
              </mesh>
            ))}
          </group>
        </group>

        {/* Articulated Arms with Shoulder Pads, Wrist Cuffs & Insulated Gloves */}
        {(
          [
            [-0.39, leftArmRef, false],
            [0.39, rightArmRef, true],
          ] as const
        ).map(([x, ref, isRight]) => (
          <group key={x} ref={ref} position={[x, 1.18, 0]}>
            {/* Rounded Shoulder Cap */}
            <mesh position={[0, 0.02, 0]}>
              <sphereGeometry args={[0.115, 14, 12]} />
              <meshStandardMaterial color={SUIT} roughness={0.35} metalness={0.14} />
            </mesh>
            {/* Arm Sleeve */}
            <mesh position={[0, -0.22, 0]}>
              <capsuleGeometry args={[0.085, 0.3, 8, 14]} />
              <meshStandardMaterial color={SUIT} roughness={0.38} metalness={0.12} />
            </mesh>
            {/* Accent Wrist Ring */}
            <mesh position={[0, -0.36, 0]}>
              <cylinderGeometry args={[0.092, 0.092, 0.05, 14]} />
              <meshStandardMaterial
                color={accent}
                emissive={isRight && avatarId === "avatar-02" ? accent : "#000000"}
                emissiveIntensity={isRight && avatarId === "avatar-02" ? 0.7 : 0}
                roughness={0.35}
                metalness={0.3}
              />
            </mesh>
            {/* Insulated Space Glove */}
            <mesh position={[0, -0.44, 0.015]}>
              <sphereGeometry args={[0.095, 12, 12]} />
              <meshStandardMaterial color={CARBON} roughness={0.5} metalness={0.25} />
            </mesh>
          </group>
        ))}

        {/* Helmet Assembly (Animated idle look-around) */}
        <group ref={headRef} position={[0, 1.56, 0]}>
          {/* Smooth Ceramic-White Outer Helmet */}
          <mesh>
            <sphereGeometry args={[0.315, 28, 20]} />
            <meshStandardMaterial color={SUIT} roughness={0.28} metalness={0.14} />
          </mesh>

          {/* Visor Rim Collar */}
          <mesh position={[0, 0.01, 0.085]} scale={[1.03, 0.84, 1.02]}>
            <sphereGeometry args={[0.26, 24, 18, 0, Math.PI, 0, Math.PI]} />
            <meshStandardMaterial color={CARBON} roughness={0.35} metalness={0.55} />
          </mesh>

          {/* Glossy Gold/Iridescent Curved Reflective Visor */}
          <mesh position={[0, 0.01, 0.11]} scale={[1, 0.8, 1]}>
            <sphereGeometry args={[0.248, 28, 20, 0, Math.PI, 0, Math.PI]} />
            <meshStandardMaterial
              color={visorColor}
              metalness={0.88}
              roughness={0.09}
              emissive={visorColor}
              emissiveIntensity={0.18}
            />
          </mesh>

          {/* Dual Side Helmet LED Headlamps & Ear Comms Pods */}
          {[-0.305, 0.305].map((hx) => (
            <group key={hx} position={[hx, 0.02, 0.03]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.068, 0.078, 0.06, 14]} />
                <meshStandardMaterial color={CARBON} roughness={0.4} metalness={0.5} />
              </mesh>
              {/* Glowing LED Lamp */}
              <mesh position={[0, 0.035, 0.055]}>
                <sphereGeometry args={[0.028, 10, 10]} />
                <meshStandardMaterial
                  color="#fffbeb"
                  emissive="#fef08a"
                  emissiveIntensity={1.35}
                />
              </mesh>
            </group>
          ))}

          {/* Top Helmet Accent Crest */}
          <mesh position={[0, 0.305, -0.02]}>
            <boxGeometry args={[0.085, 0.045, 0.24]} />
            <meshStandardMaterial color={accent} roughness={0.3} metalness={0.45} />
          </mesh>

          {/* Orion Telemetry Antenna Mast */}
          {avatarId === "avatar-02" && (
            <group position={[0.22, 0.24, -0.04]}>
              <mesh position={[0, 0.13, 0]}>
                <cylinderGeometry args={[0.014, 0.018, 0.26, 10]} />
                <meshStandardMaterial color={METAL} metalness={0.75} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.27, 0]}>
                <sphereGeometry args={[0.048, 14, 12]} />
                <meshStandardMaterial
                  color={accent}
                  emissive={accent}
                  emissiveIntensity={1.1}
                />
              </mesh>
            </group>
          )}

          {/* Custom Uploaded Face Photo inside Visor */}
          {photoTexture && avatarId === "avatar-custom" && (
            <mesh position={[0, 0.01, 0.265]}>
              <circleGeometry args={[0.155, 28]} />
              <meshBasicMaterial map={photoTexture} toneMapped={false} />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}
