import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const R = 0.46; // wheel radius
const HUB = 0.6; // height of the axle
const RUNGS = 22;
const FLOOR = HUB - R + 0.02; // where it stands on the rungs
const FUR = '#e9a95c';
const CREAM = '#fff3de';
const PINK = '#f6a7a4';

// Soft, slightly velvety fur: the sheen catches light at the edges.
function Fur({ color }) {
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={0.95}
      sheen={1}
      sheenRoughness={0.5}
      sheenColor="#fff1dc"
    />
  );
}

function Ball({ p, s, color, children }) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[1, 24, 18]} />
      {children ?? <Fur color={color} />}
    </mesh>
  );
}

function SantaHat() {
  // Bend the tapered crown backwards so the pompom falls behind the ears.
  const crown = useMemo(() => {
    const shape = new THREE.ConeGeometry(0.082, 0.15, 24, 12);
    const vertices = shape.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const t = THREE.MathUtils.clamp((vertices.getY(i) + 0.075) / 0.15, 0, 1);
      vertices.setXYZ(i, vertices.getX(i) - 0.115 * t * t,
        0.22 * t - 0.155 * t * t, vertices.getZ(i) * 0.85);
    }
    shape.computeVertexNormals();
    return shape;
  }, []);
  return (
    <group position={[0.155, 0.335, 0]} rotation={[0, 0, -0.08]}>
      <mesh geometry={crown} castShadow>
        <Fur color="#ba292d" />
      </mesh>
      <Ball p={[0, 0, 0]} s={[0.089, 0.022, 0.076]} color="#fff6e5" />
      <Ball p={[-0.115, 0.061, 0]} s={0.03} color="#fff6e5" />
    </group>
  );
}

function Wheel({ wheelRef }) {
  const rim = <meshStandardMaterial color="#d84a41" roughness={0.3} metalness={0.25} />;
  return (
    <group ref={wheelRef} position={[0, HUB, 0]}>
      {[-0.17, 0.17].map((z) => (
        <mesh key={z} position={[0, 0, z]} castShadow>
          <torusGeometry args={[R, 0.026, 12, 56]} />
          {rim}
        </mesh>
      ))}
      {Array.from({ length: RUNGS }, (_, i) => {
        const a = (i / RUNGS) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * R, Math.sin(a) * R, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.013, 0.013, 0.34, 8]} />
            <meshStandardMaterial color="#f0d2a6" roughness={0.6} />
          </mesh>
        );
      })}
      {[0, Math.PI / 3, (Math.PI * 2) / 3].map((a) => (
        <mesh key={a} position={[0, 0, -0.17]} rotation={[0, 0, a]}>
          <cylinderGeometry args={[0.014, 0.014, R * 2, 8]} />
          {rim}
        </mesh>
      ))}
    </group>
  );
}

function Stand() {
  const wood = <meshStandardMaterial color="#8a5a34" roughness={0.8} />;
  const length = Math.hypot(0.32, HUB);
  const lean = Math.atan2(0.32, HUB);
  return (
    <group position={[0, 0, -0.24]}>
      <mesh position={[-0.16, HUB / 2, 0]} rotation={[0, 0, -lean]} castShadow>
        <boxGeometry args={[0.055, length, 0.055]} />
        {wood}
      </mesh>
      <mesh position={[0.16, HUB / 2, 0]} rotation={[0, 0, lean]} castShadow>
        <boxGeometry args={[0.055, length, 0.055]} />
        {wood}
      </mesh>
      <mesh position={[0, HUB, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.16, 12]} />
        {wood}
      </mesh>
      <mesh position={[0, 0.03, 0.24]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.06, 0.64]} />
        {wood}
      </mesh>
    </group>
  );
}

const PAWS = [
  [0.13, 0.075],
  [0.13, -0.075],
  [-0.12, 0.085],
  [-0.12, -0.085],
];

// A round golden hamster in profile, facing +x.
function Body({ bodyRef, eyes, paws }) {
  return (
    <group ref={bodyRef} position={[0, FLOOR, 0]}>
      <Ball p={[-0.03, 0.175, 0]} s={[0.21, 0.172, 0.178]} color={FUR} />
      <Ball p={[0.02, 0.125, 0]} s={[0.175, 0.128, 0.158]} color={CREAM} />
      <Ball p={[-0.215, 0.14, 0]} s={0.03} color={CREAM} />
      <SantaHat />
      <Ball p={[0.15, 0.225, 0]} s={0.132} color={FUR} />
      <Ball p={[0.24, 0.185, 0]} s={[0.07, 0.058, 0.085]} color={CREAM} />
      {[-1, 1].map((side, i) => (
        <group key={side}>
          <Ball p={[0.19, 0.17, side * 0.078]} s={0.064} color={CREAM} />
          <Ball p={[0.214, 0.178, side * 0.118]} s={[0.022, 0.016, 0.012]}>
            <meshStandardMaterial color={PINK} roughness={0.9} />
          </Ball>
          <Ball p={[0.1, 0.342, side * 0.088]} s={[0.044, 0.05, 0.022]} color={FUR} />
          <Ball p={[0.108, 0.34, side * 0.096]} s={[0.028, 0.034, 0.014]}>
            <meshStandardMaterial color={PINK} roughness={0.8} />
          </Ball>
          <group
            ref={(node) => {
              eyes.current[i] = node;
            }}
            position={[0.243, 0.252, side * 0.066]}
          >
            <mesh scale={0.024}>
              <sphereGeometry args={[1, 16, 12]} />
              <meshPhysicalMaterial color="#1b120d" roughness={0.05} clearcoat={1} />
            </mesh>
            <mesh position={[0.014, 0.011, side * 0.006]} scale={0.007}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        </group>
      ))}
      <Ball p={[0.302, 0.2, 0]} s={0.015}>
        <meshStandardMaterial color="#e0736c" roughness={0.4} />
      </Ball>
      {PAWS.map(([x, z], i) => (
        <mesh
          key={`${x}${z}`}
          ref={(node) => {
            paws.current[i] = node;
          }}
          position={[x, 0.025, z]}
          scale={[0.045, 0.028, 0.034]}
          castShadow
        >
          <sphereGeometry args={[1, 14, 10]} />
          <meshStandardMaterial color="#f7cdb4" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

// A "z z Z" that drifts up while the hamster sleeps, before the tree is lit.
function sleepTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.textBaseline = 'middle';
  g.font = '700 38px system-ui, sans-serif';
  g.fillText('z', 18, 92);
  g.font = '700 54px system-ui, sans-serif';
  g.fillText('z', 44, 62);
  g.font = '700 70px system-ui, sans-serif';
  g.fillText('Z', 76, 30);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function Hamster({ shown, power, lit, onClick }) {
  const root = useRef();
  const wheel = useRef();
  const body = useRef();
  const snore = useRef();
  const eyes = useRef([]);
  const paws = useRef([]);
  const state = useRef({ scale: 0, stride: 0 });
  const zzz = useMemo(sleepTexture, []);

  useFrame((frame, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = power.current;
    const s = state.current;
    const t = frame.clock.elapsedTime;

    s.scale += ((shown ? 1.08 : 0) - s.scale) * Math.min(1, dt * 6);
    root.current.scale.setScalar(Math.max(s.scale, 0.0001));
    root.current.visible = s.scale > 0.01;

    // The wheel coasts down by itself; each tap gives it a push.
    p.speed *= Math.exp(-1.5 * dt);
    wheel.current.rotation.z -= p.speed * dt;

    const running = Math.min(p.speed / 4, 1);
    s.stride += p.speed * 2.2 * dt;
    // Asleep it breathes slowly; running it leans in and bounces.
    const breathe = 1 + Math.sin(t * 1.6) * 0.035 * (1 - running);
    body.current.scale.set(1, breathe, 1);
    body.current.position.x = running * 0.05;
    body.current.position.y = FLOOR + Math.abs(Math.sin(s.stride)) * 0.028 * running;
    body.current.rotation.z = (-0.12 + Math.sin(s.stride * 2) * 0.04) * running;
    paws.current.forEach((paw, i) => {
      if (!paw) return;
      const phase = i % 3 === 0 ? 0 : Math.PI;
      paw.position.x = PAWS[i][0] + Math.sin(s.stride + phase) * 0.06 * running;
      paw.position.y = 0.025 + Math.max(0, Math.cos(s.stride + phase)) * 0.035 * running;
    });

    // It ran to light the tree, so while the lights are on it stays up to
    // watch them: eyes open, no snoring.
    const asleep = lit ? 0 : 1 - Math.min(running * 6, 1);
    eyes.current.forEach((eye) => {
      if (eye) eye.scale.y = asleep > 0.5 ? 0.14 : 1;
    });
    const drift = (t * 0.35) % 1;
    snore.current.position.y = HUB + 0.55 + drift * 0.22;
    snore.current.material.opacity = asleep * Math.sin(drift * Math.PI) * 0.9;
  });

  const click = (event) => {
    event.stopPropagation();
    if (event.delta > 6) return;
    onClick();
  };

  return (
    <group ref={root} position={[1.22, 0, 1.55]} rotation={[0, -0.42, 0]} scale={0.0001}>
      <group onClick={click}>
        <Wheel wheelRef={wheel} />
        <Stand />
        <Body bodyRef={body} eyes={eyes} paws={paws} />
        {/* An unseen box so a thumb does not have to find a thin rim. */}
        <mesh position={[0, HUB, 0]}>
          <boxGeometry args={[1.05, 1.2, 0.55]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      </group>
      <sprite ref={snore} position={[0.46, HUB + 0.55, 0.1]} scale={[0.34, 0.34, 1]}>
        <spriteMaterial map={zzz} transparent opacity={0} depthWrite={false} />
      </sprite>
    </group>
  );
}
