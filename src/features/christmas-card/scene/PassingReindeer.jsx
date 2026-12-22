import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { snowHeight } from './winterLandscape.js';

const COAT = '#9e6747';
const TRACK_Z = -4.8;

function Oval({ position, scale, color, tilt = 0 }) {
  return (
    <mesh position={position} scale={scale} rotation-z={tilt}>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial color={color} roughness={0.96} />
    </mesh>
  );
}

// Cross sections from rump to muzzle, with a fuller shoulder and pale winter ruff.
const PROFILE = [
  [-0.45, 0.65, 0.015, 0.018], [-0.39, 0.64, 0.135, 0.14],
  [-0.27, 0.63, 0.205, 0.17], [-0.08, 0.64, 0.19, 0.15],
  [0.12, 0.65, 0.22, 0.17], [0.23, 0.69, 0.235, 0.16],
  [0.30, 0.78, 0.235, 0.135], [0.35, 0.88, 0.215, 0.115],
  [0.40, 0.97, 0.165, 0.105], [0.46, 1.025, 0.112, 0.098],
  [0.53, 1.015, 0.09, 0.078], [0.61, 0.99, 0.057, 0.065],
  [0.64, 0.995, 0.035, 0.045],
];

function WinterCoat() {
  const geometry = useMemo(() => {
    const positions = [], colors = [], indices = [];
    const back = new THREE.Color('#83563e');
    const flank = new THREE.Color('#ad805b');
    const cream = new THREE.Color('#eee0c5');
    const color = new THREE.Color();
    const sides = 24;
    PROFILE.forEach(([x, y, height, width], row) => {
      for (let j = 0; j < sides; j++) {
        const angle = j * Math.PI * 2 / sides;
        const up = Math.cos(angle);
        positions.push(x, y + height * up, width * Math.sin(angle));
        const bib = Math.exp(-Math.pow((x - 0.32) / 0.16, 2));
        color.copy(flank).lerp(back, Math.max(up, 0))
          .lerp(cream, Math.min(1, (1 - up) * (0.22 + 0.58 * bib)));
        colors.push(color.r, color.g, color.b);
        if (row === 0) continue;
        const a = (row - 1) * sides + j;
        const b = (row - 1) * sides + (j + 1) % sides;
        indices.push(a, b, a + sides, b, b + sides, a + sides);
      }
    });
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    mesh.setIndex(indices);
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  return <mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={0.94} /></mesh>;
}

const RACK = [
  [[-0.03, 0.08, 0.047], [-0.12, 0.22, 0.115], [-0.28, 0.32, 0.18], [-0.35, 0.45, 0.205], [-0.30, 0.52, 0.21]],
  [[-0.12, 0.22, 0.115], [-0.055, 0.29, 0.14], [0.015, 0.32, 0.15]],
  [[-0.28, 0.32, 0.18], [-0.23, 0.40, 0.19], [-0.21, 0.47, 0.18]],
  [[-0.34, 0.44, 0.20], [-0.39, 0.48, 0.21], [-0.40, 0.51, 0.21]],
];

function Antler({ points, radius }) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const segments = 16, sides = 8;
    const tube = new THREE.TubeGeometry(curve, segments, radius, sides);
    const pos = tube.attributes.position;
    const vertex = new THREE.Vector3();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const center = curve.getPointAt(t);
      for (let j = 0; j <= sides; j++) {
        const index = i * (sides + 1) + j;
        vertex.fromBufferAttribute(pos, index).lerp(center, t * 0.92);
        pos.setXYZ(index, vertex.x, vertex.y, vertex.z);
      }
    }
    tube.computeVertexNormals();
    return tube;
  }, [points, radius]);
  return <mesh geometry={geometry}><meshStandardMaterial color="#d6bd95" roughness={0.85} /></mesh>;
}

export default function PassingReindeer() {
  const root = useRef();
  const body = useRef();
  const legs = useRef([]);
  const knees = useRef([]);
  const time = useRef(-5);
  const direction = useRef(1);
  useFrame(({ camera }, delta) => {
    time.current += Math.min(delta, 0.1);
    if (time.current < 0) return;
    const edge = (camera.position.z - TRACK_Z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect + 1;
    const speed = Math.max(1.15, edge / 6);
    const progress = time.current * speed;
    if (progress >= edge * 2) {
      root.current.visible = false;
      time.current = -(12 + Math.random() * 8);
      direction.current *= -1;
      return;
    }
    const x = direction.current * (progress - edge);
    const z = TRACK_Z + 0.35 * Math.sin(x * 0.45);
    const stride = time.current * 6;
    root.current.visible = true;
    root.current.position.set(x, snowHeight(x, z), z);
    root.current.rotation.y = direction.current === 1 ? 0 : Math.PI;
    body.current.position.y = 0.02 * Math.abs(Math.sin(stride));
    legs.current.forEach((leg, i) => {
      const phase = stride + [0, 2.9, 3.7, 0.8][i];
      leg.rotation.z = 0.37 * Math.sin(phase);
      knees.current[i].rotation.z = -0.48 * Math.max(0, Math.cos(phase));
    });
  });
  return (
    <group ref={root} visible={false} scale={1.22}>
      <group ref={body}>
        <WinterCoat />
        <Oval position={[-0.42, 0.68, 0]} scale={[0.1, 0.055, 0.055]} color="#e0c8aa" tilt={-0.5} />
        <group position={[0.41, 1.02, 0]}>
          <Oval position={[0.23, -0.025, 0]} scale={[0.036, 0.04, 0.058]} color="#42352f" />
          {[-1, 1].map(side => (
            <group key={side} scale={[1, 1, side]}>
              <Oval position={[-0.12, 0.07, 0.065]} scale={[0.1, 0.04, 0.042]} color={COAT} tilt={-0.4} />
              <Oval position={[0.065, 0.028, 0.089]} scale={[0.019, 0.019, 0.013]} color="#302b26" />
              {RACK.map((points, index) => (
                <Antler key={index} points={points} radius={index === 0 ? 0.025 : 0.016} />
              ))}
            </group>
          ))}
        </group>
        {[[0.25, 0.09], [0.25, -0.09], [-0.27, 0.09], [-0.27, -0.09]].map(([x, z], i) => (
          <group key={i} ref={node => { legs.current[i] = node; }} position={[x, 0.51, z]}>
            <Oval position={[0, -0.085, 0]} scale={[0.067, 0.17, 0.054]} color={COAT} />
            <group position={[0, -0.23, 0]} ref={node => { knees.current[i] = node; }}>
              <Oval position={[0, -0.115, 0]} scale={[0.031, 0.145, 0.029]} color="#79543f" />
              <Oval position={[0.018, -0.25, 0]} scale={[0.051, 0.034, 0.037]} color="#49382d" />
            </group>
          </group>
        ))}
      </group>
    </group>
  );
}
