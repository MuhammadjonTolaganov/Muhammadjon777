// AETHERFALL — original cinematic space saga. Everything is procedural: no external assets.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Shake } from './shake.js';
import { Sound } from './sound.js';

const PAGE = document.body.dataset.page || 'home';
const SKIP = new URLSearchParams(location.search).has('skipintro');
const SNAP = SKIP || PAGE === '404';
const isMobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- renderer ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const DPR = Math.min(devicePixelRatio, isMobile ? 1.5 : 2);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x010104);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 6000);
scene.add(camera);

const SUN_DIR = new THREE.Vector3(-0.75, 0.32, 0.55).normalize();

// ---------- shared GLSL ----------
const NOISE = /* glsl */`
float hash3(vec3 p){ p = fract(p*0.3183099 + .1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i+vec3(0,0,0)),hash3(i+vec3(1,0,0)),f.x), mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x), mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y), f.z); }
float fbm(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++){ v += a*vnoise(p); p = p*2.03 + vec3(1.7,9.2,3.1); a *= 0.5; } return v; }
`;

// ---------- sky: nebula + stars (follow camera) ----------
const sky = new THREE.Group();
scene.add(sky);

const nebulaMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { uTime: { value: 0 }, uSun: { value: SUN_DIR } },
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: NOISE + `
    uniform float uTime; uniform vec3 uSun; varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir);
      float band = exp(-pow(d.y*2.2 + 0.35*sin(d.x*2.5+d.z*1.5), 2.0));
      vec3 q = d*2.2 + vec3(0.0, 0.0, uTime*0.004);
      float w = fbm(q);
      float n = fbm(d*3.5 + w*2.4);
      float dust = fbm(d*9.0 + n*3.0);
      vec3 deep = vec3(0.012,0.010,0.03);
      vec3 violet = vec3(0.22,0.07,0.36);
      vec3 teal = vec3(0.03,0.22,0.30);
      vec3 ember = vec3(0.55,0.20,0.06);
      vec3 col = deep;
      col = mix(col, violet, smoothstep(0.35,0.8,n)*0.9);
      col = mix(col, teal, smoothstep(0.5,0.85,w)*0.7);
      col += ember * pow(smoothstep(0.55,0.95,n*w*1.6),2.0)*0.9;
      col *= 0.25 + band*1.1;
      col *= mix(1.0, 0.35, smoothstep(0.45,0.7,dust)*band); // dark dust lanes
      float sun = max(dot(d, uSun), 0.0);
      col += vec3(1.0,0.75,0.45)*pow(sun, 18.0)*0.35 + vec3(1.0,0.55,0.3)*pow(sun,4.0)*0.05;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
sky.add(new THREE.Mesh(new THREE.SphereGeometry(3000, 64, 32), nebulaMat));

function makeStars(count, rMin, rMax, sizeMin, sizeMax, bandBias) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), size = new Float32Array(count), phase = new Float32Array(count);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    let v = new THREE.Vector3().randomDirection();
    if (Math.random() < bandBias) { v.y *= 0.18; v.normalize(); }
    v.multiplyScalar(rand(rMin, rMax));
    pos.set([v.x, v.y, v.z], i * 3);
    const t = Math.random();
    if (t < 0.15) c.setRGB(1.0, 0.72, 0.5); else if (t < 0.35) c.setRGB(0.65, 0.78, 1.0); else c.setRGB(1, 0.96, 0.92);
    const s = Math.pow(Math.random(), 6);
    col.set([c.r, c.g, c.b], i * 3);
    size[i] = lerp(sizeMin, sizeMax, s);
    phase[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: DPR } },
    vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPR;
      varying vec3 vC; varying float vT;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
        float tw = 0.7 + 0.3*sin(uTime*(0.6+aPhase*2.5) + aPhase*60.0); vT = tw; vC = aColor; gl_PointSize = aSize*uPR*(0.8+0.2*tw); }`,
    fragmentShader: `varying vec3 vC; varying float vT;
      void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); float core = pow(smoothstep(0.5,0.0,d), 2.6);
        float spike = max(0.0, 1.0-abs(c.x)*22.0)*max(0.0,1.0-abs(c.y)*2.0) + max(0.0,1.0-abs(c.y)*22.0)*max(0.0,1.0-abs(c.x)*2.0);
        float a = core + spike*0.25; gl_FragColor = vec4(vC*a*1.7*vT, a); }`,
  });
  return new THREE.Points(g, m);
}
const starLayers = [
  makeStars(isMobile ? 5000 : 11000, 1200, 2400, 1.2, 3.2, 0.45),
  makeStars(isMobile ? 500 : 1100, 1200, 2400, 3, 9, 0.3),
];
starLayers.forEach((s) => sky.add(s));

// distant sun
const sunMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform float uTime; varying vec2 vUv;
    void main(){ vec2 c = vUv-0.5; float d = length(c);
      float core = smoothstep(0.08,0.0,d)*6.0; float halo = exp(-d*9.0)*1.2;
      float rays = pow(max(0.0, 1.0-abs(c.y)*40.0),2.0)*exp(-abs(c.x)*5.0)*1.5;
      vec3 col = vec3(1.0,0.82,0.6)*(core+halo+rays) + vec3(1.0,0.5,0.25)*exp(-d*4.0)*0.3;
      gl_FragColor = vec4(col, 1.0); }`,
});
const sun = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), sunMat);
sun.position.copy(SUN_DIR).multiplyScalar(2600);
sky.add(sun);

// ---------- lighting + env ----------
const sunLight = new THREE.DirectionalLight(0xfff0dd, 3.2);
sunLight.position.copy(SUN_DIR).multiplyScalar(100);
scene.add(sunLight, sunLight.target);
scene.add(new THREE.HemisphereLight(0x4a5c9a, 0x1a0c08, 0.35));

{ // space-y environment map for metal reflections
  const envScene = new THREE.Scene();
  const envSphere = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uSun: { value: SUN_DIR } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uSun; varying vec3 vD; void main(){ vec3 d = normalize(vD);
      vec3 c = mix(vec3(0.02,0.02,0.05), vec3(0.12,0.08,0.2), smoothstep(-0.2,0.6,d.y));
      c += vec3(0.05,0.15,0.2)*smoothstep(0.3,1.0,-d.x);
      c += vec3(4.0,3.0,2.2)*pow(max(dot(d,uSun),0.0),60.0);
      gl_FragColor = vec4(c,1.0); }`,
  }));
  envScene.add(envSphere);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.9;
}

// ---------- hyperspace streaks (camera-attached tunnel) ----------
const HYPER_LEN = 1400;
const hyper = (() => {
  const n = isMobile ? 1400 : 3000;
  const pos = new Float32Array(n * 6), tail = new Float32Array(n * 2), len = new Float32Array(n * 2), hue = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = 6 + Math.pow(Math.random(), 0.6) * 220;
    const x = Math.cos(a) * r, y = Math.sin(a) * r, z = -Math.random() * HYPER_LEN;
    pos.set([x, y, z, x, y, z], i * 6);
    tail.set([0, 1], i * 2);
    const l = rand(0.4, 1.4); len.set([l, l], i * 2);
    const h = Math.random(); hue.set([h, h], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aTail', new THREE.BufferAttribute(tail, 1));
  g.setAttribute('aLen', new THREE.BufferAttribute(len, 1));
  g.setAttribute('aHue', new THREE.BufferAttribute(hue, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { uTravel: { value: 0 }, uStretch: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `uniform float uTravel; uniform float uStretch; attribute float aTail; attribute float aLen; attribute float aHue;
      varying float vA; varying float vH;
      void main(){ vec3 p = position; float z = mod(p.z + uTravel, ${HYPER_LEN.toFixed(1)}) - ${HYPER_LEN.toFixed(1)};
        z -= aTail * uStretch * aLen; p.z = z; vA = (1.0 - aTail) * smoothstep(-${HYPER_LEN.toFixed(1)}, -900.0, z); vH = aHue;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uOpacity; varying float vA; varying float vH;
      void main(){ vec3 c = mix(vec3(0.55,0.75,1.0), vec3(1.0,0.85,0.7), step(0.8, vH)); c = mix(c, vec3(1.0), 0.35);
        gl_FragColor = vec4(c * (0.06 + vA*1.0) * uOpacity, 1.0); }`,
  });
  const lines = new THREE.LineSegments(g, m);
  lines.frustumCulled = false;
  lines.renderOrder = 10;
  camera.add(lines);
  return { lines, m, travel: 0, stretch: 0, opacity: 0 };
})();

// ---------- planet Orrath ----------
const PLANET_POS = new THREE.Vector3(170, -35, -330);
const PLANET_R = 70;
const planet = new THREE.Group();
planet.position.copy(PLANET_POS);
planet.rotation.z = 0.32;
scene.add(planet);
const planetMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uSun: { value: SUN_DIR } },
  vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vW;
    void main(){ vP = position; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: NOISE + `
    uniform float uTime; uniform vec3 uSun; varying vec3 vP; varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 p = normalize(vP);
      float lat = p.y;
      float ang = uTime*0.01;
      vec3 q = vec3(p.x*cos(ang)-p.z*sin(ang), p.y, p.x*sin(ang)+p.z*cos(ang));
      float warp = fbm(q*3.0 + vec3(0.0, uTime*0.005, 0.0));
      float bands = lat*9.0 + warp*2.2 + fbm(q*vec3(1.0,6.0,1.0))*1.4;
      vec3 c1 = vec3(0.62,0.42,0.28), c2 = vec3(0.86,0.74,0.58), c3 = vec3(0.35,0.20,0.15), c4 = vec3(0.30,0.45,0.55);
      float s = sin(bands*2.0)*0.5+0.5;
      vec3 col = mix(c1, c2, s);
      col = mix(col, c3, smoothstep(0.6,0.9, sin(bands*0.7+1.3)*0.5+0.5)*0.7);
      col = mix(col, c4, smoothstep(0.55,0.75, fbm(q*5.0+warp))*0.35);
      // the great storm
      vec2 st = vec2(atan(q.z, q.x), lat) - vec2(0.9, -0.28);
      float storm = smoothstep(0.22, 0.0, length(st*vec2(0.8,2.2)));
      col = mix(col, vec3(0.75,0.28,0.12), storm*0.85*(0.6+0.4*fbm(q*14.0)));
      vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
      float diff = dot(N, uSun);
      float light = smoothstep(-0.15, 0.6, diff);
      vec3 lit = col*light*0.8;
      lit += vec3(0.25,0.12,0.06)*smoothstep(-0.3,0.0,diff)*smoothstep(0.2,0.0,diff)*0.6; // warm terminator
      float rim = pow(1.0 - max(dot(N,V),0.0), 3.0);
      lit += vec3(0.45,0.6,1.0)*rim*smoothstep(-0.4,0.4,diff)*0.5;
      gl_FragColor = vec4(lit, 1.0);
    }`,
});
planet.add(new THREE.Mesh(new THREE.SphereGeometry(PLANET_R, 128, 64), planetMat));
const atmoMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
  uniforms: { uSun: { value: SUN_DIR } },
  vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uSun; varying vec3 vN; varying vec3 vW;
    void main(){ vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
      float f = pow(clamp(1.0 + dot(N, V) * 1.0, 0.0, 1.0), 4.0);
      float l = smoothstep(-0.5, 0.6, dot(-N, uSun) * -1.0 + 0.2);
      gl_FragColor = vec4(vec3(0.45,0.6,1.0)*f*l*0.9, 1.0); }`,
});
planet.add(new THREE.Mesh(new THREE.SphereGeometry(PLANET_R * 1.08, 96, 48), atmoMat));
const ringMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uSun: { value: SUN_DIR }, uR0: { value: PLANET_R * 1.45 }, uR1: { value: PLANET_R * 2.5 }, uPR: { value: PLANET_R }, uCenter: { value: PLANET_POS } },
  vertexShader: `varying vec3 vP; varying vec3 vW; void main(){ vP = position; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: NOISE + `uniform vec3 uSun; uniform float uR0; uniform float uR1; uniform float uPR; uniform vec3 uCenter; varying vec3 vP; varying vec3 vW;
    void main(){ float r = length(vP.xy); float t = (r-uR0)/(uR1-uR0);
      float bands = fbm(vec3(t*40.0, 0.0, 0.0))*0.8 + fbm(vec3(t*140.0, 3.0, 0.0))*0.5;
      float a = smoothstep(0.0,0.04,t)*smoothstep(1.0,0.9,t)*bands; a *= 1.0 - smoothstep(0.58,0.6,t)*smoothstep(0.66,0.64,t)*0.85;
      // planet shadow on ring
      vec3 toC = vW - uCenter; float along = dot(toC, -uSun); vec3 perp = toC + uSun*along;
      float shadow = along > 0.0 ? smoothstep(uPR*0.95, uPR*1.05, length(perp)) : 1.0;
      vec3 col = mix(vec3(0.75,0.62,0.48), vec3(0.95,0.88,0.78), bands) * (0.12 + 0.6*shadow);
      gl_FragColor = vec4(col, a*0.85); }`,
});
const ring = new THREE.Mesh(new THREE.RingGeometry(PLANET_R * 1.45, PLANET_R * 2.5, 256, 1), ringMat);
ring.rotation.x = -Math.PI / 2 + 0.22;
planet.add(ring);
// small moon
const moon = new THREE.Mesh(new THREE.SphereGeometry(7, 48, 24), new THREE.MeshStandardMaterial({ color: 0x8c8a88, roughness: 1, metalness: 0 }));
scene.add(moon);

// ---------- procedural hull textures ----------
function hullTextures() {
  const S = 512;
  const a = document.createElement('canvas'); a.width = a.height = S;
  const e = document.createElement('canvas'); e.width = e.height = S;
  const g = a.getContext('2d'), ge = e.getContext('2d');
  g.fillStyle = '#7d828c'; g.fillRect(0, 0, S, S);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) {
    const w = rand(8, 90), h = rand(6, 60), x = rand(0, S), y = rand(0, S), v = rand(-30, 30) | 0;
    g.fillStyle = `rgb(${125 + v},${130 + v},${140 + v})`; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(20,22,28,.55)'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, w, h);
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(30,30,36,.6)'; g.fillRect(rand(0, S), rand(0, S), rand(30, 160), 2); }
  for (let i = 0; i < 120; i++) { // window lights
    const x = rand(0, S), y = rand(0, S), n = (rand(2, 10)) | 0;
    ge.fillStyle = Math.random() < .7 ? '#ffd9a0' : '#9fe8ff';
    for (let k = 0; k < n; k++) ge.fillRect(x + k * 5, y, 2, 2);
  }
  const map = new THREE.CanvasTexture(a); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8;
  const emi = new THREE.CanvasTexture(e); emi.colorSpace = THREE.SRGBColorSpace; emi.wrapS = emi.wrapT = THREE.RepeatWrapping;
  return { map, emi };
}
const HT = hullTextures();
const hullMat = new THREE.MeshStandardMaterial({ map: HT.map, emissiveMap: HT.emi, emissive: 0xffffff, emissiveIntensity: 2.2, metalness: 0.75, roughness: 0.42 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x24262c, metalness: 0.8, roughness: 0.5 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1422, metalness: 1, roughness: 0.05, emissive: 0x1c4060, emissiveIntensity: 0.6 });
const ENGINE_COLOR = new THREE.Color(0.35, 0.8, 1.0);
function engineMat(c = ENGINE_COLOR, k = 6) { return new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k) }); }
const flameMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uColor: { value: ENGINE_COLOR } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv;
    void main(){ float f = 1.0 - vUv.y; float flick = 0.85 + 0.15*sin(uTime*60.0 + vUv.y*30.0);
      float a = pow(vUv.y, 1.6) * flick; vec3 c = mix(uColor, vec3(1.0), pow(vUv.y,4.0)); gl_FragColor = vec4(c*a*3.0, 1.0); }`,
});

// ---------- original ships ----------
function wingShape(sign) {
  const s = new THREE.Shape();
  s.moveTo(0.4 * sign, 0.9); s.lineTo(4.6 * sign, 2.8); s.lineTo(5.0 * sign, 2.3); s.lineTo(1.2 * sign, -2.0); s.lineTo(0.4 * sign, -1.6); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, 0.07, 0);
  return g;
}
function makeLancer() {
  const ship = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.45, 1.15, 5.2, 6); body.rotateX(-Math.PI / 2);
  ship.add(new THREE.Mesh(body, hullMat));
  const nose = new THREE.ConeGeometry(0.45, 1.6, 6); nose.rotateX(-Math.PI / 2); nose.translate(0, 0, -3.4);
  ship.add(new THREE.Mesh(nose, darkMat));
  const cock = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 12), glassMat); cock.scale.set(1, 0.65, 1.8); cock.position.set(0, 0.45, -1.2); ship.add(cock);
  ship.add(new THREE.Mesh(wingShape(1), hullMat), new THREE.Mesh(wingShape(-1), hullMat));
  for (const sx of [1, -1]) {
    const gun = new THREE.CylinderGeometry(0.08, 0.12, 2.6, 8); gun.rotateX(-Math.PI / 2); gun.translate(4.75 * sx, 0.1, -2.6);
    ship.add(new THREE.Mesh(gun, darkMat));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), engineMat(new THREE.Color(1, 0.35, 0.1), 5)); tip.position.set(4.75 * sx, 0.1, -3.95); ship.add(tip);
  }
  const eng = new THREE.CylinderGeometry(0.75, 0.75, 0.2, 18); eng.rotateX(Math.PI / 2); eng.translate(0, 0, 2.65);
  ship.add(new THREE.Mesh(eng, engineMat()));
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.5, 16, 1, true), flameMat); fl.rotation.x = -Math.PI / 2; fl.position.z = 4.4; fl.userData.flame = true; ship.add(fl);
  ship.userData.guns = [new THREE.Vector3(4.75, 0.1, -4.2), new THREE.Vector3(-4.75, 0.1, -4.2)];
  return ship;
}
function makeHalcyon() {
  const ship = new THREE.Group();
  const spine = new THREE.CylinderGeometry(1.0, 3.0, 34, 4); spine.rotateX(-Math.PI / 2); spine.rotateZ(Math.PI / 4); spine.scale(1.4, 0.8, 1);
  ship.add(new THREE.Mesh(spine, hullMat));
  const keel = new THREE.BoxGeometry(0.6, 1.8, 26); keel.translate(0, -1.4, 3); ship.add(new THREE.Mesh(keel, darkMat));
  const tower = new THREE.BoxGeometry(2.6, 2.2, 5); tower.translate(0, 2.2, 11); ship.add(new THREE.Mesh(tower, hullMat));
  const bridge = new THREE.BoxGeometry(3.6, 0.7, 1.6); bridge.translate(0, 3.4, 9.6); ship.add(new THREE.Mesh(bridge, hullMat));
  const ringG = new THREE.Group(); ringG.position.z = 3;
  ringG.add(new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.55, 10, 64), hullMat));
  for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.2, 0.35), darkMat); sp.rotation.z = i * Math.PI / 3; sp.position.set(Math.sin(i * Math.PI / 3) * -3.2, Math.cos(i * Math.PI / 3) * 3.2, 0); ringG.add(sp); }
  for (let i = 0; i < 24; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), engineMat(new THREE.Color(1, .8, .5), 4)); const a = i / 24 * Math.PI * 2; l.position.set(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0.55); ringG.add(l); }
  ringG.userData.spin = true; ship.add(ringG);
  for (const sx of [1, -1]) {
    const pod = new THREE.CylinderGeometry(0.9, 0.9, 10, 12); pod.rotateX(Math.PI / 2); pod.translate(4.2 * sx, -0.6, 11); ship.add(new THREE.Mesh(pod, hullMat));
  }
  const nozzles = [[0, 0.3], [2.4, -0.4], [-2.4, -0.4], [4.2, -0.6], [-4.2, -0.6]];
  for (const [x, y] of nozzles) {
    const n = new THREE.CylinderGeometry(0.8, 1.0, 1.2, 16, 1, true); n.rotateX(Math.PI / 2); n.translate(x, y, 16.6); ship.add(new THREE.Mesh(n, darkMat));
    const gl = new THREE.Mesh(new THREE.CircleGeometry(0.78, 20), engineMat(ENGINE_COLOR, 7)); gl.position.set(x, y, 17.1); ship.add(gl);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.85, 6, 16, 1, true), flameMat); fl.rotation.x = -Math.PI / 2; fl.position.set(x, y, 20.1); fl.userData.flame = true; ship.add(fl);
  }
  return ship;
}

// bolts pool
const boltGeo = new THREE.CapsuleGeometry(0.1, 4, 4, 8); boltGeo.rotateX(Math.PI / 2);
const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.32, 0.08).multiplyScalar(9) });
const bolts = [];
for (let i = 0; i < 60; i++) { const b = new THREE.Mesh(boltGeo, boltMat); b.visible = false; b.userData = { vel: new THREE.Vector3(), life: 0 }; scene.add(b); bolts.push(b); }
let boltIdx = 0;
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
function fire(ship, gunLocal) {
  const b = bolts[boltIdx++ % bolts.length];
  ship.localToWorld(b.position.copy(gunLocal));
  ship.getWorldQuaternion(b.quaternion);
  b.userData.vel.set(0, 0, -260).applyQuaternion(b.quaternion);
  b.userData.life = 1.6; b.visible = true;
  Sound.pew(clamp(1 - camera.position.distanceTo(b.position) / 200, 0, 1));
}

// hero flyby squadron
const heroShips = [];
for (let i = 0; i < 3; i++) { const s = makeLancer(); s.scale.setScalar(1.2); scene.add(s); heroShips.push({ s, off: i * 2.3, lane: i }); }
const heroFrigate = makeHalcyon(); heroFrigate.scale.setScalar(2.2); scene.add(heroFrigate);

// fleet formation
const FLEET_POS = new THREE.Vector3(-160, 0, -620);
const fleet = new THREE.Group(); fleet.position.copy(FLEET_POS); scene.add(fleet);
const flagship = makeHalcyon(); flagship.scale.setScalar(1.6); fleet.add(flagship);
const wing = [];
const slots = [[-14, 4, -8], [14, 4, -8], [-24, -3, 2], [24, -3, 2], [-8, -9, 10], [8, -9, 10]];
for (const [x, y, z] of slots) { const s = makeLancer(); s.position.set(x, y, z); s.userData.base = new THREE.Vector3(x, y, z); s.userData.ph = Math.random() * 10; s.userData.next = rand(1, 4); fleet.add(s); wing.push(s); }
fleet.rotation.y = -0.65;

// ---------- Emberblade ----------
const BLADE_POS = new THREE.Vector3(0, -4.5, -905);
const bladeRig = new THREE.Group(); bladeRig.position.copy(BLADE_POS); scene.add(bladeRig);
const blade = new THREE.Group(); bladeRig.add(blade);
const hiltProfile = [[0, -3.6], [0.36, -3.6], [0.4, -3.4], [0.32, -3.2], [0.34, -2.2], [0.3, -2.1], [0.34, -1.2], [0.3, -1.1], [0.36, -0.5], [0.46, -0.3], [0.46, 0], [0.22, 0.06], [0, 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
const hiltMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc6, metalness: 1, roughness: 0.22 });
blade.add(new THREE.Mesh(new THREE.LatheGeometry(hiltProfile, 48), hiltMat));
for (let i = 0; i < 7; i++) { const grip = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.035, 6, 32), darkMat); grip.rotation.x = Math.PI / 2; grip.position.y = -2.1 + i * 0.13; blade.add(grip); }
const gem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), engineMat(new THREE.Color(1, 0.5, 0.2), 3)); gem.position.set(0.38, -0.8, 0); blade.add(gem);
const beam = new THREE.Group(); beam.position.y = 0.05; blade.add(beam);
const BLADE_LEN = 10;
const coreG = new THREE.CylinderGeometry(0.075, 0.09, BLADE_LEN, 16, 1); coreG.translate(0, BLADE_LEN / 2, 0);
const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 4) });
beam.add(new THREE.Mesh(coreG, coreMat));
const tipG = new THREE.SphereGeometry(0.075, 16, 8); tipG.translate(0, BLADE_LEN, 0); beam.add(new THREE.Mesh(tipG, coreMat));
const glowG = new THREE.CylinderGeometry(0.3, 0.34, BLADE_LEN + 0.5, 32, 1, true); glowG.translate(0, BLADE_LEN / 2, 0);
const glowMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uColor: { value: new THREE.Color('#ff8a2a') }, uI: { value: 1 }, uTime: { value: 0 }, uFade: { value: 1 } },
  vertexShader: `varying vec3 vN; varying vec3 vW; varying float vY; void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; vY = uv.y; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform vec3 uColor; uniform float uI; uniform float uTime; uniform float uFade; varying vec3 vN; varying vec3 vW; varying float vY;
    void main(){ vec3 V = normalize(cameraPosition - vW); float f = abs(dot(normalize(vN), V)); float g = pow(f, 2.5);
      float end = smoothstep(0.0, 0.03, vY) * smoothstep(1.0, 0.96, vY);
      float ripple = 0.9 + 0.1*sin(vY*80.0 - uTime*40.0);
      gl_FragColor = vec4(uColor * g * 2.0 * uI * end * ripple * uFade, 1.0); }`,
});
beam.add(new THREE.Mesh(glowG, glowMat));
const bladeLight = new THREE.PointLight(0xff8a2a, 0, 30, 1.6); bladeLight.position.y = 4; beam.add(bladeLight);
// motion trail ghosts
const ghosts = [];
for (let i = 0; i < 7; i++) {
  const m = glowMat.clone(); m.uniforms = THREE.UniformsUtils.clone(glowMat.uniforms); m.uniforms.uFade.value = 0.32 * (1 - i / 7);
  const gm = new THREE.Mesh(glowG, m); gm.visible = false; bladeRig.add(gm); ghosts.push(gm);
}
const bladeState = { on: false, ext: 0, target: new THREE.Euler(0, 0, -0.35), cur: new THREE.Euler(0, 0, -0.35), vel: new THREE.Vector2(), hist: [] };
function setBladeColor(hex) {
  const c = new THREE.Color(hex);
  glowMat.uniforms.uColor.value.copy(c); ghosts.forEach((g) => g.material.uniforms.uColor.value.copy(c));
  bladeLight.color.copy(c); gem.material.color.copy(c).multiplyScalar(3);
}
function toggleBlade(force) {
  bladeState.on = force ?? !bladeState.on;
  document.getElementById('ignite').textContent = bladeState.on ? 'Retract' : 'Ignite';
  Sound.blade(bladeState.on);
}

// ---------- the Drift (shake-reactive asteroids) ----------
const DRIFT_POS = new THREE.Vector3(110, 0, -1180);
const BOX = new THREE.Vector3(34, 20, 14);
const drift = new THREE.Group(); drift.position.copy(DRIFT_POS); scene.add(drift);
function rockGeometry() {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position, v = new THREE.Vector3();
  const n3 = (x, y, z) => Math.sin(x * 1.7 + Math.sin(y * 2.3)) * Math.cos(z * 1.9 + Math.sin(x * 1.1)) ;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const d = 1 + 0.22 * n3(v.x * 2, v.y * 2, v.z * 2) + 0.08 * n3(v.x * 6, v.y * 6, v.z * 6) + 0.03 * n3(v.x * 13, v.y * 13, v.z * 13);
    v.multiplyScalar(d); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const ROCKS = isMobile ? 70 : 130;
const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0.05, flatShading: true });
const rocks = new THREE.InstancedMesh(rockGeometry(), rockMat, ROCKS);
rocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
drift.add(rocks);
const R = [];
{
  const c = new THREE.Color();
  for (let i = 0; i < ROCKS; i++) {
    const r = Math.pow(Math.random(), 2.2) * 2.4 + 0.35;
    R.push({
      p: new THREE.Vector3(rand(-BOX.x, BOX.x), rand(-BOX.y, BOX.y), rand(-BOX.z, BOX.z)),
      v: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)),
      q: new THREE.Quaternion().random(), w: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.6),
      r, s: new THREE.Vector3(r * rand(0.8, 1.25), r * rand(0.65, 1), r * rand(0.8, 1.2)),
    });
    const t = Math.random(); c.setRGB(0.32 + t * 0.12, 0.29 + t * 0.09, 0.27 + t * 0.06); if (Math.random() < 0.15) c.setRGB(0.42, 0.28, 0.2);
    rocks.setColorAt(i, c);
  }
}
// glowing crystal shards inside some rocks for drama
const shardMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.9, 1.0).multiplyScalar(4) });
const shards = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.35, 0), shardMat, 16); drift.add(shards);
const shockwaves = [];
const swMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  uniforms: { uA: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform float uA; varying vec2 vUv; void main(){ float d = length(vUv-0.5)*2.0; float ring = smoothstep(0.8,0.97,d)*smoothstep(1.0,0.97,d); gl_FragColor = vec4(vec3(0.5,0.85,1.0)*ring*uA*3.0, 1.0); }`,
});
function shockwave(localPoint) {
  for (const r of R) {
    tmpV.subVectors(r.p, localPoint); const d = Math.max(tmpV.length(), 1);
    r.v.addScaledVector(tmpV.normalize(), 260 / (d * d + 30) * 6 / Math.sqrt(r.r));
    r.w.add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2)));
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), swMat.clone()); m.position.copy(localPoint); drift.add(m);
  m.lookAt(drift.worldToLocal(camera.position.clone()));
  shockwaves.push({ m, t: 0 });
  Shake.kick(0.6);
  Sound.boom();
}
const dummy = new THREE.Object3D();
function stepDrift(dt, impulse, gravity) {
  const sub = 2, h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const r of R) {
      r.v.addScaledVector(impulse, 1 / sub / Math.sqrt(r.r));
      r.v.addScaledVector(gravity, h);
      r.v.multiplyScalar(1 - 0.12 * h);
      r.p.addScaledVector(r.v, h);
      for (const ax of ['x', 'y', 'z']) {
        const lim = BOX[ax] - r.r * 0.8;
        if (r.p[ax] > lim) { r.p[ax] = lim; if (r.v[ax] > 0) { r.v[ax] *= -0.55; r.w.multiplyScalar(0.9).addScalar(r.v.length() * 0.05); } }
        if (r.p[ax] < -lim) { r.p[ax] = -lim; if (r.v[ax] < 0) { r.v[ax] *= -0.55; } }
      }
    }
    for (let i = 0; i < R.length; i++) {
      const a = R[i];
      for (let j = i + 1; j < R.length; j++) {
        const b = R[j];
        const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z;
        const min = (a.r + b.r) * 0.85, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, ov = (min - d) * 0.5;
          const ma = a.r ** 3, mb = b.r ** 3, ta = mb / (ma + mb), tb = ma / (ma + mb);
          a.p.x -= nx * ov * ta * 2; a.p.y -= ny * ov * ta * 2; a.p.z -= nz * ov * ta * 2;
          b.p.x += nx * ov * tb * 2; b.p.y += ny * ov * tb * 2; b.p.z += nz * ov * tb * 2;
          const rv = (b.v.x - a.v.x) * nx + (b.v.y - a.v.y) * ny + (b.v.z - a.v.z) * nz;
          if (rv < 0) {
            const j2 = -(1.6) * rv;
            a.v.x -= nx * j2 * ta; a.v.y -= ny * j2 * ta; a.v.z -= nz * j2 * ta;
            b.v.x += nx * j2 * tb; b.v.y += ny * j2 * tb; b.v.z += nz * j2 * tb;
            if (-rv > 9) Sound.knock(clamp(-rv / 40, 0, 1));
          }
        }
      }
    }
  }
  for (let i = 0; i < R.length; i++) {
    const r = R[i];
    const wl = r.w.length();
    if (wl > 0.0001) { tmpQ.setFromAxisAngle(tmpV.copy(r.w).divideScalar(wl), wl * dt); r.q.premultiply(tmpQ); }
    r.w.multiplyScalar(1 - 0.2 * dt);
    dummy.position.copy(r.p); dummy.quaternion.copy(r.q); dummy.scale.copy(r.s); dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    if (i < 16) { dummy.scale.setScalar(r.r * 0.9); dummy.position.addScaledVector(tmpV.set(0, 1, 0).applyQuaternion(r.q), r.r * 0.75); dummy.updateMatrix(); shards.setMatrixAt(i, dummy.matrix); }
  }
  rocks.instanceMatrix.needsUpdate = true; shards.instanceMatrix.needsUpdate = true;
}

// ---------- post processing ----------
const composer = new EffectComposer(renderer);
composer.setPixelRatio(DPR);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.9, 0.55, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const cinema = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uCA: { value: 0.004 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uCA; uniform float uFlash; uniform vec2 uRes; varying vec2 vUv;
    void main(){ vec2 c = vUv - 0.5; float r = length(c); vec2 off = c * uCA * (0.5 + r);
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      float g = fract(sin(dot(floor(vUv*uRes) + fract(uTime)*100.0, vec2(12.9898,78.233))) * 43758.5453);
      col += (g - 0.5) * 0.04;
      col *= mix(1.0, smoothstep(1.1, 0.3, r), 0.85);
      col = mix(col, vec3(1.0), uFlash);
      gl_FragColor = vec4(col, 1.0); }`,
});
composer.addPass(cinema);

// ---------- camera path ----------
const KEYS = [
  { p: [0, 2, 40], l: [0, 0, -40], off: 0, fov: 50 },
  { p: [55, 12, -150], l: PLANET_POS.toArray(), off: 0.2, fov: 45 },
  { p: [-118, 14, -566], l: [FLEET_POS.x, FLEET_POS.y, FLEET_POS.z], off: 0.2, fov: 50 },
  { p: [0, 1.5, -887], l: [0, 1.0, -905], off: 0.18, fov: 50 },
  { p: [DRIFT_POS.x, 2, DRIFT_POS.z + 52], l: DRIFT_POS.toArray(), off: 0.16, fov: 50 },
  { p: [40, 30, -1050], l: [160, -10, -1500], off: 0, fov: 55 },
].map((k) => ({ p: new THREE.Vector3(...k.p), l: new THREE.Vector3(...k.l), off: k.off, fov: k.fov }));

const sections = [...document.querySelectorAll('[data-scene]')];
let anchors = [];
function measure() {
  const max = document.documentElement.scrollHeight - innerHeight;
  anchors = sections.map((s) => clamp(s.offsetTop + s.offsetHeight / 2 - innerHeight / 2, 0, max));
  anchors[0] = 0; anchors[anchors.length - 1] = max;
}
function sceneT() {
  if (PAGE === '404') return 4;
  const y = scrollY;
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y <= anchors[i + 1]) return i + clamp((y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]), 0, 1);
  }
  return anchors.length - 1;
}
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), curLook = new THREE.Vector3(0, 0, -40);
let viewOff = 0;
function updateCamera(t, dt) {
  const i = Math.floor(t), f = smooth(t - i);
  const a = KEYS[Math.min(i, KEYS.length - 1)], b = KEYS[Math.min(i + 1, KEYS.length - 1)];
  camPos.lerpVectors(a.p, b.p, f);
  // arc between scenes so the trip feels like flight
  camPos.y += Math.sin(f * Math.PI) * 25 * (i < KEYS.length - 1 ? 1 : 0);
  camLook.lerpVectors(a.l, b.l, f);
  const k = SNAP ? 1 : 1 - Math.pow(0.0015, dt);
  camera.position.lerp(camPos, k);
  curLook.lerp(camLook, k);
  // idle drift + pointer parallax
  const tt = clock.elapsedTime;
  camera.position.x += Math.sin(tt * 0.21) * 0.25 + pointer.sx * 1.2;
  camera.position.y += Math.cos(tt * 0.17) * 0.2 + pointer.sy * 0.8;
  camera.lookAt(curLook);
  const sh = Shake.camera;
  camera.rotation.z += sh.z; camera.rotation.x += sh.x; camera.rotation.y += sh.y;
  const fov = lerp(a.fov, b.fov, f) + hyper.stretch * 0.018;
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; }
  const off = PAGE === '404' ? 0 : lerp(a.off, b.off, f);
  viewOff = lerp(viewOff, off, k);
  // desktop: push the subject right of the text column; phone: push it above the text card
  if (isMobile) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * viewOff * 1.3, innerWidth, innerHeight);
  else camera.setViewOffset(innerWidth, innerHeight, -innerWidth * viewOff, 0, innerWidth, innerHeight);
  camera.updateProjectionMatrix();
}

// ---------- input ----------
const pointer = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, down: false };
addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = -(e.clientY / innerHeight) * 2 + 1;
});
const raycaster = new THREE.Raycaster();
canvas.addEventListener('pointerdown', (e) => { onSceneTap(e.clientX, e.clientY); });
// cards sit above the canvas; taps on empty section space should hit the scene too
document.querySelector('main').addEventListener('pointerdown', (e) => {
  if (e.target.closest('.card, a, button, input, form')) return;
  onSceneTap(e.clientX, e.clientY);
});
function onSceneTap(x, y) {
  const ndc = new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const t = currentT;
  if (Math.abs(t - 3) < 0.35) { toggleBlade(); return; }
  if (Math.abs(t - 4) < 0.4) {
    // intersect the field's mid plane facing camera
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), DRIFT_POS);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(plane, hit)) shockwave(drift.worldToLocal(hit));
  }
}

// ---------- hyperspace control ----------
const flashEl = document.getElementById('flash');
let jump = null; // {t, dur}
function hyperJump(dur = 3.2) {
  if (reduceMotion) return;
  jump = { t: 0, dur };
  document.body.classList.add('cinema');
  Sound.jump(dur);
}
function updateHyper(dt, scrollVel) {
  let stretchTarget = clamp(Math.abs(scrollVel) * 0.06, 0, 140), opTarget = clamp(Math.abs(scrollVel) / 900, 0, 0.8), speed = clamp(Math.abs(scrollVel) * 0.5, 0, 900);
  if (jump) {
    jump.t += dt;
    const u = jump.t / jump.dur;
    const ramp = smooth(clamp(u / 0.25, 0, 1)), out = 1 - smooth(clamp((u - 0.78) / 0.22, 0, 1));
    const e = ramp * out;
    stretchTarget = Math.max(stretchTarget, 900 * e * e); opTarget = Math.max(opTarget, 0.75 * e);
    speed = Math.max(speed, 2600 * e);
    Shake.rumble(0.004 * e);
    cinema.uniforms.uCA.value = 0.004 + 0.03 * e;
    const fl = u > 0.76 && u < 0.92 ? Math.sin((u - 0.76) / 0.16 * Math.PI) : 0;
    cinema.uniforms.uFlash.value = fl * 0.85;
    if (u >= 1) { jump = null; document.body.classList.remove('cinema'); cinema.uniforms.uCA.value = 0.004; cinema.uniforms.uFlash.value = 0; }
  }
  hyper.stretch = lerp(hyper.stretch, stretchTarget, 1 - Math.pow(0.001, dt));
  hyper.opacity = lerp(hyper.opacity, opTarget, 1 - Math.pow(0.001, dt));
  hyper.travel += speed * dt;
  hyper.m.uniforms.uStretch.value = hyper.stretch;
  hyper.m.uniforms.uOpacity.value = hyper.opacity;
  hyper.m.uniforms.uTravel.value = hyper.travel;
  hyper.lines.visible = hyper.opacity > 0.01;
}

// ---------- loop ----------
const clock = new THREE.Timer(); clock.connect?.(document);
let currentT = 0, lastScroll = scrollY, scrollVel = 0;
measure();
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; cinema.uniforms.uRes.value.set(innerWidth, innerHeight); measure();
});

function frame() {
  clock.update(); const dt = Math.min(clock.getDelta(), 1 / 20);
  const time = clock.getElapsed(); clock.elapsedTime = time;
  // scroll velocity (px/s)
  const sv = (scrollY - lastScroll) / Math.max(dt, 1e-3); lastScroll = scrollY;
  scrollVel = lerp(scrollVel, sv, 0.2);
  currentT = SNAP ? sceneT() : lerp(currentT, sceneT(), 1 - Math.pow(0.02, dt));

  pointer.sx = lerp(pointer.sx, pointer.x, 0.05); pointer.sy = lerp(pointer.sy, pointer.y, 0.05);
  Shake.update(dt);
  updateHyper(dt, scrollVel);
  updateCamera(currentT, dt);
  sky.position.copy(camera.position);

  for (const m of [nebulaMat, planetMat, sunMat, flameMat, glowMat]) if (m.uniforms.uTime) m.uniforms.uTime.value = time;
  starLayers.forEach((s) => (s.material.uniforms.uTime.value = time));
  cinema.uniforms.uTime.value = time;
  sun.lookAt(camera.position);

  planet.rotation.y = time * 0.01;
  moon.position.set(PLANET_POS.x + Math.cos(time * 0.05) * 160, PLANET_POS.y + 20 + Math.sin(time * 0.05) * 18, PLANET_POS.z + Math.sin(time * 0.05) * 160);

  // hero flyby: lancers swoop through frame in a loop
  heroShips.forEach(({ s, off, lane }) => {
    const u = ((time * 0.09 + off * 0.11) % 1);
    const x = lerp(-140, 140, u) + lane * 6, z = -60 - lane * 18 + Math.sin(u * Math.PI) * 30, y = -6 + lane * 7 + Math.sin(u * Math.PI * 2) * 4;
    s.position.set(x, y, z);
    s.rotation.set(0, -Math.PI / 2, Math.sin(u * Math.PI * 2) * 0.5 - 0.15);
    if (Math.random() < dt * 0.6 && currentT < 0.6) fire(s, s.userData.guns[Math.random() < .5 ? 0 : 1]);
  });
  heroFrigate.position.set(-80 + Math.sin(time * 0.02) * 40 + time * 0.8 % 200, 18, -190);
  heroFrigate.rotation.set(0.05, -Math.PI / 2 + 0.25, 0.04);

  // fleet
  fleet.position.y = FLEET_POS.y + Math.sin(time * 0.4) * 1.2;
  fleet.position.z = FLEET_POS.z + Math.sin(time * 0.1) * 6;
  flagship.rotation.z = Math.sin(time * 0.3) * 0.03;
  wing.forEach((s) => {
    const b = s.userData.base, ph = s.userData.ph;
    s.position.set(b.x + Math.sin(time * 0.7 + ph) * 1.2, b.y + Math.sin(time * 1.1 + ph) * 0.8, b.z + Math.sin(time * 0.5 + ph) * 1.5);
    s.rotation.z = Math.sin(time * 0.7 + ph) * 0.25;
    s.userData.next -= dt;
    if (s.userData.next < 0 && Math.abs(currentT - 2) < 0.6) { fire(s, s.userData.guns[0]); fire(s, s.userData.guns[1]); s.userData.next = rand(1.2, 3.5); }
  });
  scene.traverse((o) => { if (o.userData.spin) o.rotation.z += dt * 0.15; if (o.userData.flame) o.scale.y = 0.85 + Math.random() * 0.3; });

  // bolts
  for (const b of bolts) if (b.visible) { b.position.addScaledVector(b.userData.vel, dt); b.userData.life -= dt; if (b.userData.life <= 0) b.visible = false; }

  // blade
  bladeState.ext = lerp(bladeState.ext, bladeState.on ? 1 : 0, 1 - Math.pow(bladeState.on ? 0.0005 : 0.002, dt));
  beam.scale.set(1, Math.max(bladeState.ext, 0.0001), 1);
  beam.visible = bladeState.ext > 0.002;
  const flick = 0.92 + Math.random() * 0.08 + Math.sin(time * 33) * 0.02;
  glowMat.uniforms.uI.value = flick;
  bladeLight.intensity = bladeState.ext * 60 * flick;
  const near = Math.abs(currentT - 3) < 0.6;
  const tx = near ? pointer.y * 0.55 : 0, tz = near ? -0.35 - pointer.x * 1.1 : -0.35;
  const prevZ = bladeState.cur.z, prevX = bladeState.cur.x;
  bladeState.vel.x += ((tx - bladeState.cur.x) * 60 - bladeState.vel.x * 10) * dt;
  bladeState.vel.y += ((tz - bladeState.cur.z) * 60 - bladeState.vel.y * 10) * dt;
  bladeState.cur.x += bladeState.vel.x * dt; bladeState.cur.z += bladeState.vel.y * dt;
  blade.rotation.set(bladeState.cur.x + Math.sin(time * 0.8) * 0.03, time * 0.25, bladeState.cur.z + Math.sin(time * 0.6) * 0.03);
  const swing = Math.hypot(bladeState.cur.z - prevZ, bladeState.cur.x - prevX) / Math.max(dt, 1e-3);
  Sound.swing(swing * bladeState.ext);
  bladeState.hist.unshift(blade.quaternion.clone()); bladeState.hist.length = Math.min(bladeState.hist.length, 16);
  ghosts.forEach((g, i) => {
    const q = bladeState.hist[(i + 1) * 2]; g.visible = !!q && bladeState.ext > 0.5 && swing > 0.6;
    if (q) { g.quaternion.copy(q); g.position.set(0, 0.05, 0).applyQuaternion(q); g.scale.set(1, bladeState.ext, 1); g.material.uniforms.uI.value = flick * clamp(swing / 4, 0, 1); }
  });

  // drift physics: shaking the window or phone pushes the rocks
  const imp = Shake.impulse; // world-space velocity change this frame
  const grav = Shake.gravity;
  stepDrift(dt, imp, grav);
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i]; s.t += dt; const sc = 2 + s.t * 70; s.m.scale.set(sc, sc, sc); s.m.material.uniforms.uA.value = Math.max(0, 1 - s.t / 0.8);
    if (s.t > 0.8) { drift.remove(s.m); s.m.material.dispose(); shockwaves.splice(i, 1); }
  }
  Shake.consume();

  composer.render(dt);
  requestAnimationFrame(frame);
}

// ---------- UI wiring ----------
function initUI() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); countUp(e.target); } }), { threshold: 0.25 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  function countUp(root) {
    root.querySelectorAll('[data-count]').forEach((b) => {
      if (b.dataset.done) return; b.dataset.done = 1; const to = +b.dataset.count; let n = 0;
      const id = setInterval(() => { n++; b.textContent = n; if (n >= to) clearInterval(id); }, 900 / to);
    });
  }
  document.getElementById('jump')?.addEventListener('click', () => hyperJump());
  document.querySelectorAll('a[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'); const el = document.querySelector(id); if (!el) return;
    e.preventDefault(); hyperJump(2.2);
    setTimeout(() => el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }), 350);
  }));
  document.querySelectorAll('.swatch').forEach((s) => s.addEventListener('click', () => {
    document.querySelectorAll('.swatch').forEach((x) => x.classList.toggle('on', x === s)); setBladeColor(s.dataset.color); if (!bladeState.on) toggleBlade(true);
  }));
  document.getElementById('ignite')?.addEventListener('click', () => toggleBlade());
  const snd = document.getElementById('sound');
  snd?.addEventListener('click', () => { const on = Sound.toggle(); snd.setAttribute('aria-pressed', on); snd.querySelector('.label').textContent = on ? 'Sound on' : 'Sound off'; });
  const mBtn = document.getElementById('motion'), mState = document.getElementById('motion-state');
  if (mBtn && Shake.needsPermission()) {
    mBtn.hidden = false;
    mBtn.addEventListener('click', async () => { const ok = await Shake.requestMotion(); mState.textContent = ok ? 'Motion on. Tilt and shake your phone.' : 'Motion was not allowed. You can still tap to fire shockwaves.'; mBtn.hidden = ok; });
  } else if (mState && isMobile) { Shake.requestMotion(); mState.textContent = 'Tilt and shake your phone.'; }
  const form = document.getElementById('signup');
  form?.addEventListener('submit', (e) => { e.preventDefault(); document.getElementById('signup-msg').textContent = 'Signal received. Watch the sky, Warden.'; form.reset(); hyperJump(2.4); });
  // nav highlight
  const links = [...document.querySelectorAll('.nav nav a')];
  setInterval(() => { const i = Math.round(currentT); links.forEach((l, k) => l.classList.toggle('active', k + 1 === i)); }, 300);
}

// ---------- boot ----------
initUI();
Shake.init();
document.body.classList.add('intro');
requestAnimationFrame(frame);
const introDelay = reduceMotion || SKIP || PAGE === '404' ? 0 : 2600;
setTimeout(() => {
  if (PAGE !== '404' && !SKIP) hyperJump(3.4);
  setTimeout(() => {
    document.body.classList.add('ready'); document.body.classList.remove('intro');
    document.querySelectorAll('.hero .reveal, .lost .reveal').forEach((el) => el.classList.add('in'));
  }, PAGE === '404' || SKIP ? 100 : 2700);
}, introDelay);
if (PAGE === '404') { document.getElementById('intro')?.remove(); }

// handy for debugging and screenshots
window.__saga = { hyperJump, toggleBlade, shockwave: () => shockwave(new THREE.Vector3()), Shake };
