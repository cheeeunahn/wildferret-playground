import * as THREE from 'three';

let dot = null;
let flake = null;
let snow = null;

// Snow has a small solid centre; glows keep using the much softer softDot.
export function snowDot() {
  if (flake) return flake;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.32, 'rgba(255,255,255,.95)');
  gradient.addColorStop(0.65, 'rgba(255,255,255,.25)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  flake = new THREE.CanvasTexture(canvas);
  flake.colorSpace = THREE.SRGBColorSpace;
  return flake;
}

export function snowSurface() {
  if (snow) return snow;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  const pixels = g.createImageData(128, 128);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = 140 + Math.floor(Math.random() * 100);
    pixels.data.set([value, value, value, 255], i);
  }
  g.putImageData(pixels, 0, 0);
  snow = new THREE.CanvasTexture(canvas);
  snow.wrapS = snow.wrapT = THREE.RepeatWrapping;
  snow.repeat.set(90, 90);
  return snow;
}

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
  canvas.width = 512;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  const gradient = g.createLinearGradient(0, 512, 0, 0);
  gradient.addColorStop(0, '#3c5861');
  gradient.addColorStop(0.2, '#304b56');
  gradient.addColorStop(0.42, '#193440');
  gradient.addColorStop(0.72, '#0c202e');
  gradient.addColorStop(1, '#081923');
  g.fillStyle = gradient;
  g.fillRect(0, 0, 512, 512);
  const glow = g.createRadialGradient(260, 330, 0, 260, 330, 230);
  glow.addColorStop(0, 'rgba(109,153,139,.2)');
  glow.addColorStop(0.5, 'rgba(88,129,127,.08)');
  glow.addColorStop(1, 'rgba(88,129,127,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 512, 512);
  sky = new THREE.CanvasTexture(canvas);
  sky.colorSpace = THREE.SRGBColorSpace;
  return sky;
}
