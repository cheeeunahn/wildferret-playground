import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { skyTexture, snowDot, softDot } from './textures.js';

// The sky is drawn in the scene rather than behind a see-through canvas, so
// lights and fireworks can simply add their colour on top of it.
export function Sky() {
  return (
    <mesh position={[0, 15, -46]} renderOrder={-1}>
      <planeGeometry args={[240, 50]} />
      <meshBasicMaterial map={skyTexture()} fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

let moonTexture = null;

function moon() {
  if (moonTexture) return moonTexture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  const glow = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  glow.addColorStop(0, 'rgba(255,246,220,0.55)');
  glow.addColorStop(0.3, 'rgba(255,240,205,0.16)');
  glow.addColorStop(1, 'rgba(255,240,205,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 256, 256);
  const disc = g.createRadialGradient(116, 116, 4, 128, 128, 40);
  disc.addColorStop(0, '#fffdf2');
  disc.addColorStop(1, '#f6e7bd');
  g.fillStyle = disc;
  g.beginPath();
  g.arc(128, 128, 38, 0, Math.PI * 2);
  g.fill();
  // A few faint seas, so it reads as the moon and not a lamp.
  g.fillStyle = 'rgba(190,170,130,0.22)';
  for (const [x, y, r] of [[114, 118, 9], [140, 108, 6], [134, 142, 11], [112, 144, 5]]) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  moonTexture = new THREE.CanvasTexture(canvas);
  moonTexture.colorSpace = THREE.SRGBColorSpace;
  return moonTexture;
}

export function Moon() {
  return (
    <sprite position={[5.2, 14.5, -44]} scale={[9, 9, 1]}>
      <spriteMaterial map={moon()} color="#ffffff" transparent depthWrite={false} fog={false} />
    </sprite>
  );
}

export function Stars() {
  const positions = useMemo(() => {
    const array = new Float32Array(100 * 3);
    for (let i = 0; i < 100; i += 1) {
      array[i * 3] = (Math.random() - 0.5) * 90;
      array[i * 3 + 1] = 5 + Math.random() * 34;
      array[i * 3 + 2] = -40;
    }
    return array;
  }, []);
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={softDot()}
        size={0.21}
        color="#fff6dc"
        transparent
        opacity={0.65}
        depthWrite={false}
        fog={false}
      />
    </points>
  );
}

const SNOW_LAYERS = [
  { count: 300, size: 0.065, opacity: 0.5, near: -15, depth: 11, speed: 0.26 },
  { count: 210, size: 0.085, opacity: 0.8, near: -4, depth: 7, speed: 0.42 },
  { count: 65, size: 0.1, opacity: 0.5, near: 3, depth: 4, speed: 0.55 },
];

function SnowLayer({ layer, heavy, calm }) {
  const ref = useRef();
  const flakes = useMemo(() => {
    const positions = new Float32Array(layer.count * 3);
    const speeds = new Float32Array(layer.count);
    const phases = new Float32Array(layer.count);
    for (let i = 0; i < layer.count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = Math.random() * 13;
      positions[i * 3 + 2] = layer.near + Math.random() * layer.depth;
      speeds[i] = layer.speed * (0.7 + Math.random() * 0.8);
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, phases };
  }, [layer]);

  useEffect(() => {
    ref.current.geometry.setDrawRange(0, heavy ? layer.count : Math.floor(layer.count * 0.55));
  }, [heavy, layer]);

  useFrame((state, delta) => {
    if (calm) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const { positions, speeds, phases } = flakes;
    const breeze = 0.1 + 0.13 * Math.sin(t * 0.27);
    const count = heavy ? layer.count : Math.floor(layer.count * 0.55);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] += (breeze + Math.sin(t * speeds[i] + phases[i]) * 0.19) * dt;
      positions[i * 3 + 1] -= speeds[i] * dt;
      if (positions[i * 3 + 1] < -0.15) {
        positions[i * 3] = (Math.random() - 0.5) * 24;
        positions[i * 3 + 1] = 13;
      }
      if (positions[i * 3] > 12) positions[i * 3] = -12;
      if (positions[i * 3] < -12) positions[i * 3] = 12;
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[flakes.positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={layer.near > 0 ? softDot() : snowDot()}
        size={layer.size}
        color="#f3f5ed"
        transparent
        opacity={layer.opacity}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

export function Snow({ heavy, calm }) {
  return SNOW_LAYERS.map((layer) => (
    <SnowLayer key={layer.near} layer={layer} heavy={heavy} calm={calm} />
  ));
}

const BURSTS = 8;
const SPARKS = 72;
const PALETTE = ['#ffd27a', '#ff8a7a', '#8fdcff', '#b6ff9a', '#ffb3ec', '#ffffff'];

// A fixed pool of sparks: each burst reuses the oldest slot, so tapping fast
// never allocates.
export function Fireworks({ apiRef }) {
  const ref = useRef();
  const pool = useMemo(() => {
    const total = BURSTS * SPARKS;
    return {
      positions: new Float32Array(total * 3),
      colors: new Float32Array(total * 3),
      base: new Float32Array(total * 3),
      velocity: new Float32Array(total * 3),
      life: new Float32Array(total),
      next: 0,
      live: false,
    };
  }, []);

  useEffect(() => {
    const color = new THREE.Color();
    apiRef.current = (x, y, z) => {
      const slot = pool.next;
      pool.next = (pool.next + 1) % BURSTS;
      pool.live = true;
      color.set(PALETTE[Math.floor(Math.random() * PALETTE.length)]);
      for (let k = 0; k < SPARKS; k += 1) {
        const i = slot * SPARKS + k;
        // A random direction on the sphere, with a little spread in speed.
        const u = Math.random() * 2 - 1;
        const a = Math.random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        const speed = 2 + Math.random() * 1.6;
        pool.positions.set([x, y, z], i * 3);
        pool.velocity.set(
          [Math.cos(a) * s * speed, u * speed, Math.sin(a) * s * speed],
          i * 3,
        );
        pool.base.set([color.r * 2.4, color.g * 2.4, color.b * 2.4], i * 3);
        pool.life[i] = 0.75 + Math.random() * 0.25;
      }
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, pool]);

  useFrame((_, delta) => {
    if (!pool.live) return;
    const dt = Math.min(delta, 0.05);
    const drag = Math.exp(-1.4 * dt);
    let any = false;
    for (let i = 0; i < BURSTS * SPARKS; i += 1) {
      if (pool.life[i] <= 0) continue;
      pool.life[i] -= dt / 2.2;
      const fade = Math.max(pool.life[i], 0) ** 1.4;
      for (let c = 0; c < 3; c += 1) {
        pool.velocity[i * 3 + c] *= drag;
        pool.positions[i * 3 + c] += pool.velocity[i * 3 + c] * dt;
        pool.colors[i * 3 + c] = pool.base[i * 3 + c] * fade;
      }
      pool.velocity[i * 3 + 1] -= 1.1 * dt;
      any = true;
    }
    pool.live = any;
    const { position, color } = ref.current.geometry.attributes;
    position.needsUpdate = true;
    color.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pool.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[pool.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={softDot()}
        size={0.3}
        vertexColors
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        fog={false}
        toneMapped={false}
      />
    </points>
  );
}
