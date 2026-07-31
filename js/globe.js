// Discovery Daily 365 — hero Earth
// Dot the navigator lives in js/dot.js (its own full-page canvas so it can
// follow you down the whole site).
import * as THREE from 'three';
import { CAM, earthAnchor } from './stage.js';

const canvas = document.getElementById('globe');
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  canvas.style.display = 'none';          // no WebGL: keep the gradient backdrop
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 100);
camera.position.set(0, CAM.y, CAM.z);

/* ---------- lights: sun + cool fill, dramatic terminator ---------- */
const sun = new THREE.DirectionalLight(0xfff3dd, 2.6);
sun.position.set(-4, 1.5, 3);
scene.add(sun);
scene.add(new THREE.AmbientLight(0x223a55, 0.85));
const rim = new THREE.DirectionalLight(0x3fa0a0, 0.7);
rim.position.set(4, -1, -3);
scene.add(rim);

/* ---------- textures (NASA Blue Marble set shipped with three.js) ---------- */
const TEX = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r160/examples/textures/planets/';
const loader = new THREE.TextureLoader();
loader.setCrossOrigin('anonymous');
const t = (f) => loader.load(TEX + f);
const dayMap = t('earth_atmos_2048.jpg');
dayMap.colorSpace = THREE.SRGBColorSpace;

/* ---------- the Earth ---------- */
const world = new THREE.Group();          // user-draggable
scene.add(world);

const earth = new THREE.Mesh(
  new THREE.SphereGeometry(1.7, 96, 96),
  new THREE.MeshPhongMaterial({
    map: dayMap,
    normalMap: t('earth_normal_2048.jpg'),
    normalScale: new THREE.Vector2(0.85, 0.85),
    specularMap: t('earth_specular_2048.jpg'),
    specular: new THREE.Color(0x2f4a63),
    shininess: 14,
  })
);
earth.rotation.y = 3.9;                   // start on the Pacific / PH side
world.add(earth);

const clouds = new THREE.Mesh(
  new THREE.SphereGeometry(1.716, 96, 96),
  new THREE.MeshLambertMaterial({
    map: t('earth_clouds_1024.png'),
    transparent: true, opacity: 0.55, depthWrite: false,
  })
);
world.add(clouds);

/* ---------- atmosphere glow (backface fresnel) ---------- */
const atmo = new THREE.Mesh(
  new THREE.SphereGeometry(1.78, 64, 64),
  new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vN;
      void main(){ vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vN;
      void main(){
        float glow = pow(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 3.0);
        gl_FragColor = vec4(0.35, 0.65, 0.85, 1.0) * glow * 1.6; }`,
  })
);
world.add(atmo);

/* ---------- stars ---------- */
{
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(28 + Math.random() * 22);
    pos.set([v.x, v.y, v.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({
    color: 0xcfe4f5, size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.85 })));
}

/* ---------- interaction: drag to spin ---------- */
let dragging = false, px = 0, py = 0, vel = 0, tiltVel = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; });
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', (e) => {
  if (!dragging) return;
  vel = (e.clientX - px) * 0.004;
  tiltVel = (e.clientY - py) * 0.002;
  px = e.clientX; py = e.clientY;
});

/* ---------- layout ---------- */
function layout() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;                   // stylesheet not applied yet
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const a = earthAnchor(w, h);
  world.position.set(a.x, a.y, 0);
  world.scale.setScalar(a.scale);
}
addEventListener('resize', layout);
new ResizeObserver(layout).observe(canvas);
layout();

/* ---------- pause when the hero is off-screen ---------- */
let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.02 })
  .observe(canvas);

/* ---------- animate ---------- */
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!visible) return;

  const auto = prefersReduced ? 0 : 0.035;
  earth.rotation.y  += (auto + vel) * dt * 9;
  clouds.rotation.y += (auto * 1.25 + vel) * dt * 9;
  world.rotation.x = THREE.MathUtils.clamp(world.rotation.x + tiltVel * dt * 9, -0.5, 0.5);
  vel *= 0.94; tiltVel *= 0.94;

  renderer.render(scene, camera);
});
