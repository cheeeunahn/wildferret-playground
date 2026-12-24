import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

const RED = '#c9302c';
const DEEP_RED = '#8f1f22';
const PAPER = '#fff6e5';
const FEATHER = '#8a6a4f';
const WING = '#6c513b';
const BREAST = '#e2633c';
const TOP = 0.965; // where the bird stands, on the snow that caps the box

function Ball({ p, s, color, roughness = 0.9 }) {
  return (
    <mesh position={p} scale={s} castShadow>
      <sphereGeometry args={[1, 20, 14]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

// A round red pillar box with a cap of snow.
function Pillar() {
  const paint = <meshStandardMaterial color={RED} roughness={0.42} metalness={0.15} />;
  const trim = <meshStandardMaterial color={DEEP_RED} roughness={0.5} metalness={0.15} />;
  return (
    <>
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.21, 0.08, 28]} />
        {trim}
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.17, 0.72, 28]} />
        {paint}
      </mesh>
      <mesh position={[0, 0.815, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.05, 28]} />
        {trim}
      </mesh>
      <mesh position={[0, 0.84, 0]} scale={[0.19, 0.085, 0.19]} castShadow>
        <sphereGeometry args={[1, 28, 14]} />
        {paint}
      </mesh>
      {/* The slot, on a cream plate, and the collection notice under it. */}
      <mesh position={[0, 0.63, 0.158]}>
        <boxGeometry args={[0.2, 0.085, 0.02]} />
        <meshStandardMaterial color={PAPER} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.63, 0.165]}>
        <boxGeometry args={[0.15, 0.036, 0.012]} />
        <meshStandardMaterial color="#1b1210" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.44, 0.166]}>
        <boxGeometry args={[0.11, 0.13, 0.012]} />
        <meshStandardMaterial color={PAPER} roughness={0.7} />
      </mesh>
      <Ball p={[0, 0.905, 0]} s={[0.172, 0.062, 0.172]} color="#f4f7f3" roughness={0.96} />
    </>
  );
}

// A robin in profile, facing +x, with a letter in its beak.
function Bird({ birdRef, headRef }) {
  return (
    <group ref={birdRef} position={[0, TOP, 0]} scale={1.5}>
      {[-0.022, 0.022].map((z) => (
        <mesh key={z} position={[0.005, 0.014, z]}>
          <cylinderGeometry args={[0.005, 0.005, 0.03, 6]} />
          <meshStandardMaterial color="#d9963a" roughness={0.6} />
        </mesh>
      ))}
      <Ball p={[0, 0.085, 0]} s={[0.085, 0.07, 0.068]} color={FEATHER} />
      <Ball p={[0.03, 0.072, 0]} s={[0.064, 0.058, 0.06]} color={BREAST} />
      <Ball p={[-0.012, 0.094, 0.06]} s={[0.055, 0.038, 0.016]} color={WING} />
      <Ball p={[-0.012, 0.094, -0.06]} s={[0.055, 0.038, 0.016]} color={WING} />
      <mesh position={[-0.105, 0.108, 0]} rotation={[0, 0, -0.45]} scale={[0.06, 0.013, 0.03]} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={WING} roughness={0.9} />
      </mesh>
      {/* The head turns by itself, and the letter goes with it. */}
      <group ref={headRef} position={[0.062, 0.158, 0]}>
        <Ball p={[0, 0, 0]} s={0.054} color={FEATHER} />
        <Ball p={[0.022, -0.016, 0]} s={[0.038, 0.036, 0.044]} color={BREAST} />
        {[-1, 1].map((side) => (
          <mesh key={side} position={[0.034, 0.014, side * 0.04]} scale={0.0085}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshPhysicalMaterial color="#1b120d" roughness={0.05} clearcoat={1} />
          </mesh>
        ))}
        <mesh position={[0.066, -0.004, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.013, 0.036, 10]} />
          <meshStandardMaterial color="#f0b040" roughness={0.5} />
        </mesh>
        <group position={[0.098, -0.03, 0]} rotation={[0, 0, -0.14]}>
          <mesh castShadow>
            <boxGeometry args={[0.13, 0.085, 0.008]} />
            <meshStandardMaterial color={PAPER} roughness={0.75} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[0, 0, side * 0.005]} scale={[0.014, 0.014, 0.004]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color={RED} roughness={0.4} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

// The way back to the letter: a postbox beside the tree, and on it a bird
// that has the letter in its beak.
export default function Postbox({ shown, onClick }) {
  const root = useRef();
  const bird = useRef();
  const head = useRef();
  const scale = useRef(0);

  useFrame((frame, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = frame.clock.elapsedTime;
    scale.current += ((shown ? 1 : 0) - scale.current) * Math.min(1, dt * 6);
    root.current.scale.setScalar(Math.max(scale.current, 0.0001));
    root.current.visible = scale.current > 0.01;

    // Two quick hops every few seconds, and a head that tilts now and then.
    const beat = t % 4.2;
    const hop = beat < 0.5 ? Math.abs(Math.sin(beat * Math.PI * 4)) * 0.022 : 0;
    bird.current.position.y = TOP + hop;
    head.current.rotation.x = Math.sin(t * 0.9) * 0.16;
    head.current.rotation.z = Math.sin(t * 0.6 + 1) * 0.07;
  });

  const click = (event) => {
    event.stopPropagation();
    if (event.delta > 6) return;
    onClick();
  };

  return (
    <group ref={root} position={[-1.55, 0, 1.35]} rotation={[0, 0.32, 0]} scale={0.0001}>
      <group onClick={click}>
        <Pillar />
        <Bird birdRef={bird} headRef={head} />
        {/* An unseen box so a thumb does not have to find the bird. */}
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[0.52, 1.3, 0.48]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
