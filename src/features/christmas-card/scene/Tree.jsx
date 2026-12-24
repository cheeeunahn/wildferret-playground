import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OrnamentModel, TOPPER_GEOMETRY } from './ornamentModels.jsx';
import { softDot } from './textures.js';

const TOP = 4.15;
const TAP_SLOP = 6;
const BULBS = 72;
const BULB_COLORS = ['#ffe1a0', '#ffd28a', '#ffb49a', '#ffe6b5', '#d9e8cf'];
const SEGMENTS = 160;

// The tree is six skirts, widest at the bottom. Each flares out to a softly
// scalloped rim and wears a blanket of snow. `lobes` is how many scallops.
const TIERS = [
  { top: 2.0, height: 1.25, radius: 1.32, lobes: 17, phase: 0.0 },
  { top: 2.5, height: 1.1, radius: 1.12, lobes: 15, phase: 1.1 },
  { top: 2.98, height: 1.0, radius: 0.93, lobes: 13, phase: 2.3 },
  { top: 3.42, height: 0.9, radius: 0.74, lobes: 11, phase: 0.6 },
  { top: 3.82, height: 0.8, radius: 0.55, lobes: 9, phase: 1.9 },
  { top: TOP, height: 0.7, radius: 0.36, lobes: 7, phase: 3.0 },
];

// A point on a skirt: v runs from the peak (0) to the rim (1).
function skirtPoint(tier, v, angle, out) {
  const rim = v ** 3;
  const lobe = Math.cos(tier.lobes * angle + tier.phase);
  const needles = Math.sin(tier.lobes * 3 * angle + v * 7 + tier.phase);
  const r = tier.radius * v ** 0.8 * (1 + 0.095 * rim * lobe + 0.014 * v * needles);
  const y = tier.top - tier.height * v ** 1.25 - 0.065 * rim * lobe;
  return out.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
}

// How far the tree reaches at a height and angle: the outermost skirt there.
function reachAt(y, angle) {
  let reach = 0;
  const point = new THREE.Vector3();
  for (const tier of TIERS) {
    if (y > tier.top || y < skirtPoint(tier, 1, angle, point).y) continue;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 12; i += 1) {
      const mid = (low + high) / 2;
      if (skirtPoint(tier, mid, angle, point).y > y) low = mid;
      else high = mid;
    }
    skirtPoint(tier, (low + high) / 2, angle, point);
    reach = Math.max(reach, Math.hypot(point.x, point.z));
  }
  return reach;
}

// Builds a closed-around surface from a function of (row 0..1, angle), with
// smooth normals across the seam where the angle wraps.
function surface(rows, paint) {
  const columns = SEGMENTS + 1;
  const positions = new Float32Array(columns * rows * 3);
  const colors = new Float32Array(columns * rows * 3);
  const point = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < columns; i += 1) {
    const angle = (i / SEGMENTS) * Math.PI * 2;
    for (let j = 0; j < rows; j += 1) {
      paint(j / (rows - 1), angle, point, color);
      positions.set([point.x, point.y, point.z], (i * rows + j) * 3);
      colors.set([color.r, color.g, color.b], (i * rows + j) * 3);
    }
  }
  const index = [];
  for (let i = 0; i < SEGMENTS; i += 1) {
    for (let j = 0; j < rows - 1; j += 1) {
      const a = i * rows + j;
      const b = (i + 1) * rows + j;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  const first = new THREE.Vector3();
  const last = new THREE.Vector3();
  for (let j = 0; j < rows; j += 1) {
    first.fromBufferAttribute(normal, j);
    last.fromBufferAttribute(normal, SEGMENTS * rows + j);
    first.add(last).normalize();
    normal.setXYZ(j, first.x, first.y, first.z);
    normal.setXYZ(SEGMENTS * rows + j, first.x, first.y, first.z);
  }
  return geometry;
}

const NEEDLE_TOP = new THREE.Color('#174e3c');
const NEEDLE_RIM = new THREE.Color('#3b8062');
const NEEDLE_UNDER = new THREE.Color('#102f29');

// The green of one skirt: deeper near the trunk, brighter at the rim, and
// dark on the underside that tucks back in below the rim.
function needlesGeometry(tier) {
  const under = new THREE.Vector3();
  return surface(30, (t, angle, point, color) => {
    if (t <= 0.8) {
      const v = t / 0.8;
      skirtPoint(tier, v, angle, point);
      color.lerpColors(NEEDLE_TOP, NEEDLE_RIM, v ** 2);
      const ridge = Math.cos(tier.lobes * angle + tier.phase);
      color.multiplyScalar(0.94 + 0.1 * ridge + 0.035 * Math.sin(angle * 63 + v * 32));
      return;
    }
    const back = (t - 0.8) / 0.2;
    skirtPoint(tier, 1, angle, point);
    under.set(point.x, 0, point.z).multiplyScalar(-0.75 * back);
    point.add(under);
    point.y += 0.16 * back;
    color.lerpColors(NEEDLE_RIM, NEEDLE_UNDER, Math.min(1, back * 3));
  });
}

// Snow lying on a skirt, with an uneven lower edge. Every skirt but the top
// one is half hidden under the skirt above, so its snow starts just inside
// that overlap and stops well short of the rim, so plenty of green shows.
function snowGeometry(tier, index) {
  const white = new THREE.Color('#fff9ed');
  const shade = new THREE.Color('#c9dfe1');
  const top = index === TIERS.length - 1;
  const from = top ? 0 : 0.47;
  return surface(22, (t, angle, point, color) => {
    const edge =
      (top ? 0.69 : 0.81) +
      0.065 * Math.cos(tier.lobes * angle + tier.phase) +
      0.045 * Math.sin(5 * angle + index * 1.7) +
      0.025 * Math.cos(9 * angle + index);
    // Roll the last few rows underneath to give the snow a rounded lip.
    const cover = Math.min(t / 0.86, 1);
    skirtPoint(tier, from + cover * (edge - from), angle, point);
    const thick = 0.018 + 0.048 * Math.sin(Math.PI * cover * 0.85);
    const reach = Math.hypot(point.x, point.z) || 1;
    point.x *= 1 + thick / reach;
    point.z *= 1 + thick / reach;
    point.y += thick - Math.max(0, (t - 0.86) / 0.14) * 0.035;
    color.lerpColors(white, shade, Math.max(0, (t - 0.7) / 0.3) * 0.65);
  });
}

// Scales its children in with a small overshoot, then stops costing anything.
function useSpring(ref, target, stiffness = 170, damping = 13) {
  const state = useRef({ x: 0, v: 0, at: null });
  useFrame((_, delta) => {
    const s = state.current;
    // A new target while still on the way to the old one: the spring is no
    // longer resting where it last came to rest, so it has to run again.
    if (s.target !== target) {
      s.target = target;
      s.at = null;
    }
    if (s.at === target) return;
    const dt = Math.min(delta, 0.05);
    s.v += (stiffness * (target - s.x) - damping * s.v) * dt;
    s.x += s.v * dt;
    if (Math.abs(target - s.x) < 0.001 && Math.abs(s.v) < 0.01) {
      s.x = target;
      s.v = 0;
      s.at = target;
    }
    const scale = Math.max(s.x, 0.0001);
    ref.current.scale.setScalar(scale);
    ref.current.visible = scale > 0.001;
  });
}

function Pop({ children, ...props }) {
  const ref = useRef();
  useSpring(ref, 1);
  return (
    <group ref={ref} scale={0.0001} {...props}>
      {children}
    </group>
  );
}

function Branches({ hitRef }) {
  const tiers = useMemo(
    () =>
      TIERS.map((tier, i) => ({
        key: tier.top,
        needles: needlesGeometry(tier),
        snow: snowGeometry(tier, i),
      })),
    [],
  );

  return (
    <>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.22, 1, 14]} />
        <meshStandardMaterial color="#5a3a24" roughness={0.95} />
      </mesh>
      {/* A tap on the branches does nothing itself, but it is not a tap on
          the sky either, so it must not fall through to the fireworks. */}
      <group ref={hitRef} onClick={(event) => event.stopPropagation()}>
      {tiers.map((tier) => (
        <group key={tier.key}>
          <mesh geometry={tier.needles} castShadow receiveShadow>
            <meshPhysicalMaterial
              vertexColors
              roughness={0.92}
              sheen={0.35}
              sheenRoughness={0.8}
              sheenColor="#98c7a9"
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh geometry={tier.snow} receiveShadow>
            {/* A little light of its own keeps shaded snow white, not grey. */}
            <meshStandardMaterial
              vertexColors
              roughness={0.94}
              emissive="#bbd3d5"
              emissiveIntensity={0.12}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
      </group>
    </>
  );
}

function lightPosition(u) {
  const y = 0.89 + u * (TOP - 0.26 - 0.89);
  const angle = u * Math.PI * 2 * 4.25 + 0.3;
  const r = reachAt(y, angle) + 0.065;
  return new THREE.Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r);
}

function Garland() {
  const geometry = useMemo(() => {
    const points = Array.from({ length: 321 }, (_, i) => lightPosition(i / 320));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 480, 0.008, 5, false);
  }, []);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#9b8752" roughness={0.7} metalness={0.35} />
    </mesh>
  );
}

// Fairy lights, lit from the bottom up as the charge grows. Their colours are
// pushed past white so the bloom pass makes them glow.
function Bulbs({ power, lit }) {
  const mesh = useRef();
  const data = useMemo(() => {
    const dummy = new THREE.Object3D();
    const matrices = [];
    const colors = [];
    for (let i = 0; i < BULBS; i += 1) {
      // Even coverage of a cone puts more bulbs low, where it is widest.
      const u = 1 - Math.sqrt(1 - (i + 0.5) / BULBS);
      dummy.position.copy(lightPosition(u));
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
      colors.push(new THREE.Color(BULB_COLORS[i % BULB_COLORS.length]));
    }
    return {
      matrices,
      colors,
      off: new THREE.Color('#574f40'),
      scratch: new THREE.Color(),
    };
  }, []);

  useLayoutEffect(() => {
    data.matrices.forEach((matrix, i) => {
      mesh.current.setMatrixAt(i, matrix);
      mesh.current.setColorAt(i, data.off);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [data]);

  useFrame((state) => {
    const charge = lit ? 1 : power.current.charge;
    const on = Math.floor(charge * BULBS + 1e-6);
    const t = state.clock.elapsedTime;
    for (let i = 0; i < BULBS; i += 1) {
      if (i < on) {
        const twinkle = lit ? 0.88 + 0.12 * Math.sin(t * 1.4 + i * 1.7) : 1;
        data.scratch.copy(data.colors[i]).multiplyScalar(twinkle * 4.2);
        mesh.current.setColorAt(i, data.scratch);
      } else {
        mesh.current.setColorAt(i, data.off);
      }
    }
    mesh.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[null, null, BULBS]} frustumCulled={false}>
      <sphereGeometry args={[0.036, 10, 8]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

function Topper({ lit }) {
  const star = useRef();
  const halo = useRef();
  useFrame((state, delta) => {
    star.current.rotation.y += delta * 0.6;
    const target = lit ? 0.5 + 0.12 * Math.sin(state.clock.elapsedTime * 3) : 0;
    halo.current.material.opacity += (target - halo.current.material.opacity) * 0.08;
  });
  return (
    <Pop position={[0, TOP + 0.28, 0]}>
      <mesh ref={star} geometry={TOPPER_GEOMETRY} castShadow>
        <meshStandardMaterial
          color="#f2c14e"
          emissive="#ffb400"
          emissiveIntensity={lit ? 1.3 : 0.12}
          metalness={0.7}
          roughness={0.28}
        />
      </mesh>
      <sprite ref={halo} scale={[1.9, 1.9, 1]}>
        <spriteMaterial
          map={softDot()}
          color="#ffd98a"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </Pop>
  );
}

const GIFTS = [
  { p: [0.8, 0.2, 0.6], s: [0.42, 0.4, 0.42], r: 0.4, box: '#a24c42', ribbon: '#e8d4a6' },
  { p: [-0.85, 0.15, 0.5], s: [0.5, 0.3, 0.36], r: -0.5, box: '#53796f', ribbon: '#eee4cf' },
  { p: [-0.15, 0.13, 1.0], s: [0.3, 0.26, 0.3], r: 0.9, box: '#c7a16a', ribbon: '#93473e' },
  { p: [0.35, 0.16, -0.9], s: [0.38, 0.32, 0.38], r: 0.2, box: '#314f46', ribbon: '#e8d4a6' },
];

function Gift({ p, s, r, box, ribbon }) {
  return (
    <group position={p} rotation={[0, r, 0]}>
      <mesh scale={s} castShadow receiveShadow>
        <boxGeometry />
        <meshStandardMaterial color={box} roughness={0.55} />
      </mesh>
      <mesh scale={[s[0] * 1.02, s[1] * 1.02, s[2] * 0.2]}>
        <boxGeometry />
        <meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh scale={[s[0] * 0.2, s[1] * 1.02, s[2] * 1.02]}>
        <boxGeometry />
        <meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * s[0] * 0.14, s[1] / 2 + 0.035, 0]}
          rotation={[0, 0, side * 0.5]}
          scale={[s[0] * 0.16, 0.045, s[2] * 0.11]}
        >
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color={ribbon} roughness={0.35} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export default function Tree({
  shown,
  drag,
  ornaments,
  lit,
  power,
  canDecorate,
  dropRef,
  onRemove,
}) {
  const spin = useRef();
  const grow = useRef();
  const branches = useRef();
  useSpring(grow, shown ? 1 : 0, 60, 9);

  useFrame(() => {
    const d = drag.current;
    if (!d.active) {
      d.rot += d.vel;
      d.vel *= 0.94;
    }
    spin.current.rotation.y = d.rot;
  });

  // Where a dragged ornament lands: the first branch along the ray, turned
  // into the spinning tree's own coordinates so it stays put as the tree turns.
  useEffect(() => {
    dropRef.current = (raycaster) => {
      if (!canDecorate) return null;
      const [hit] = raycaster.intersectObject(branches.current, true);
      if (!hit) return null;
      const p = spin.current.worldToLocal(hit.point.clone());
      const reach = Math.hypot(p.x, p.z) || 1;
      // Hang it just off the branch rather than half inside it.
      const out = 0.08 / reach;
      return [
        Number((p.x * (1 + out)).toFixed(3)),
        Number((p.y - 0.04).toFixed(3)),
        Number((p.z * (1 + out)).toFixed(3)),
      ];
    };
    return () => {
      dropRef.current = null;
    };
  }, [canDecorate, dropRef]);

  const remove = (event, id) => {
    if (!canDecorate) return;
    event.stopPropagation();
    if (event.delta > TAP_SLOP) return;
    onRemove(id);
  };

  return (
    <group ref={grow} scale={0.0001} visible={false}>
      <group ref={spin}>
        <Branches hitRef={branches} />
        <Garland />
        {GIFTS.map((gift) => (
          <Gift key={gift.box} {...gift} />
        ))}
        <Bulbs power={power} lit={lit} />
        <Topper lit={lit} />
        {ornaments.map((o) => (
          <Pop key={o.id} position={o.p} rotation={[0, Math.atan2(o.p[0], o.p[2]), 0]}>
            <group onClick={(event) => remove(event, o.id)}>
              <OrnamentModel type={o.type} color={o.color} />
            </group>
          </Pop>
        ))}
      </group>
    </group>
  );
}
