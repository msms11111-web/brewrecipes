import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { BrewerModel } from '@/lib/worlds';

/**
 * المشهد التفاعلي لأدوات التحضير. النماذج مبنية في tools/render/build_models.py
 * بوحدة 1 = 10 سم، لذا 1 وحدة مكعّبة = 1 لتر، ومستوى القهوة في الإبريق محسوب من الحجم الفعلي.
 */

type Profile = [number, number][]; // [radius, height]

/** داخل الأباريق — مطابق لملف النمذجة. ما ليس هنا (إسبريسو، كولد برو) لا يتغيّر مستواه. */
const VESSELS: Partial<Record<BrewerModel, { inner: Profile; dripFrom: number }>> = {
  v60: { dripFrom: 1.04, inner: pot(0.36, 1.12) },
  kalita: { dripFrom: 0.97, inner: pot(0.38, 1.05) },
  origami: { dripFrom: 0.92, inner: pot(0.34, 1.0) },
  chemex: {
    dripFrom: 1.12,
    inner: inset([[0, 0.02], [0.44, 0.02], [0.6, 0.08], [0.66, 0.22], [0.58, 0.5], [0.36, 0.88], [0.215, 1.12]], 0.028, 0.026),
  },
};

const VIEW: Record<BrewerModel, { y: number; h: number; x?: number }> = {
  v60: { y: 1.03, h: 2.2 }, chemex: { y: 1.05, h: 2.24 }, kalita: { y: 0.92, h: 2.0 },
  origami: { y: 0.94, h: 2.02 }, espresso: { y: 0.88, h: 2.0, x: 0.2 }, 'cold-brew': { y: 1.05, h: 2.3, x: -0.18 },
};

function pot(neck: number, h: number): Profile {
  return inset([[0, 0.02], [0.36, 0.02], [0.47, 0.06], [0.555, 0.22], [0.56, 0.38], [0.47, 0.68], [neck + 0.01, h - 0.16], [neck, h - 0.08]], 0.024, 0.024);
}
function inset(p: Profile, dr: number, dz: number): Profile {
  return spline(p.map(([r, z]) => [r ? r - dr : 0, z + dz]), 8);
}
function spline(p: Profile, n: number): Profile {
  const q = [p[0], ...p, p[p.length - 1]], out: Profile = [];
  for (let i = 1; i < q.length - 2; i++) {
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const at = (j: 0 | 1) => 0.5 * (2 * q[i][j] + (q[i + 1][j] - q[i - 1][j]) * t + (2 * q[i - 1][j] - 5 * q[i][j] + 4 * q[i + 1][j] - q[i + 2][j]) * t * t + (3 * q[i][j] - q[i - 1][j] - 3 * q[i + 1][j] + q[i + 2][j]) * t * t * t);
      out.push([Math.max(0, at(0)), at(1)]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/** يقصّ المقطع عند الارتفاع الذي يحتوي الحجم المطلوب بالضبط */
function fillProfile(inner: Profile, litres: number): Profile {
  const out: Profile = [inner[0]];
  let v = 0;
  for (let i = 1; i < inner.length; i++) {
    const [r0, z0] = inner[i - 1], [r1, z1] = inner[i], dz = z1 - z0;
    const dv = (Math.PI * Math.max(0, dz) * (r0 * r0 + r0 * r1 + r1 * r1)) / 3;
    if (v + dv >= litres && dz > 0) {
      const t = (litres - v) / dv;
      out.push([r0 + (r1 - r0) * t, z0 + dz * t]);
      break;
    }
    v += dv;
    out.push([r1, z1]);
  }
  return out;
}

// ── materials ───────────────────────────────────────────
const NOISE = `
varying vec3 vObj;
float qh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float qn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(qh(i),qh(i+vec3(1,0,0)),f.x),mix(qh(i+vec3(0,1,0)),qh(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(qh(i+vec3(0,0,1)),qh(i+vec3(1,0,1)),f.x),mix(qh(i+vec3(0,1,1)),qh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float qf(vec3 p){return qn(p)*.55+qn(p*2.1)*.3+qn(p*4.3)*.15;}`;

function patch(m: THREE.MeshPhysicalMaterial, key: string, opts: { color?: string; alpha?: string; uniforms?: Record<string, THREE.IUniform> }) {
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, opts.uniforms);
    const decl = Object.keys(opts.uniforms ?? {}).map((u) => `uniform vec3 ${u};`).join('\n');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <project_vertex>', 'vObj = transformed;\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\n${decl}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nfloat qFace = 1. - abs(dot(normalize(vViewPosition), normal));\n${opts.color ?? ''}`)
      .replace('#include <opaque_fragment>', `${opts.alpha ?? ''}\n#include <opaque_fragment>`);
  };
  return m;
}
const phys = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);

function makeMaterials() {
  const col = (h: string) => ({ value: new THREE.Color(h) });
  const core = col('#3a0f05'), rim = col('#c2571b');
  const coffee = patch(phys({ roughness: 0.12, specularIntensity: 0.28 }), 'q-coffee', {
    uniforms: { uCore: core, uRim: rim },
    color: 'vec3 qc = mix(uCore, uRim, pow(qFace, 2.2)); diffuseColor.rgb = qc; totalEmissiveRadiance += qc * .30;',
  });
  const glassy = (key: string, tint: string, lo: string, hi: string) =>
    patch(phys({ color: tint, roughness: 0.02, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.3 }), key, {
      alpha: `diffuseColor.a = clamp(mix(${lo}, ${hi}, pow(qFace, 2.6)) + dot(outgoingLight, vec3(.33)) * .10 * step(.9, dot(outgoingLight, vec3(.33))), 0., 1.);`,
    });
  const noisy = (key: string, a: string, b: string, expr: string, o: THREE.MeshPhysicalMaterialParameters) =>
    patch(phys(o), key, { uniforms: { uA: col(a), uB: col(b) }, color: `diffuseColor.rgb = mix(uA, uB, ${expr});` });
  const map: Record<string, THREE.Material> = {
    coffee,
    cold: patch(phys({ roughness: 0.1, specularIntensity: 0.25 }), 'q-cold', {
      uniforms: { uCore: col('#34110a'), uRim: col('#a24a1c') },
      color: 'vec3 qc = mix(uCore, uRim, smoothstep(.1, .95, qFace)); diffuseColor.rgb = qc; totalEmissiveRadiance += qc * .30;',
    }),
    glass: glassy('q-glass', '#eef6f2', '.05', '.85'),
    ice: glassy('q-ice', '#eef8fd', '.30', '.95'),
    ceramic: phys({ color: '#f7f4ee', roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.08 }),
    coral: phys({ color: '#f0573c', roughness: 0.32, clearcoat: 0.4 }),
    ink: phys({ color: '#14201c', roughness: 0.34, clearcoat: 0.3 }),
    steel: phys({ color: '#d9dcdd', roughness: 0.22, metalness: 1 }),
    paper: phys({ color: '#fbf6ea', roughness: 0.9, side: THREE.DoubleSide }),
    stained: noisy('q-stained', '#8a5128', '#fbf6ea', 'smoothstep(1.86, 2.02, vObj.y + qf(vObj * 9.) * .05)', { roughness: 0.9, side: THREE.DoubleSide }),
    bloom: noisy('q-bloom', '#2a130a', '#a86b3c', 'smoothstep(.40, .74, qf(vObj * 17.))', { roughness: 0.4 }),
    crema: noisy('q-crema', '#8a4a1e', '#d79a58', 'smoothstep(.28, .72, qf(vObj * 8.))', { roughness: 0.3 }),
    wood: noisy('q-wood', '#6d3d1e', '#c08a52', 'smoothstep(.3, .7, qf(vObj * vec3(4., 26., 4.)))', { roughness: 0.45, clearcoat: 0.25 }),
    cord: phys({ color: '#7c4a28', roughness: 0.8 }),
    jet: phys({ color: '#4a1a06', roughness: 0.1, clearcoat: 0.6 }),
  };
  return { map, core, rim };
}

function studioEnv(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color('#9aa3a6');
  const box = (x: number, y: number, z: number, w: number, h: number, i: number, c = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(-5, 4, 4, 4, 4, 7, '#fff2e0'); box(6, 2, 1, 1.6, 6, 6, '#e2efff'); box(-1, 4, -6, 6, 4, 4, '#ffe9c9'); box(0, 8, 0, 6, 6, 2.4); box(0.5, 1, 7, 6, 3.4, 1.5); box(0, -6, 0, 16, 16, 1.15, '#fff3e4');
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture;
  p.dispose();
  return t;
}

/** يحوّل الإحداثيات المضغوطة إلى float بفضاء النموذج، حتى تثبت نقوش الخشب والبن أثناء الدوران */
function bake(src: THREE.Group) {
  const out = new THREE.Group(); src.updateMatrixWorld(true);
  src.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const g = o.geometry as THREE.BufferGeometry, n = new THREE.BufferGeometry();
    for (const k of ['position', 'normal'] as const) {
      const a = g.getAttribute(k), f = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) f.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
      n.setAttribute(k, new THREE.BufferAttribute(f, 3));
    }
    n.setIndex(g.index); n.applyMatrix4(o.matrixWorld); out.add(new THREE.Mesh(n, o.material));
  });
  return out;
}

const cache = new Map<string, Promise<THREE.Group>>();
function loadModel(name: BrewerModel) {
  let p = cache.get(name);
  if (!p) {
    const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
    p = l.loadAsync(`/models/${name}.glb`).then((g) => bake(g.scene));
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return p;
}
export const preload = (names: BrewerModel[]) => names.forEach((n) => void loadModel(n).catch(() => {}));

type Slot = { name: BrewerModel; root: THREE.Group; liquid?: THREE.Mesh; drops: THREE.Mesh[]; level: number; t: number; dir: 1 | -1 };

export class BrewStage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(24, 1, 0.1, 40);
  private mats = makeMaterials();
  private slots: Slot[] = [];
  private want?: BrewerModel;
  private fill?: { ml: number; ratio: number };
  private shownMl = 0;
  private spin = 0; private vel = 0; private tilt = 0; private tiltTo = 0;
  private raf = 0; private last = 0; private visible = true;
  private ro: ResizeObserver; private io: IntersectionObserver;
  private off: (() => void)[] = [];
  private env: THREE.Texture;

  constructor(private canvas: HTMLCanvasElement, private still: boolean) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }));
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.92;
    this.env = studioEnv(r); this.scene.environment = this.env; this.scene.environmentIntensity = 0.82;
    const key = new THREE.DirectionalLight('#fff1dc', 1.25); key.position.set(-3, 4, 3); this.scene.add(key);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.45), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false, toneMapped: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.1, 0.004, -0.02); this.scene.add(shadow);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement ?? canvas);
    this.io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.kick(); }); this.io.observe(canvas);
    this.bindDrag(); this.resize();
  }

  async show(name: BrewerModel) {
    this.want = name;
    const src = await loadModel(name);
    if (this.want !== name || this.slots.some((s) => s.name === name && s.dir === 1)) return;
    const root = new THREE.Group(); const model = src.clone(true); root.add(model);
    const slot: Slot = { name, root, drops: [], level: 0.5, t: this.still || !this.slots.length ? 1 : 0, dir: 1 };
    const vessel = VESSELS[name];
    model.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const key = (o.material as THREE.Material).name.replace(/\.\d+$/, '');
      o.material = this.mats.map[key] ?? this.mats.map.ceramic;
      if (key === 'coffee' && vessel) o.visible = false;
      if (key === 'glass') o.renderOrder = 3; if (key === 'ice') o.renderOrder = 2;
    });
    if (vessel) {
      slot.liquid = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.map.coffee); root.add(slot.liquid);
      for (let i = 0; i < 2; i++) { const d = new THREE.Mesh(DROP, this.mats.map.jet); root.add(d); slot.drops.push(d); }
    }
    this.slots.forEach((s) => (s.dir = -1));
    this.slots.push(slot); this.scene.add(root);
    this.shownMl = this.fill?.ml ?? 230; this.pour(slot); this.spin = this.still ? 0 : this.slots.length > 1 ? -0.9 : -0.5; this.frame(name); this.kick();
  }

  /** كمية الماء الفعلية بالمل ونسبتها إلى البن: الأولى تحرّك المستوى، والثانية لون الكوب */
  setBrew(ml: number, ratio: number) {
    this.fill = { ml, ratio };
    const k = THREE.MathUtils.clamp((ratio - 13) / 6, 0, 1);
    this.mats.core.value.set('#240803').lerp(new THREE.Color('#7a2a0c'), k);
    this.mats.rim.value.set('#9c3d10').lerp(new THREE.Color('#e08a35'), k);
    this.kick();
  }

  private pour(s: Slot) {
    const v = VESSELS[s.name]; if (!v || !s.liquid) return;
    const cut = fillProfile(v.inner, Math.max(0.01, this.shownMl / 1000)), top = cut[cut.length - 1];
    const pts = [...cut, [top[0] * 0.5, top[1]], [0, top[1]]].map(([r, z]) => new THREE.Vector2(r, z));
    s.liquid.geometry.dispose(); const g = new THREE.LatheGeometry(pts, 56); s.liquid.geometry = g; s.level = top[1];
  }

  private frame(name: BrewerModel) {
    const v = VIEW[name], a = this.camera.aspect, need = Math.max(v.h, 1.95 / a);
    const d = (need * 0.56) / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)), el = 0.36;
    this.camera.position.set(v.x ?? 0, v.y + Math.sin(el) * d, Math.cos(el) * d); this.camera.lookAt(v.x ?? 0, v.y, 0);
  }

  private resize() {
    const p = this.canvas.parentElement; if (!p) return;
    const w = p.clientWidth, h = p.clientHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 520 ? 1.75 : 2)); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (this.want) this.frame(this.want); this.kick();
  }

  private bindDrag() {
    let x: number | null = null;
    const on = <K extends keyof HTMLElementEventMap>(t: EventTarget, k: K, f: (e: HTMLElementEventMap[K]) => void) => { t.addEventListener(k, f as EventListener); this.off.push(() => t.removeEventListener(k, f as EventListener)); };
    on(this.canvas, 'pointerdown', (e) => { x = e.clientX; this.canvas.setPointerCapture(e.pointerId); });
    on(this.canvas, 'pointermove', (e) => {
      const r = this.canvas.getBoundingClientRect(); this.tiltTo = ((e.clientY - r.top) / r.height - 0.5) * 0.14;
      if (x === null) return; const d = (e.clientX - x) * 0.009; x = e.clientX; this.spin += d; this.vel = d; this.kick();
    });
    const up = () => { x = null; }; on(this.canvas, 'pointerup', up); on(this.canvas, 'pointercancel', up);
  }

  private kick() { if (!this.raf && this.visible) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }

  private tick = (now: number) => {
    this.raf = 0; const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.spin += this.vel; this.vel *= 0.93; if (!this.still) this.spin += (0 - this.spin) * Math.min(1, dt * 0.9) * (Math.abs(this.vel) < 0.002 ? 1 : 0);
    this.tilt += (this.tiltTo - this.tilt) * Math.min(1, dt * 5);
    const target = this.fill?.ml ?? 230, diff = target - this.shownMl, moving = Math.abs(diff) > 0.4;
    if (moving) this.shownMl += this.still ? diff : diff * Math.min(1, dt * 7);
    for (const s of [...this.slots]) {
      s.t = THREE.MathUtils.clamp(s.t + dt * (s.dir === 1 ? 1.5 : -3.2), 0, 1);
      if (s.dir === -1 && s.t === 0) { this.drop(s); continue; }
      const e = s.dir === 1 ? 1 - Math.pow(1 - s.t, 4) : s.t;
      s.root.scale.setScalar(0.55 + 0.45 * e); s.root.position.y = (1 - e) * (s.dir === 1 ? 1.5 : -0.4);
      s.root.rotation.set(this.still ? 0 : this.tilt, this.spin + (this.still ? 0 : Math.sin(now / 2600) * 0.16) + 0.42, 0);
      if (moving && s.dir === 1) this.pour(s);
      const v = VESSELS[s.name];
      s.drops.forEach((d, i) => {
        const p = (now / 900 + i * 0.5) % 1, from = v!.dripFrom;
        d.visible = !this.still && from - s.level > 0.08; d.position.y = from - (from - s.level) * p * p; d.scale.set(1, 1 + p * 0.5, 1);
      });
    }
    this.renderer.render(this.scene, this.camera);
    if (this.visible && (!this.still || moving || Math.abs(this.vel) > 0.001)) this.raf = requestAnimationFrame(this.tick);
  };

  private drop(s: Slot) { this.scene.remove(s.root); s.liquid?.geometry.dispose(); this.slots = this.slots.filter((x) => x !== s); }

  dispose() {
    cancelAnimationFrame(this.raf); this.visible = false; this.want = undefined; this.ro.disconnect(); this.io.disconnect(); this.off.forEach((f) => f());
    this.slots.forEach((s) => this.drop(s)); Object.values(this.mats.map).forEach((m) => m.dispose()); this.env.dispose(); this.renderer.dispose();
  }
}

const DROP = new THREE.SphereGeometry(0.026, 16, 12);
function softShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(128, 128, 20, 128, 128, 126);
  r.addColorStop(0, 'rgba(0,0,0,.50)'); r.addColorStop(0.35, 'rgba(0,0,0,.26)'); r.addColorStop(0.7, 'rgba(0,0,0,.07)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}
