import * as THREE from 'three';

let dot = null;

// A soft round sprite shared by the snow, the stars, the glows and the sparks.
export function softDot() {
  if (dot) return dot;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(canvas);
  dot.colorSpace = THREE.SRGBColorSpace;
  return dot;
}

const canes = new Map();

// Candy-cane stripes in the chosen colour, wrapped along the cane's length.
export function caneTexture(hex) {
  if (canes.has(hex)) return canes.get(hex);
  const bands = 10;
  const canvas = document.createElement('canvas');
  canvas.width = bands * 8;
  canvas.height = 4;
  const g = canvas.getContext('2d');
  for (let i = 0; i < bands; i += 1) {
    g.fillStyle = i % 2 ? hex : '#fbf7ef';
    g.fillRect(i * 8, 0, 8, 4);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  canes.set(hex, texture);
  return texture;
}

let sky = null;

// Night sky, bottom to top: the horizon colour is also the fog colour, so the
// far snow fades into it.
export function skyTexture() {
  if (sky) return sky;
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const gradient = g.createLinearGradient(0, 256, 0, 0);
  gradient.addColorStop(0, '#1a2850');
  gradient.addColorStop(0.22, '#1a2850');
  gradient.addColorStop(0.4, '#0c1638');
  gradient.addColorStop(0.66, '#050a1e');
  gradient.addColorStop(1, '#050a1e');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 4, 256);
  sky = new THREE.CanvasTexture(canvas);
  sky.colorSpace = THREE.SRGBColorSpace;
  return sky;
}
