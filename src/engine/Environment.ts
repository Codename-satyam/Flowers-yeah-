import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';
import { createTextParticles } from './TextParticles';
import { LANGUAGES, type Language } from '../data/languages';
import { generateBouquet, type FlowerName } from '../flowers/FlowerGenerators';

const vertexShader = `
attribute float seed;
uniform float uTime, uPixelRatio, uReveal;
uniform vec2 uPointer;
varying float vAlpha;
varying float vSeed;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.12 + seed * 40.0) * 0.6;
  p.y += cos(uTime * 0.09 + seed * 70.0) * 0.5;
  p.xy += uPointer * (p.z + 14.0) * 0.025;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.5 + seed * seed * 6.0) * uPixelRatio * (18.0 / -mv.z);
  vAlpha = smoothstep(seed * 0.7, seed * 0.7 + 0.3, uReveal) * (0.3 + 0.7 * abs(sin(uTime * 0.3 + seed * 90.0)));
  vSeed = seed;
}`;

const fragmentShader = `
varying float vAlpha;
varying float vSeed;
void main() {
  float d = length(gl_PointCoord - 0.5);
  vec3 colour = mix(vec3(0.305, 0.165, 0.485), vec3(0.78, 0.60, 0.83), vSeed);
  gl_FragColor = vec4(colour, smoothstep(0.5, 0.0, d) * vAlpha);
}`;

export class Environment {
  private renderer = new THREE.WebGLRenderer({ antialias: true });
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  private composer: EffectComposer;
  private bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.35, 0.6, 0.2);
  private output = new OutputPass();
  private geometry = new THREE.BufferGeometry();
  private material: THREE.ShaderMaterial;
  private reveal: gsap.core.Tween;
  private motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private clock = new THREE.Clock();
  private words: ReturnType<typeof createTextParticles>;
  private selections: FlowerName[] = ['Rose'];
  private languages: Language[] = LANGUAGES;
  private density = window.innerWidth < 700 ? 700 : 1800;
  private palette = '#C7A6EB';
  private textSize = 1;
  private glow = 0.35;
  private paused = false;
  private speed = 1;
  private time = 0;
  private gathered = false;

  constructor(private host: HTMLElement) {
    const geometryData = generateBouquet(this.selections, this.density);
    this.words = createTextParticles(this.density, geometryData.points, this.languages, this.palette);
    const small = window.innerWidth < 700;
    const count = small ? 700 : 1800;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions.set([(Math.random() - 0.5) * 36, (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 16], i * 3);
      seeds[i] = Math.random();
    }
    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
    this.material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 }, uPixelRatio: { value: 1 },
        uReveal: { value: 0 }, uPointer: { value: new THREE.Vector2() },
      },
    });
    this.scene.background = new THREE.Color(0x130d20);
    this.scene.add(new THREE.Points(this.geometry, this.material));
    this.scene.add(this.words.mesh);
    this.camera.position.z = 18;
    host.appendChild(this.renderer.domElement);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.output);

    this.reveal = gsap.to(this.material.uniforms.uReveal, { value: 1, duration: 5, ease: 'sine.inOut' });
    window.addEventListener('resize', this.resize);
    window.addEventListener('pointermove', this.point);
    this.motion.addEventListener('change', this.applyMotion);
    this.resize();
    this.applyMotion();
  }

  private resize = () => {
    const { clientWidth: w, clientHeight: h } = this.host;
    const ratio = Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    this.material.uniforms.uPixelRatio.value = ratio;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.words.mesh.scale.setScalar(Math.min(1, w / h / 1.3));
    this.composer.render();
  };

  private point = (e: PointerEvent) => {
    if (this.motion.matches) return;
    this.material.uniforms.uPointer.value.set(e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight);
  };

  private applyMotion = () => {
    if (this.motion.matches) {
      this.renderer.setAnimationLoop(null);
      this.reveal.progress(1);
      this.composer.render();
    } else {
      this.clock.getDelta();
      this.renderer.setAnimationLoop(this.frame);
    }
  };

  private frame = () => {
    this.time += Math.min(this.clock.getDelta(), 0.05);
    this.material.uniforms.uTime.value = this.time;
    this.words.uniforms.uTime.value = this.time;
    this.composer.render();
  };

  gather(on: boolean) {
    this.gathered = on;
    gsap.to(this.words.uniforms.uProgress, {
      value: on ? 1 : 0, duration: this.motion.matches ? 0 : 6 / this.speed, ease: 'sine.inOut', overwrite: true,
      onUpdate: () => { if (this.motion.matches) this.composer.render(); },
    });
  }

  setFlowers(flowers: FlowerName[]) {
    this.selections = flowers.length ? flowers : ['Rose'];
    this.rebuild();
  }

  setLanguages(languages: Language[]) {
    this.languages = languages.length ? languages : LANGUAGES;
    this.rebuild();
  }

  setDensity(density: number) {
    this.density = density;
    this.rebuild();
  }

  setTextSize(value: number) {
    this.textSize = value;
    this.words.uniforms.uTextSize.value = value;
  }

  setGlow(value: number) {
    this.glow = value;
    this.words.uniforms.uGlow.value = value;
    this.bloom.strength = value;
  }

  setPalette(palette: string) {
    this.palette = palette;
    this.words.uniforms.uPalette?.value.set(palette);
  }

  setSpeed(speed: number) {
    this.speed = speed;
  }

  pause() {
    if (this.paused) return;
    this.paused = true;
    gsap.globalTimeline.pause();
    this.renderer.setAnimationLoop(null);
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    gsap.globalTimeline.resume();
    if (!this.motion.matches) {
      this.clock.getDelta();
      this.renderer.setAnimationLoop(this.frame);
    }
  }

  replay() {
    gsap.killTweensOf(this.words.uniforms.uProgress);
    this.words.uniforms.uProgress.value = 0;
    this.gather(true);
  }

  reverse() {
    this.gather(false);
  }

  exportPng(width = 1920, height = 1080) {
    const originalSize = new THREE.Vector2();
    this.renderer.getSize(originalSize);
    const originalRatio = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.composer.setSize(width, height);
    this.composer.render();
    this.renderer.domElement.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ever-in-bloom.png';
      link.click();
      URL.revokeObjectURL(url);
      this.renderer.setPixelRatio(originalRatio);
      this.renderer.setSize(originalSize.x, originalSize.y);
      this.camera.aspect = originalSize.x / originalSize.y;
      this.camera.updateProjectionMatrix();
      this.composer.setSize(originalSize.x, originalSize.y);
    }, 'image/png', 1);
  }

  async exportWebm(duration = 10000) {
    const stream = this.renderer.domElement.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ever-in-bloom.webm';
      link.click();
      URL.revokeObjectURL(url);
      stream.getTracks().forEach(track => track.stop());
    };
    this.replay();
    recorder.start();
    window.setTimeout(() => recorder.stop(), duration);
  }

  exportSvg() {
    const geometry = generateBouquet(this.selections, Math.min(this.density, 1200));
    const nodes = geometry.points.map((point, i) => {
      const language = this.languages[i % this.languages.length];
      const x = 960 + point.position.x * 75;
      const y = 540 - point.position.y * 75;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="#C7A6EB" opacity="0.82" font-size="8" font-family="Noto Sans, Nirmala UI, serif">${this.escapeXml(language.phrase)}</text>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><rect width="1920" height="1080" fill="#130D20"/>${nodes}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ever-in-bloom.svg';
    link.click();
    URL.revokeObjectURL(url);
  }

  private escapeXml(value: string) {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private rebuild() {
    const progress = this.words.uniforms.uProgress.value;
    gsap.killTweensOf(this.words.uniforms.uProgress);
    this.scene.remove(this.words.mesh);
    this.words.dispose();
    const geometryData = generateBouquet(this.selections, this.density);
    this.words = createTextParticles(this.density, geometryData.points, this.languages, this.palette);
    this.scene.add(this.words.mesh);
    this.words.uniforms.uTextSize.value = this.textSize;
    this.words.uniforms.uGlow.value = this.glow;
    this.words.mesh.scale.setScalar(Math.min(1, this.camera.aspect / 1.3));
    this.words.uniforms.uPalette.value.set(this.palette);
    this.words.uniforms.uProgress.value = progress;
    this.words.uniforms.uTime.value = this.time;
    this.gather(this.gathered);
    if (this.motion.matches) this.composer.render();
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.reveal.kill();
    gsap.killTweensOf(this.words.uniforms.uProgress);
    this.words.dispose();
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.point);
    this.motion.removeEventListener('change', this.applyMotion);
    this.geometry.dispose();
    this.material.dispose();
    this.bloom.dispose();
    this.output.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
