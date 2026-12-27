import * as THREE from 'three';

export type FlowerName = 'Tulip' | 'Rose' | 'Peony' | 'Lily' | 'Hydrangea' | 'Cosmos' | 'Daisy' | 'Orchid';
export type GeometryPoint = { position: THREE.Vector3; normal: THREE.Vector3; component: 'petal' | 'centre' | 'stem' | 'leaf'; shade: number };
export type FlowerGeometry = { points: GeometryPoint[]; density: number };

export const FLOWERS: FlowerName[] = ['Tulip', 'Rose', 'Peony', 'Lily', 'Hydrangea', 'Cosmos', 'Daisy', 'Orchid'];

type V = THREE.Vector3;
type Sample = { p: V; shade: number };
type Part = { weight: number; component: GeometryPoint['component']; at: (i: number, n: number) => Sample };

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const X = v(1, 0, 0);
const TAU = Math.PI * 2;
const fract = (n: number) => n - Math.floor(n);

type Petal = {
  a: number;            // direction around the flower axis
  len: number; wid: number;
  from: number; to: number; // elevation at base and tip (0 = flat, PI/2 = upright)
  r0?: number; y0?: number; cup?: number; ruffle?: number; pointed?: boolean;
};

// A filled, curved petal. 40% of the words trace the edge so the outline stays crisp.
function petal(o: Petal, component: GeometryPoint['component'] = 'petal'): Part {
  const { a, len, wid, from, to, r0 = 0.15, y0 = 0, cup = 0.35, ruffle = 0, pointed = false } = o;
  return {
    weight: len * wid,
    component,
    at: i => {
      const edge = i % 5 < 2;
      const u = fract((i + 0.5) * 0.618034);
      const s = edge ? (i % 2 ? 1 : -1) : fract((i + 0.5) * 0.754877) * 2 - 1;
      let r = r0, y = y0;
      for (let k = 0; k < 8; k++) {
        const el = from + (to - from) * u * (k + 0.5) / 8;
        r += Math.cos(el) * len * u / 8;
        y += Math.sin(el) * len * u / 8;
      }
      const w = wid * (pointed ? Math.sin(Math.PI * u ** 0.8) : Math.sqrt(Math.max(0, Math.sin(Math.PI * u ** 1.6))));
      const lift = cup * s * s * w;
      r -= lift * 0.3;
      y += lift + ruffle * Math.sin(s * 9 + u * 7) * u * u;
      const t = s * w;
      return {
        p: v(Math.cos(a) * r - Math.sin(a) * t, y, Math.sin(a) * r + Math.cos(a) * t),
        shade: edge ? 1 : 0.3 + 0.4 * u,
      };
    },
  };
}

const whorl = (n: number, offset: number, o: Omit<Petal, 'a'>) =>
  Array.from({ length: n }, (_, i) => petal({ ...o, a: offset + i * TAU / n }));

// Domed seed head, spaced like a sunflower's.
const disc = (radius: number, height: number, weight: number, y = 0): Part => ({
  weight, component: 'centre',
  at: (i, n) => {
    const r = radius * Math.sqrt((i + 0.5) / n), a = i * 2.39996;
    return { p: v(Math.cos(a) * r, y + height * (1 - (r / radius) ** 2), Math.sin(a) * r), shade: 0.7 + 0.3 * (r / radius) };
  },
});

const line = (curve: THREE.Curve<V>, weight: number, component: GeometryPoint['component'], shade = 0.6): Part => ({
  weight, component,
  at: (i, n) => ({ p: curve.getPoint((i + 0.5) / n), shade }),
});

function headParts(name: FlowerName): { parts: Part[]; tilt: number; height: number } {
  switch (name) {
    case 'Tulip': return { tilt: 0.15, height: -0.6, parts: [
      ...whorl(3, Math.PI / 2, { len: 4.6, wid: 1.7, from: 0.45, to: 1.9, cup: 0.55, pointed: true }),
      ...whorl(3, -Math.PI / 2, { len: 4.3, wid: 1.45, from: 0.7, to: 1.8, cup: 0.45, pointed: true }),
    ] };
    case 'Rose': return { tilt: 0.85, height: 1.4, parts: [
      ...whorl(5, 0, { len: 4.1, wid: 2.0, from: 0.05, to: 0.7, cup: 0.3 }),
      ...whorl(5, 0.63, { len: 3.2, wid: 1.6, from: 0.4, to: 1.2, cup: 0.35 }),
      ...whorl(4, 0.3, { len: 2.5, wid: 1.25, from: 0.8, to: 1.7, cup: 0.45 }),
      ...whorl(3, 1.1, { len: 1.9, wid: 0.9, from: 1.1, to: 2.1, cup: 0.5 }),
      line(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) =>
        v(Math.cos(i * 0.7) * (0.1 + i * 0.022), 1.7 - i * 0.015, Math.sin(i * 0.7) * (0.1 + i * 0.022)))), 3, 'petal', 1),
    ] };
    case 'Peony': return { tilt: 0.85, height: 1.4, parts: [
      ...whorl(7, 0, { len: 4.2, wid: 1.6, from: 0, to: 0.5, ruffle: 0.25 }),
      ...whorl(8, 0.4, { len: 3.2, wid: 1.15, from: 0.45, to: 1.0, ruffle: 0.3 }),
      ...whorl(9, 0.2, { len: 2.4, wid: 0.8, from: 0.9, to: 1.6, ruffle: 0.3 }),
      ...whorl(7, 0.7, { len: 1.6, wid: 0.55, from: 1.2, to: 2.0, ruffle: 0.2 }),
    ] };
    case 'Lily': {
      const stamens = Array.from({ length: 6 }, (_, i) => {
        const a = i * TAU / 6 + 0.5;
        const tip = v(Math.cos(a) * 1.3, 3, Math.sin(a) * 1.3);
        return [
          line(new THREE.QuadraticBezierCurve3(v(0, 0, 0), v(tip.x * 0.2, 2, tip.z * 0.2), tip), 0.7, 'stem'),
          line(new THREE.LineCurve3(tip, tip.clone().add(v(0.35, 0.05, 0))), 0.5, 'centre', 1),
        ];
      }).flat();
      return { tilt: 0.85, height: 1.2, parts: [
        ...whorl(3, Math.PI / 2, { len: 5, wid: 1.25, from: 1.25, to: -0.45, pointed: true }),
        ...whorl(3, -Math.PI / 2, { len: 4.7, wid: 0.9, from: 1.2, to: -0.35, pointed: true }),
        ...stamens,
      ] };
    }
    case 'Hydrangea': {
      const florets = Array.from({ length: 34 }, (_, i) => {
        const y = 1 - (i + 0.5) / 34 * 1.35;
        const r = Math.sqrt(1 - y * y), a = i * 2.39996;
        const n = v(Math.cos(a) * r, y, Math.sin(a) * r);
        const turn = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), n);
        return whorl(4, i, { len: 0.95, wid: 0.46, from: 0.15, to: 0.3, r0: 0.05, cup: 0.2 }).map(part => ({
          ...part,
          at: (j: number, m: number) => {
            const s = part.at(j, m);
            return { p: s.p.applyQuaternion(turn).addScaledVector(n, 3.5), shade: s.shade * (0.65 + 0.35 * Math.max(0, n.z)) };
          },
        }));
      }).flat();
      return { tilt: 0.3, height: 1.4, parts: florets };
    }
    case 'Cosmos': return { tilt: 1.15, height: 1.6, parts: [
      ...whorl(8, 0.2, { len: 4.2, wid: 1.35, from: 0.3, to: 0.05, r0: 0.6, cup: 0.15, ruffle: 0.08 }),
      disc(0.75, 0.6, 5),
    ] };
    case 'Daisy': return { tilt: 1.1, height: 1.6, parts: [
      ...whorl(18, 0, { len: 3.5, wid: 0.45, from: 0.2, to: -0.1, r0: 1.1, cup: 0.15 }),
      disc(1.2, 0.7, 7),
    ] };
    case 'Orchid': {
      // Faces the viewer: a = -screen angle.
      const at = (degrees: number) => -degrees * Math.PI / 180;
      const flat = { from: 0.05, to: 0.25, cup: 0.15 };
      return { tilt: Math.PI / 2, height: 1.4, parts: [
        ...[90, 215, 325].map(d => petal({ ...flat, a: at(d), len: 4.1, wid: 1.05, pointed: true })),
        ...[12, 168].map(d => petal({ ...flat, a: at(d), len: 4.2, wid: 2.1, y0: 0.2 })),
        petal({ a: at(270), len: 2.5, wid: 1.3, from: 0.9, to: -0.2, y0: 0.4, cup: 0.6, ruffle: 0.25 }, 'centre'),
        disc(0.5, 0.8, 1.5, 0.5),
      ] };
    }
  }
}

export function generateFlower(name: FlowerName, count: number, origin = new THREE.Vector3(), scale = 1, root = v(0, -7.5, 0)): FlowerGeometry {
  const head = headParts(name);
  const centre = v(0, head.height, 0);
  const tilted: Part[] = head.parts.map(part => ({
    ...part,
    at: (i, n) => {
      const s = part.at(i, n);
      return { p: s.p.applyAxisAngle(X, head.tilt).add(centre), shade: s.shade };
    },
  }));

  const stemCurve = new THREE.QuadraticBezierCurve3(root, v(root.x * 0.3 + 0.9, -3, -0.8), centre.clone().add(v(0, -0.2, -0.4)));
  const total = tilted.reduce((sum, p) => sum + p.weight, 0);
  const leaf = (t: number, a: number): Part => {
    const base = stemCurve.getPoint(t);
    const part = petal({ a, len: 2.8, wid: 0.8, from: 0.8, to: 0, cup: 0.3, pointed: true }, 'leaf');
    return { ...part, weight: total * 0.06, at: (i, n) => { const s = part.at(i, n); return { p: s.p.add(base), shade: s.shade * 0.8 }; } };
  };
  const parts = [...tilted, line(stemCurve, total * 0.08, 'stem'), leaf(0.3, 0.3), leaf(0.5, Math.PI - 0.3)];

  // Share the words between parts by area, using every one exactly once.
  const sum = parts.reduce((acc, p) => acc + p.weight, 0);
  const points: GeometryPoint[] = [];
  let running = 0;
  for (const part of parts) {
    const from = Math.round(running / sum * count);
    running += part.weight;
    const n = Math.round(running / sum * count) - from;
    for (let i = 0; i < n; i++) {
      const { p, shade } = part.at(i, n);
      const position = p.multiplyScalar(scale).add(origin);
      points.push({ position, normal: position.clone().normalize(), component: part.component, shade });
    }
  }
  return { points, density: count };
}

export function generateBouquet(names: FlowerName[], count: number): FlowerGeometry {
  if (names.length === 1) return generateFlower(names[0], count);
  const n = names.length;
  const scale = Math.min(0.68, 1.25 / Math.sqrt(n));
  const tie = v(0, -7, 0);
  const points = names.flatMap((name, i) => {
    const r = Math.sqrt((i + 0.6) / n) * 6, a = i * 2.39996;
    const origin = n <= 3
      ? v((i - (n - 1) / 2) * 6, i % 2 ? 1.2 : 0, i * 0.2)
      : v(Math.cos(a) * r * 1.35, 0.8 + Math.sin(a) * r * 0.65, i * 0.2);
    const share = Math.floor(count * (i + 1) / n) - Math.floor(count * i / n);
    const root = tie.clone().sub(origin).divideScalar(scale);
    return generateFlower(name, share, origin, scale, root).points;
  });
  return { points, density: count };
}
