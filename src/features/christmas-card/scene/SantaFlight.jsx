import { useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import sleighUrl from './sleigh.svg';

export default function SantaFlight() {
  const sprite = useRef();
  const map = useLoader(THREE.TextureLoader, sleighUrl);
  // Negative while waiting: the first pass comes a few seconds in.
  const elapsed = useRef(-6);

  useFrame(({ camera, size }, delta) => {
    elapsed.current += Math.min(delta, 0.1);
    // An unhurried crossing, then a short wait before the next one.
    const duration = 9;
    if (elapsed.current >= duration) elapsed.current = -(18 + Math.random() * 12);
    const sleigh = sprite.current;
    sleigh.visible = elapsed.current >= 0;
    if (!sleigh.visible) return;

    const t = elapsed.current / duration;
    // Follow the upper sky at a fixed depth, even on narrow phone screens.
    const ndcX = THREE.MathUtils.lerp(-1.25, 1.25, t);
    const ndcY = 0.51 + 0.13 * t + 0.034 * Math.sin(Math.PI * 2 * t);
    const ray = sleigh.position.set(ndcX, ndcY, 0.5).unproject(camera).sub(camera.position);
    ray.multiplyScalar((-38 - camera.position.z) / ray.z).add(camera.position);
    const heightAtDepth = 2 * camera.position.distanceTo(sleigh.position)
      * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const width = THREE.MathUtils.clamp(size.width * 0.11, 40, 68) * heightAtDepth / size.height;
    sleigh.scale.set(width, width * 58 / 160, 1);
  });

  return (
    <sprite ref={sprite} visible={false}>
      <spriteMaterial map={map} transparent opacity={0.85} fog={false} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
