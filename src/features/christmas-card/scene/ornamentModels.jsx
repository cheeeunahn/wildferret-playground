import * as THREE from 'three';
import { caneTexture } from './textures.js';

function starGeometry(outer, inner, depth) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? inner : outer;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.6,
    bevelSize: inner * 0.22,
    bevelSegments: 1,
  });
  geometry.center();
  return geometry;
}

function caneGeometry() {
  const points = [
    new THREE.Vector3(0, -0.19, 0),
    new THREE.Vector3(0, 0.07, 0),
  ];
  for (let i = 1; i <= 8; i += 1) {
    const a = Math.PI - (i / 8) * Math.PI * 1.05;
    points.push(
      new THREE.Vector3(0.065 + Math.cos(a) * 0.065, 0.07 + Math.sin(a) * 0.065, 0),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 28, 0.027, 8);
}

function bellGeometry() {
  const profile = [
    [0, 0.12],
    [0.035, 0.115],
    [0.055, 0.08],
    [0.07, 0],
    [0.09, -0.07],
    [0.125, -0.105],
    [0.13, -0.12],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(profile, 28);
}

// Every ornament of a kind shares one geometry; only the materials differ.
const G = {
  bauble: new THREE.SphereGeometry(0.13, 32, 22),
  cap: new THREE.CylinderGeometry(0.034, 0.04, 0.05, 10),
  cane: caneGeometry(),
  bell: bellGeometry(),
  ball: new THREE.SphereGeometry(1, 20, 14),
  limb: new THREE.CapsuleGeometry(0.026, 0.07, 3, 8),
  star: starGeometry(0.14, 0.06, 0.035),
  topper: starGeometry(0.3, 0.125, 0.07),
  tail: new THREE.ConeGeometry(0.035, 0.12, 4),
};

const GOLD = '#d9b25a';
const DOUGH = '#b06a34';

function Bauble({ color }) {
  return (
    <>
      <mesh geometry={G.bauble}>
        <meshPhysicalMaterial
          color={color}
          metalness={0.75}
          roughness={0.16}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={4}
        />
      </mesh>
      <mesh geometry={G.cap} position={[0, 0.135, 0]}>
        <meshStandardMaterial color={GOLD} metalness={0.9} roughness={0.3} envMapIntensity={4} />
      </mesh>
    </>
  );
}

function Cane({ color }) {
  return (
    <mesh geometry={G.cane} rotation={[0, 0, 0.15]}>
      <meshPhongMaterial map={caneTexture(color)} shininess={50} />
    </mesh>
  );
}

function Gingerbread({ color }) {
  const dough = <meshStandardMaterial color={DOUGH} roughness={0.85} />;
  return (
    <group position={[0, 0.02, 0]}>
      <mesh geometry={G.ball} position={[0, 0.1, 0]} scale={[0.07, 0.07, 0.04]}>
        {dough}
      </mesh>
      <mesh geometry={G.ball} position={[0, -0.01, 0]} scale={[0.075, 0.09, 0.04]}>
        {dough}
      </mesh>
      <mesh geometry={G.limb} position={[-0.085, 0.02, 0]} rotation={[0, 0, -1.1]}>
        {dough}
      </mesh>
      <mesh geometry={G.limb} position={[0.085, 0.02, 0]} rotation={[0, 0, 1.1]}>
        {dough}
      </mesh>
      <mesh geometry={G.limb} position={[-0.042, -0.12, 0]} rotation={[0, 0, -0.25]}>
        {dough}
      </mesh>
      <mesh geometry={G.limb} position={[0.042, -0.12, 0]} rotation={[0, 0, 0.25]}>
        {dough}
      </mesh>
      {[-0.025, 0.025].map((x) => (
        <mesh key={x} geometry={G.ball} position={[x, 0.11, 0.036]} scale={0.011}>
          <meshBasicMaterial color="#fffaf0" />
        </mesh>
      ))}
      {[0.02, -0.03].map((y) => (
        <mesh key={y} geometry={G.ball} position={[0, y, 0.04]} scale={0.015}>
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Bell({ color }) {
  return (
    <>
      <mesh geometry={G.bell}>
        <meshStandardMaterial color={color} metalness={0.85} roughness={0.25} envMapIntensity={4} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={G.ball} position={[0, -0.125, 0]} scale={0.032}>
        <meshPhongMaterial color={GOLD} shininess={60} />
      </mesh>
      <mesh geometry={G.ball} position={[0, 0.13, 0]} scale={0.028}>
        <meshPhongMaterial color={GOLD} shininess={60} />
      </mesh>
    </>
  );
}

function Bow({ color }) {
  const ribbon = <meshPhongMaterial color={color} shininess={40} />;
  return (
    <>
      <mesh geometry={G.ball} position={[-0.085, 0.01, 0]} rotation={[0, 0, 0.35]} scale={[0.095, 0.065, 0.04]}>
        {ribbon}
      </mesh>
      <mesh geometry={G.ball} position={[0.085, 0.01, 0]} rotation={[0, 0, -0.35]} scale={[0.095, 0.065, 0.04]}>
        {ribbon}
      </mesh>
      <mesh geometry={G.tail} position={[-0.04, -0.09, 0]} rotation={[0, 0, -0.35]}>
        {ribbon}
      </mesh>
      <mesh geometry={G.tail} position={[0.04, -0.09, 0]} rotation={[0, 0, 0.35]}>
        {ribbon}
      </mesh>
      <mesh geometry={G.ball} scale={0.042}>
        {ribbon}
      </mesh>
    </>
  );
}

function Star({ color }) {
  return (
    <mesh geometry={G.star}>
      <meshStandardMaterial color={color} metalness={0.7} roughness={0.25} envMapIntensity={4} />
    </mesh>
  );
}

const MODELS = {
  bauble: Bauble,
  cane: Cane,
  gingerbread: Gingerbread,
  bell: Bell,
  bow: Bow,
  star: Star,
};

export function OrnamentModel({ type, color }) {
  const Model = MODELS[type] ?? Bauble;
  return <Model color={color} />;
}

export const TOPPER_GEOMETRY = G.topper;
