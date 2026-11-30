import {
  BufferAttribute,
  Color,
  SphereGeometry,
} from "three";

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (a: number, b: number, value: number) => {
  const t = clamp01((value - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, amount: number) =>
  a + (b - a) * amount;

function hash3(x: number, y: number, z: number, seed: number) {
  const value = Math.sin(
    x * 127.1 + y * 311.7 + z * 74.7 + seed * 0.013,
  ) * 43758.5453123;
  return (value - Math.floor(value)) * 2 - 1;
}

function valueNoise3(x: number, y: number, z: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const x00 = mix(hash3(ix, iy, iz, seed), hash3(ix + 1, iy, iz, seed), ux);
  const x10 = mix(hash3(ix, iy + 1, iz, seed), hash3(ix + 1, iy + 1, iz, seed), ux);
  const x01 = mix(hash3(ix, iy, iz + 1, seed), hash3(ix + 1, iy, iz + 1, seed), ux);
  const x11 = mix(hash3(ix, iy + 1, iz + 1, seed), hash3(ix + 1, iy + 1, iz + 1, seed), ux);
  return mix(mix(x00, x10, uy), mix(x01, x11, uy), uz);
}

function fbm(x: number, y: number, z: number, seed: number, octaves = 5) {
  let amplitude = 0.52;
  let frequency = 1;
  let total = 0;
  let weight = 0;

  for (let octave = 0; octave < octaves; octave += 1) {
    total += valueNoise3(
      x * frequency,
      y * frequency,
      z * frequency,
      seed + octave * 31,
    ) * amplitude;
    weight += amplitude;
    frequency *= 2.03;
    amplitude *= 0.5;
  }

  return total / weight;
}

function writeColor(target: Float32Array, index: number, color: Color) {
  target[index] = color.r;
  target[index + 1] = color.g;
  target[index + 2] = color.b;
}

/**
 * Builds a deterministic Earth-like sphere. The same seed produces the same
 * continents and elevation; it is intentionally a visual world prototype,
 * not a geospatially accurate Earth dataset.
 */
export function createTerrainGeometry(seed: number) {
  const geometry = new SphereGeometry(5, 256, 160);
  const position = geometry.getAttribute("position") as BufferAttribute;
  const colors = new Float32Array(position.count * 3);
  const color = new Color();

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index) / 5;
    const y = position.getY(index) / 5;
    const z = position.getZ(index) / 5;
    const length = Math.sqrt(x * x + y * y + z * z) || 1;
    const nx = x / length;
    const ny = y / length;
    const nz = z / length;

    const continental = fbm(nx * 2.35 + 7, ny * 2.35 - 3, nz * 2.35 + 11, seed, 5);
    const detail = fbm(nx * 9.5, ny * 9.5, nz * 9.5, seed + 101, 5);
    const fine = fbm(nx * 26, ny * 26, nz * 26, seed + 307, 3);
    const ridge = 1 - Math.abs(fbm(nx * 5.4, ny * 5.4, nz * 5.4, seed + 701, 4));
    const land = smooth(0.015, 0.16, continental);
    const mountain = smooth(0.42, 0.78, ridge + Math.max(0, detail) * 0.22);
    const elevation = land > 0.5
      ? 0.025 + land * (0.045 + Math.max(0, detail) * 0.12 + mountain * 0.075)
      : -0.035 - Math.abs(detail) * 0.035;

    position.setXYZ(
      index,
      nx * (5 + elevation),
      ny * (5 + elevation),
      nz * (5 + elevation),
    );

    if (land < 0.25) {
      const depth = clamp01((0.25 - land) * 2.5 + Math.max(0, -detail) * 0.12);
      color.setRGB(
        mix(0.035, 0.018, depth),
        mix(0.24, 0.085, depth),
        mix(0.34, 0.24, depth),
      );
    } else if (mountain > 0.72 || elevation > 0.19) {
      const snow = smooth(0.74, 0.94, mountain + Math.max(0, ny) * 0.09);
      color.setRGB(
        mix(0.36, 0.86, snow),
        mix(0.43, 0.9, snow),
        mix(0.31, 0.96, snow),
      );
    } else {
      const latitude = Math.abs(ny);
      const dryness = smooth(0.05, 0.38, detail + fine * 0.35);
      const cold = smooth(0.55, 0.93, latitude);
      const tropical = 1 - smooth(0.32, 0.62, latitude);
      color.setRGB(
        mix(mix(0.12, 0.42, dryness), 0.46, cold * 0.55),
        mix(mix(0.35, 0.29, dryness), 0.48, cold * 0.5),
        mix(mix(0.22, 0.15, dryness), 0.38, cold * 0.55),
      );
      color.r += tropical * 0.025;
      color.g += tropical * 0.055;
    }

    writeColor(colors, index * 3, color);
  }

  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
