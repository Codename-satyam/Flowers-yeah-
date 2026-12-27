import * as THREE from 'three';
import type { Language } from '../data/languages';
import type { GeometryPoint } from '../flowers/FlowerGenerators';

const ROW = 128, WIDTH = 1024;

const vertexShader = `
attribute vec3 start, target;
attribute float row, width, seed, shade, tint;
varying float vShade, vTint;
uniform float uTime, uProgress, uTextSize, uGlow, uRows;
varying vec2 vUv;
varying float vSeed;
void main() {
  float t = smoothstep(0.0, 1.0, clamp(uProgress * 1.4 - seed * 0.4, 0.0, 1.0));
  vec3 drift = vec3(sin(uTime * 0.2 + seed * 40.0), cos(uTime * 0.16 + seed * 70.0), 0.0);
  vec3 centre = mix(start, target, t) + drift * mix(0.6, 0.06, t);
  centre.xy += vec2(-centre.y, centre.x) * sin(t * 3.14159) * 0.25;
  vec4 mv = modelViewMatrix * vec4(centre, 1.0);
  float scale = length(modelMatrix[0].xyz) * (0.14 + seed * 0.08);
  mv.xy += position.xy * vec2(width * 8.0, 1.0) * scale * uTextSize;
  gl_Position = projectionMatrix * mv;
  vUv = vec2(uv.x * width, 1.0 - (row + 1.0 - uv.y) / uRows);
  vSeed = seed;
  // colour and depth only appear as the words arrive
  vShade = mix(1.0, shade, t);
  vTint = tint * step(0.5, t);
}`;

const fragmentShader = `
uniform sampler2D uAtlas;
uniform float uGlow;
uniform vec3 uPalette;
varying vec2 vUv;
varying float vSeed;
varying float vShade, vTint;
void main() {
  float alpha = texture2D(uAtlas, vUv).a * (0.65 + 0.35 * vSeed) * vShade;
  if (alpha < 0.02) discard;
  vec3 colour = mix(uPalette * 0.58, uPalette, vSeed);
  if (vTint > 1.5) colour = vec3(0.45, 0.66, 0.52);
  else if (vTint > 0.5) colour = vec3(1.0, 0.8, 0.48);
  gl_FragColor = vec4(colour * (1.0 + uGlow * 0.45), alpha);
}`;

export function createTextParticles(count: number, targets: GeometryPoint[], languages: Language[], palette = '#C7A6EB') {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = ROW * languages.length;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'middle';
  ctx.font = '76px "Noto Sans", "Nirmala UI", "Yu Gothic", "Malgun Gothic", "Noto Naskh Arabic", Georgia, serif';
  // Whole phrases are drawn so the browser shapes each script correctly.
  const widths = languages.map((language, i) => {
    const phrase = language.phrase;
    ctx.fillText(phrase, 4, i * ROW + ROW / 2, WIDTH - 8);
    return Math.min(ctx.measureText(phrase).width + 8, WIDTH) / WIDTH;
  });
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.anisotropy = 4;

  const plane = new THREE.PlaneGeometry(1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(plane.getIndex());
  geometry.setAttribute('position', plane.getAttribute('position'));
  geometry.setAttribute('uv', plane.getAttribute('uv'));

  const start = new Float32Array(count * 3), target = new Float32Array(count * 3);
  const row = new Float32Array(count), width = new Float32Array(count), seed = new Float32Array(count);
  const shade = new Float32Array(count), tint = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    start.set([(Math.random() - 0.5) * 32, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 8], i * 3);
    const point = targets[i % targets.length];
    target.set(point ? [point.position.x, point.position.y, point.position.z] : [0, 0, 0], i * 3);
    row[i] = i % languages.length;
    width[i] = widths[i % languages.length];
    seed[i] = Math.random();
    shade[i] = point?.shade ?? 1;
    tint[i] = !point || point.component === 'petal' ? 0 : point.component === 'centre' ? 1 : 2;
  }
  const add = (name: string, data: Float32Array, size: number) =>
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(data, size));
  add('start', start, 3); add('target', target, 3);
  add('row', row, 1); add('width', width, 1); add('seed', seed, 1);
  add('shade', shade, 1); add('tint', tint, 1);

  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false,
    uniforms: {
      uTime: { value: 0 }, uProgress: { value: 0 }, uAtlas: { value: atlas },
      uTextSize: { value: 1 }, uGlow: { value: 0.35 }, uRows: { value: languages.length }, uPalette: { value: new THREE.Color(palette) },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;

  return {
    mesh,
    uniforms: material.uniforms,
    dispose() { geometry.dispose(); plane.dispose(); material.dispose(); atlas.dispose(); },
  };
}
