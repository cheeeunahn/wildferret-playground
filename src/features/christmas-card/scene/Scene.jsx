import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import styles from '../ChristmasCard.module.css';
import Hamster from './Hamster.jsx';
import { softDot } from './textures.js';
import Tree from './Tree.jsx';
import { Fireworks, Moon, Sky, Snow, Stars } from './Weather.jsx';

const FOV = 38;
const LOOK_AT = [0, 1.75, 0];
// The tree and the hamster's wheel together are about this wide.
const SCENE_WIDTH = 4.3;

// Pulls the camera back on narrow screens so the whole scene stays in view,
// and slides the picture up while the power panel is open, so the taller
// panel does not hide the hamster it is about.
function Rig({ lift }) {
  const { camera, size } = useThree();
  const shown = useRef(0);

  useEffect(() => {
    const aspect = size.width / size.height;
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distance = THREE.MathUtils.clamp(
      SCENE_WIDTH / (2 * half * aspect),
      10,
      15,
    );
    camera.position.set(0, 2.5, distance);
    camera.lookAt(...LOOK_AT);
    camera.updateProjectionMatrix();
  }, [camera, size]);

  useFrame(() => {
    if (Math.abs(lift - shown.current) < 0.0005) return;
    shown.current += (lift - shown.current) * 0.12;
    if (Math.abs(lift - shown.current) < 0.0005) shown.current = lift;
    const { width, height } = size;
    if (shown.current === 0) camera.clearViewOffset();
    else camera.setViewOffset(width, height, 0, shown.current * height, width, height);
  });

  return null;
}

// Reflections for the shiny things. A neutral studio room, generated in the
// browser, turned down low so the night stays a night.
function Reflections() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const texture = pmrem.fromScene(room, 0.04).texture;
    scene.environment = texture;
    scene.environmentIntensity = 0.16;
    return () => {
      scene.environment = null;
      texture.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

// Draws each frame through a bloom pass, so anything brighter than white
// (the bulbs, the star, the fireworks, the moon) spills light around itself.
function Effects({ renderNow }) {
  const { gl, scene, camera, size, viewport } = useThree();
  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const made = new EffectComposer(gl, target);
    made.addPass(new RenderPass(scene, camera));
    made.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.75, 1));
    made.addPass(new OutputPass());
    return made;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(viewport.dpr);
    composer.setSize(size.width, size.height);
  }, [composer, size, viewport.dpr]);

  useEffect(() => {
    renderNow.current = () => composer.render();
    return () => {
      renderNow.current = null;
      composer.dispose();
    };
  }, [composer, renderNow]);

  // A priority above zero tells the canvas this component does the drawing.
  useFrame(() => composer.render(), 1);
  return null;
}

// Moonlight, with shadows, and the warm light the bulbs seem to cast: the
// warm part follows the charge.
function Lights({ power, lit }) {
  const warm = useRef();
  const halo = useRef();
  useFrame(() => {
    const charge = lit ? 1 : power.current.charge;
    warm.current.intensity += (charge * 13 - warm.current.intensity) * 0.08;
    halo.current.material.opacity += (charge * 0.1 - halo.current.material.opacity) * 0.05;
  });
  return (
    <>
      <hemisphereLight args={['#9fb4f5', '#1c2440', 0.85]} />
      <directionalLight
        position={[-5, 9, 6]}
        intensity={1.9}
        color="#cfdcff"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      >
        <orthographicCamera attach="shadow-camera" args={[-5, 5, 6, -3, 0.5, 30]} />
      </directionalLight>
      <pointLight
        ref={warm}
        position={[0, 2.4, 3.2]}
        color="#ffc98a"
        intensity={0}
        distance={14}
        decay={2}
      />
      <sprite ref={halo} position={[0, 2.5, -1.6]} scale={[11, 11, 1]}>
        <spriteMaterial
          map={softDot()}
          color="#ffb866"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </sprite>
    </>
  );
}

// Snow that rolls into drifts away from the tree and lies flat under it.
function driftGeometry() {
  const geometry = new THREE.PlaneGeometry(130, 130, 110, 110);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const away = THREE.MathUtils.smoothstep(Math.hypot(x, z), 3.2, 11);
    const height =
      Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.17) * 0.55 +
      Math.sin(x * 0.53 + z * 0.31) * 0.22 +
      Math.sin(x * 1.3 - z * 0.9) * 0.05;
    position.setY(i, height * away);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const BACK_TREES = [
  [-4.6, -6.5, 1.5],
  [-2.9, -9.5, 1.1],
  [3.6, -7.5, 1.7],
  [5.8, -10.5, 1.3],
  [-7, -11.5, 1.9],
  [1.6, -13, 1.2],
  [8.5, -14, 2.1],
  [-10, -16, 2.3],
];

function Ground() {
  const drifts = useMemo(driftGeometry, []);
  return (
    <>
      <mesh geometry={drifts} receiveShadow>
        <meshStandardMaterial color="#b4c2de" roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.03, 0]} scale={[3.4, 0.17, 3.4]} receiveShadow>
        <sphereGeometry args={[1, 40, 16]} />
        <meshStandardMaterial color="#c3cfe8" roughness={0.9} />
      </mesh>
      {[
        [-12, -6.6, -19, 10],
        [11, -7.4, -23, 11],
        [0, -9.2, -29, 13],
      ].map(([x, y, z, r]) => (
        <mesh key={x} position={[x, y, z]}>
          <sphereGeometry args={[r, 40, 20]} />
          <meshStandardMaterial color="#9eb0d4" roughness={1} />
        </mesh>
      ))}
      {BACK_TREES.map(([x, z, s]) => (
        <group key={x} position={[x, 0, z]} scale={s}>
          {[
            [0.62, 0.9, 0.7],
            [0.48, 0.8, 1.15],
            [0.32, 0.7, 1.6],
          ].map(([r, h, y]) => (
            <group key={y} position={[0, y, 0]}>
              <mesh>
                <coneGeometry args={[r, h, 14]} />
                <meshStandardMaterial color="#173f31" roughness={1} />
              </mesh>
              <mesh position={[0, h * 0.2, 0]}>
                <coneGeometry args={[r * 0.62, h * 0.62, 14]} />
                <meshStandardMaterial color="#a9b9d8" roughness={1} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 0.4, 8]} />
            <meshStandardMaterial color="#3f2b1e" roughness={1} />
          </mesh>
        </group>
      ))}
    </>
  );
}

// What the page outside the canvas can ask of the scene: a still frame for
// the picture, and fireworks.
function Bridge({ apiRef, launch, renderNow }) {
  const { gl, camera } = useThree();
  useEffect(() => {
    const raycaster = new THREE.Raycaster();
    const backdrop = new THREE.Plane(new THREE.Vector3(0, 0, 1), 3);
    const hit = new THREE.Vector3();
    apiRef.current = {
      snapshot() {
        renderNow.current?.();
        return gl.domElement;
      },
      // Bursts go off on a plane a little behind the tree, where the tap was.
      fireworkAt(clientX, clientY) {
        const rect = gl.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          -((clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(ndc, camera);
        if (!raycaster.ray.intersectPlane(backdrop, hit)) return false;
        if (hit.y < 1.2) return false;
        launch.current?.(hit.x, hit.y, hit.z);
        return true;
      },
      firework(x, y) {
        launch.current?.(x, y, -3);
      },
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, camera, gl, launch, renderNow]);
  return null;
}

export default function Scene({
  stage,
  ornaments,
  topper,
  lit,
  power,
  canDecorate,
  lifted,
  reducedMotion,
  apiRef,
  onPlace,
  onRemove,
  onHamster,
  onSkyTap,
}) {
  const drag = useRef({ active: false, x: 0, vel: 0, rot: 0 });
  const launch = useRef(null);
  const renderNow = useRef(null);
  const showTree = stage === 'tree';

  const down = (event) => {
    if (!showTree) return;
    drag.current.active = true;
    drag.current.x = event.clientX;
    drag.current.vel = 0;
  };
  const move = (event) => {
    const d = drag.current;
    if (!d.active) return;
    const step = (event.clientX - d.x) * 0.008;
    d.x = event.clientX;
    d.rot += step;
    d.vel = step;
  };
  const up = () => {
    drag.current.active = false;
  };

  return (
    <div
      className={styles.canvas}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={up}
    >
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: FOV, near: 0.1, far: 140, position: [0, 2.5, 13] }}
        // Anti-aliasing happens in the effects' own render target instead.
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.05;
        }}
        onPointerMissed={(event) => {
          if (showTree && lit && apiRef.current?.fireworkAt(event.clientX, event.clientY)) {
            onSkyTap();
          }
        }}
      >
        <Rig lift={lifted ? 0.09 : 0} />
        <Reflections />
        <Effects renderNow={renderNow} />
        <Bridge apiRef={apiRef} launch={launch} renderNow={renderNow} />
        <fog attach="fog" args={['#1a2850', 20, 62]} />
        <Lights power={power} lit={lit} />
        <Sky />
        <Moon />
        <Stars />
        <Snow heavy={lit} calm={reducedMotion} />
        <Ground />
        <Tree
          shown={showTree}
          drag={drag}
          ornaments={ornaments}
          topper={topper}
          lit={lit}
          power={power}
          canDecorate={canDecorate}
          onPlace={onPlace}
          onRemove={onRemove}
        />
        <Hamster shown={showTree} power={power} onClick={onHamster} />
        <Fireworks apiRef={launch} />
      </Canvas>
    </div>
  );
}
