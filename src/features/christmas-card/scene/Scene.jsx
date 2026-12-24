import { forestGeometry, snowHeight } from './winterLandscape.js';
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import styles from '../ChristmasCard.module.css';
import PassingReindeer from './PassingReindeer.jsx';
import SantaFlight from './SantaFlight.jsx';
import Hamster from './Hamster.jsx';
import Postbox from './Postbox.jsx';
import { snowSurface, softDot } from './textures.js';
import Tree from './Tree.jsx';
import { Fireworks, Moon, Sky, Snow, Stars } from './Weather.jsx';

const FOV = 38;

// A phone has a small, dense screen and a weaker graphics chip: it starts at
// a lower resolution and with lighter anti-aliasing than a laptop.
const TOUCH = window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;
const START_DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, TOUCH ? 1.5 : 1.75));
const MIN_DPR = 0.85;
const SAMPLES = TOUCH ? 2 : 4;
const SLOW_FRAME = 1 / 42; // seconds; slower than this on average is felt
const WINDOW = 45; // frames averaged before judging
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

// Drops the drawing resolution a step at a time while the device cannot keep
// up. The scene is nearly all pixel work (bloom, soft shadows), so fewer
// pixels is what buys frames. It never climbs back, so it cannot flicker.
function AdaptiveResolution() {
  const setDpr = useThree((state) => state.setDpr);
  const q = useRef({ dpr: START_DPR, frames: 0, time: 0, skip: 2, before: 0, done: false });

  useFrame((_, delta) => {
    const s = q.current;
    // A long gap is a hidden tab or a stall, not a slow device.
    if (s.done || delta > 0.25) return;
    s.frames += 1;
    s.time += delta;
    if (s.frames < WINDOW) return;
    const average = s.time / s.frames;
    s.frames = 0;
    s.time = 0;
    // The window after loading, or after a change, is not representative.
    if (s.skip > 0) {
      s.skip -= 1;
      return;
    }
    if (s.before) {
      // Fewer pixels did not help: the frame rate is capped by something
      // else (a power-saving mode, say), so give the sharpness back.
      if (average > s.before * 0.9) {
        s.dpr = s.previous;
        setDpr(s.dpr);
        s.done = true;
        return;
      }
      s.before = 0;
    }
    if (average < SLOW_FRAME) return;
    if (s.dpr <= MIN_DPR) {
      s.done = true;
      return;
    }
    s.previous = s.dpr;
    s.before = average;
    s.dpr = Math.max(MIN_DPR, s.dpr * 0.8);
    s.skip = 1;
    setDpr(s.dpr);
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
    scene.environmentIntensity = 0.13;
    return () => {
      scene.environment = null;
      texture.dispose();
      room.dispose();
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
      samples: SAMPLES,
    });
    const made = new EffectComposer(gl, target);
    made.addPass(new RenderPass(scene, camera));
    made.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 1.1));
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
  const ambient = useRef();
  const moonlight = useRef();
  const warm = useRef();
  const halo = useRef();
  useFrame(() => {
    const charge = lit ? 1 : power.current.charge;
    ambient.current.intensity = 0.22 + charge * 0.32;
    moonlight.current.intensity = 0.48 + charge * 0.62;
    warm.current.intensity += (charge * 13 - warm.current.intensity) * 0.08;
    halo.current.material.opacity += (charge * 0.1 - halo.current.material.opacity) * 0.05;
  });
  return (
    <>
      <hemisphereLight ref={ambient} args={['#a8c5d7', '#38474a', 0.22]} />
      <directionalLight
        position={[-5, 9, 6]}
        ref={moonlight}
        intensity={0.48}
        color="#c5d4e5"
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
    position.setY(i, snowHeight(x, z));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function Ground() {
  const drifts = useMemo(driftGeometry, []);
  const forest = useMemo(forestGeometry, []);
  return (
    <>
      <mesh geometry={drifts} receiveShadow>
        <meshStandardMaterial
          color="#d1dfdb"
          roughness={0.98}
          bumpMap={snowSurface()}
          bumpScale={0.018}
        />
      </mesh>
      <mesh position={[0, -0.03, 0]} scale={[3.4, 0.17, 3.4]} receiveShadow>
        <sphereGeometry args={[1, 40, 16]} />
        <meshStandardMaterial color="#e1e8dd" roughness={0.96} />
      </mesh>
      <mesh geometry={forest}>
        <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

// What the page outside the canvas can ask of the scene: a still frame for
// the picture, fireworks, and where on the tree a point of the screen lands.
function Bridge({ apiRef, launch, renderNow, treeDrop }) {
  const { gl, camera } = useThree();
  useEffect(() => {
    const raycaster = new THREE.Raycaster();
    const backdrop = new THREE.Plane(new THREE.Vector3(0, 0, 1), 3);
    const hit = new THREE.Vector3();
    const toNdc = (clientX, clientY) => {
      const rect = gl.domElement.getBoundingClientRect();
      return new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
    };
    apiRef.current = {
      // The spot on the branches under a point of the screen, in the tree's
      // own coordinates, or null when the point is off the tree.
      dropAt(clientX, clientY) {
        raycaster.setFromCamera(toNdc(clientX, clientY), camera);
        return treeDrop.current?.(raycaster) ?? null;
      },
      snapshot() {
        renderNow.current?.();
        return gl.domElement;
      },
      // Bursts go off on a plane a little behind the tree, where the tap was.
      fireworkAt(clientX, clientY) {
        raycaster.setFromCamera(toNdc(clientX, clientY), camera);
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
  }, [apiRef, camera, gl, launch, renderNow, treeDrop]);
  return null;
}

export default function Scene({
  stage,
  ornaments,
  lit,
  power,
  canDecorate,
  lifted,
  reducedMotion,
  apiRef,
  onRemove,
  onHamster,
  onPostbox,
  onSkyTap,
}) {
  const drag = useRef({ active: false, x: 0, vel: 0, rot: 0 });
  const launch = useRef(null);
  const treeDrop = useRef(null);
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
        dpr={START_DPR}
        camera={{ fov: FOV, near: 0.1, far: 140, position: [0, 2.5, 13] }}
        // Anti-aliasing happens in the effects' own render target instead.
        gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1;
        }}
        onPointerMissed={(event) => {
          if (showTree && lit && apiRef.current?.fireworkAt(event.clientX, event.clientY)) {
            onSkyTap();
          }
        }}
      >
        <Rig lift={lifted ? 0.09 : 0} />
        <AdaptiveResolution />
        <Reflections />
        <Effects renderNow={renderNow} />
        <Bridge apiRef={apiRef} launch={launch} renderNow={renderNow} treeDrop={treeDrop} />
        <fog attach="fog" args={['#3c5861', 17, 58]} />
        <Lights power={power} lit={lit} />
        <Sky />
        <Moon />
        <Stars />
        {showTree && !reducedMotion && <SantaFlight />}
        <Snow heavy={lit} calm={reducedMotion} />
        <Ground />
        {showTree && !reducedMotion && <PassingReindeer />}
        <Tree
          shown={showTree}
          drag={drag}
          ornaments={ornaments}
          lit={lit}
          power={power}
          canDecorate={canDecorate}
          dropRef={treeDrop}
          onRemove={onRemove}
        />
        <Hamster shown={showTree} power={power} lit={lit} onClick={onHamster} />
        <Postbox shown={showTree} onClick={onPostbox} />
        <Fireworks apiRef={launch} />
      </Canvas>
    </div>
  );
}
