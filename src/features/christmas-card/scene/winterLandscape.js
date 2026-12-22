import * as THREE from 'three';

export function snowHeight(x, z) {
  const distance = THREE.MathUtils.smoothstep(Math.hypot(x, z), 2.3, 10);
  const wind = x * 0.32 + z * 0.18 + Math.sin(z * 0.25);
  const drifts = 0.46 * Math.sin(wind) + 0.14 * Math.cos(wind * 2.3);
  const ridge = (3.3 + 1.3 * Math.cos(x * 0.18) + 0.7 * Math.sin(x * 0.37))
    * Math.exp(-(((z + 24 + 2 * Math.sin(x * 0.21)) / 6) ** 2));
  return (drifts + ridge) * distance;
}

// Broad central boughs overlap slender side shoots. Each carries a smaller
// cushion of snow along its spine, leaving the green tips exposed.
export function forestGeometry() {
  const positions = [];
  const colors = [];
  const needles = new THREE.Color('#295647');
  const frost = new THREE.Color('#dae5df');
  const bark = new THREE.Color('#594b3e');
  let seed = 127;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  function triangle(a, b, c, color, light) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(color.r * light, color.g * light, color.b * light);
  }
  function fir(x, z, h) {
    const base = snowHeight(x, z) - 0.09;
    const girth = h * (0.21 + random() * 0.07);
    const tint = 0.72 + random() * 0.4;
    for (let i = 0; i < 6; i++) {
      const foot = (a) => [x + h * 0.029 * Math.cos(a), base - 0.12, z + h * 0.029 * Math.sin(a)];
      triangle(foot(i * Math.PI / 3), [x, base + h * 0.85, z], foot((i + 1) * Math.PI / 3), bark, 1);
    }
    for (let tier = 0; tier < 8; tier++) {
      const crown = tier / 8;
      const level = base + h * (0.23 + crown * 0.8);
      const count = 11 - Math.floor(tier / 2);
      const twist = random() * Math.PI;
      for (let branch = 0; branch < count; branch++) {
        const angle = twist + (branch + random() * 0.3) * Math.PI * 2 / count;
        const length = girth * (1 - crown) * (0.88 + random() * 0.25);
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const point = (along, across, up) => [
          x + length * (dx * along - dz * across), level + up * length,
          z + length * (dz * along + dx * across),
        ];
        const root = point(0, 0, 0.72);
        for (const side of [-1, 1]) {
          const rim = point(0.65, side * 0.36, -0.04);
          const tip = point(1, 0, -0.16);
          triangle(root, rim, tip, needles, tint);
          triangle(root, rim, point(0.84, side * 0.32, -0.19), needles, tint * 0.9);
          const crest = point(0.43, 0, 0.39);
          const edge = point(0.59, side * 0.26, 0.16);
          triangle(point(0, 0, 0.78), crest, edge, frost, 0.94);
          triangle(crest, edge, point(0.89, 0, -0.025), frost, 0.86);
        }
      }
    }
  }
  // The clearing opens towards the right. A tall fir and its young trees
  // mark the near bank, with a second, looser stand beyond the opening.
  const stands = [
    [[-3.5, -7.8, 3.1], [-2.55, -8.6, 1.35], [-4.7, -10.2, 2.4]],
    [[4.4, -12.6, 2.8], [5.7, -14.9, 3.5], [3.5, -14.1, 1.1], [6.45, -12.2, 1.45]],
    [[-9.7, -6.8, 3.6], [-10.8, -7.3, 1.65], [-8.1, -9.3, 2.45]],
    [[11.3, -8.4, 2.65], [12.6, -10.5, 3.5]],
    [[-7.6, -16.3, 3.1], [-6.4, -17.5, 1.65], [-9.1, -18.6, 3.55], [-10.5, -15.9, 2.1]],
    [[-1.8, -21.6, 1.95], [-3.2, -23.5, 2.85], [-0.85, -22.4, 1.1]],
    [[8.5, -21.4, 2.7], [7.25, -22.8, 1.55], [10.3, -24.9, 3.2]],
    [[-16.4, -14, 3.6], [-18.1, -16.4, 2.5], [-15.4, -15.1, 1.3]],
    [[17.2, -17.4, 3.4], [15.6, -19, 2.1], [18.4, -18.2, 1.5]],
    [[-22, -23.5, 2.7], [-23.5, -25, 3.6], [23, -24.8, 2.8]],
  ];
  for (const stand of stands) {
    for (const [x, z, height] of stand) fir(x, z, height);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
