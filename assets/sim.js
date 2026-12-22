/* ========================================================================
   FLY PHOENIX — RC simulator rebuilt from zero, modelled on PicaSim.
   ----------------------------------------------------------------------
   Signature PicaSim behaviour recreated here:
   · fixed PILOT-STATION camera (you stand in one spot and watch the
     model fly away), with a telephoto ZOOM picture-in-picture top-left
   · twin virtual Mode-2 transmitter sticks (left: throttle + rudder,
     right: elevator + aileron), top-centre yellow telemetry readout,
     circular pause button top-right
   · per-surface style aerodynamics using lift/drag curves in the same
     spirit (and same numbers) as PicaSim's SystemData/Aerofoils XMLs:
     Clark-Y trainer wing, RG15 glider wing, NACA 0009/0015 symmetric
     aerobatic wing — attached flow, stall break, ground effect,
     pitch/roll/yaw stability, prop-wash over the tail
   · sceneries mirroring PicaSim's panoramas: indoor sports hall (like
     its Litermonthalle), flatland meadow with thermals, and a soarable
     slope ridge with ridge lift when the wind blows into the hill
   · hand-launch gliders, ground take-off powered models, gamepad and
     keyboard/transmitter-stick input, procedural engine/wind audio
   ======================================================================== */
import * as THREE from 'three';

const $ = id => document.getElementById(id);
const canvas = $('simCanvas');
if (!canvas) throw new Error('simCanvas missing');
const stage = $('simStage');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clamp01 = v => clamp(v, 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const D2R = Math.PI / 180;
const G = 9.81, RHO = 1.225;
function smoothstep(t) { t = clamp01(t); return t * t * (3 - 2 * t); }
function seededRand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---------------- aerofoil data (from PicaSim's aerofoil XMLs) ---------------- */
const FOILS = {
  clarky:  { CL0: 0.44, CLperDeg: 0.10, posAtt: 8.5, posRange: 8.0, negAtt: -5.5, negRange: -8.0, CDfly: 0.010, CDstall: 1.7 },
  rg15:    { CL0: 0.20, CLperDeg: 0.10, posAtt: 8.0, posRange: 10.0, negAtt: -6.5, negRange: -8.0, CDfly: 0.010, CDstall: 1.7 },
  naca0009:{ CL0: 0.00, CLperDeg: 0.11, posAtt: 8.5, posRange: 11.5, negAtt: -8.5, negRange: -11.5, CDfly: 0.006, CDstall: 1.7 },
  naca0015:{ CL0: 0.00, CLperDeg: 0.11, posAtt: 9.0, posRange: 14.0, negAtt: -9.0, negRange: -14.0, CDfly: 0.009, CDstall: 1.7 }
};
function foilCLCD(aoaDeg, f) {
  let CL, CD = f.CDfly;
  if (aoaDeg >= 0) {
    if (aoaDeg <= f.posAtt) CL = f.CL0 + f.CLperDeg * aoaDeg;
    else {
      const peak = f.CL0 + f.CLperDeg * f.posAtt;
      const t = clamp01((aoaDeg - f.posAtt) / f.posRange);
      CL = lerp(peak, peak * 0.35, t) - 0.012 * Math.max(0, aoaDeg - f.posAtt - f.posRange);
      CD += t * 0.55 + clamp01((aoaDeg - f.posAtt - f.posRange) / 18) * 0.7;
    }
  } else {
    if (aoaDeg >= f.negAtt) CL = f.CL0 + f.CLperDeg * aoaDeg;
    else {
      const peak = f.CL0 + f.CLperDeg * f.negAtt;
      const t = clamp01((f.negAtt - aoaDeg) / Math.abs(f.negRange));
      CL = lerp(peak, peak * 0.35, t) + 0.012 * Math.max(0, f.negAtt - Math.abs(f.negRange) - aoaDeg);
      CD += t * 0.55;
    }
  }
  // induced + profile drag rise with lift squared
  CD += 0.045 * CL * CL;
  return { CL: clamp(CL, -1.6, 1.7), CD: clamp(CD, 0.004, f.CDstall) };
}

/* ---------------- aircraft ----------------
   Forces use real metres/kg/newtons; the 3D model is drawn enlarged
   (visualScale) so it stays readable from the pilot station.          */
const MODELS = {
  v1: { name: 'Phoenix V1', sub: 'Indoor · foam trainer', spec: 'span 1.15 m · 5 N motor · 8 m/s cruise',
    mass: 0.5, span: 1.15, chord: 0.24, foil: 'clarky', incidence: 2, trimAoA: 3, thrustMax: 5, propD: 0.16, cruise: 8, rotate: 5.5,
    pitchAuth: 2.4, rollAuth: 8, yawAuth: 1.6, pitchStab: 0.40, rollStab: 1.6, yawStab: 4, dampP: 2.4, dampR: 2.4, dampY: 1.9, dihedral: 0.8, adverse: 0.5,
    thrustPitch: 0.4, color: 0xf3f4f6, accent: 0xdc2626, tail: 'std', flaps: false, gear: 'tri', wingY: 0.05, visualScale: 2.0, endurance: 6, taildrop: 0.8, desc: 'Feather-light indoor model for the hall. Gentle, floaty, and nearly stall-proof.' },
  v2: { name: 'Phoenix V2', sub: 'Outdoor · club trainer', spec: 'span 1.5 m · Clark-Y · 13 m/s cruise',
    mass: 1.6, span: 1.5, chord: 0.26, foil: 'clarky', incidence: 2, trimAoA: 2.2, thrustMax: 17, propD: 0.24, cruise: 13, rotate: 9,
    pitchAuth: 2.0, rollAuth: 6.5, yawAuth: 1.4, pitchStab: 0.38, rollStab: 2.3, yawStab: 4.5, dampP: 2.6, dampR: 2.3, dampY: 1.9, dihedral: 1.1, adverse: 0.7,
    thrustPitch: 0.7, color: 0xdc2626, accent: 0xf8fafc, tail: 'std', flaps: true, gear: 'tri', wingY: 0.10, visualScale: 1.9, endurance: 10, taildrop: 1.0, desc: 'The club trainer. Forgiving Clark-Y wing, tricycle gear, flaps for slow landings.' },
  v3: { name: 'Phoenix V3', sub: 'Prototype · sport', spec: 'span 1.4 m · RG15 · 17 m/s cruise',
    mass: 1.5, span: 1.42, chord: 0.22, foil: 'rg15', incidence: 1.5, trimAoA: 2.5, thrustMax: 21, propD: 0.23, cruise: 17, rotate: 11,
    pitchAuth: 3.0, rollAuth: 9, yawAuth: 1.9, pitchStab: 0.24, rollStab: 1.2, yawStab: 4, dampP: 2.0, dampR: 2.0, dampY: 1.7, dihedral: 0.6, adverse: 0.9,
    thrustPitch: 1.0, color: 0xf43f5e, accent: 0xf59e0b, tail: 'std', flaps: true, gear: 'tri', wingY: 0.02, visualScale: 1.9, endurance: 8, taildrop: 1.3, desc: 'Sleek prototype with a low-drag RG15 wing. Faster, sharper, less forgiving.' },
  glider: { name: 'Phoenix Alis', sub: 'Glider · RG15 · hand launch', spec: 'span 3.4 m · pure sailplane · 13 m/s glide',
    mass: 2.6, span: 3.4, chord: 0.30, foil: 'rg15', incidence: 2, trimAoA: 2.5, thrustMax: 0, propD: 0, cruise: 13, rotate: 0,
    pitchAuth: 1.7, rollAuth: 4.6, yawAuth: 1.1, pitchStab: 0.34, rollStab: 3.0, yawStab: 5, dampP: 5.2, dampR: 2.2, dampY: 1.8, dihedral: 1.4, adverse: 0.5,
    thrustPitch: 0, color: 0xf8fafc, accent: 0x2563eb, tail: 't', flaps: true, gear: 'mono', wingY: 0.06, visualScale: 1.55, endurance: 0, taildrop: 1.2, desc: 'Pure sailplane in the PicaSim Discus mould. Hand-launch it, then hunt ridge lift and thermals.' },
  aero: { name: 'Phoenix Extra', sub: 'Aerobatic · symmetric wing', spec: 'span 1.5 m · NACA 0015 · unlimited vertical',
    mass: 2.2, span: 1.5, chord: 0.30, foil: 'naca0015', incidence: 0, trimAoA: 1.5, thrustMax: 40, propD: 0.25, cruise: 16, rotate: 10,
    pitchAuth: 4.6, rollAuth: 12, yawAuth: 2.6, pitchStab: 0.08, rollStab: 0.5, yawStab: 2.5, dampP: 1.5, dampR: 1.7, dampY: 1.5, dihedral: 0.15, adverse: 1.2,
    thrustPitch: 1.4, color: 0xfacc15, accent: 0xdc2626, tail: 'std', flaps: false, gear: 'tri', wingY: -0.05, visualScale: 1.9, endurance: 7, taildrop: 0.6, desc: '3D aerobat with a symmetric foil. Loops, rolls and hovers — stability is your problem.' }
};
const RATES = [1.0, 0.65, 0.4];
const RATE_NAMES = ['High', 'Mid', 'Low'];

/* ---------------- terrain height ---------------- */
function slopeHeight(x, z) {
  let h;
  if (z <= -62) h = 22;
  else if (z >= 10) h = 0;
  else { const t = (z + 62) / 72; h = 22 * (1 - smoothstep(t)); }
  const amp = clamp((Math.abs(x) - 50) / 170, 0, 1) * 3.5 + clamp((z - 40) / 220, 0, 1) * 4;
  h += amp * (Math.sin(x * 0.02 + 1.7) * Math.cos(z * 0.017) + 0.5 * Math.sin(x * 0.005 - z * 0.011));
  const padD = Math.hypot(x, z + 67);
  if (padD < 16) h = lerp(22, h, smoothstep((padD - 7) / 9));
  return h;
}
function terrainHeight(x, z) { return placeKey === 'slope' ? slopeHeight(x, z) : 0; }

/* ---------------- renderer / scene ---------------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.05, 4000);
const pipCam = new THREE.PerspectiveCamera(18, 1, 0.05, 4000);

const sun = new THREE.DirectionalLight(0xffffff, 2.8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -70; sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
sun.shadow.camera.near = 5; sun.shadow.camera.far = 400;
sun.shadow.bias = -0.0004;
scene.add(sun); scene.add(sun.target);
scene.add(new THREE.HemisphereLight(0xbfd9ff, 0x51683c, 0.55));
const amb = new THREE.AmbientLight(0xffffff, 0.35); scene.add(amb);
const sunDir = new THREE.Vector3(-0.45, 0.75, -0.35).normalize();

const skyUniforms = {
  topColor: { value: new THREE.Color(0x2f6fb4) },
  horizonColor: { value: new THREE.Color(0xcfe6f7) },
  bottomColor: { value: new THREE.Color(0x8a7a5c) },
  sunDir: { value: sunDir },
  sunColor: { value: new THREE.Color(0xfff2d0) }
};
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(2600, 24, 14),
  new THREE.ShaderMaterial({
    uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform vec3 topColor, horizonColor, bottomColor, sunDir, sunColor;',
      'varying vec3 vDir;',
      'void main(){ float h = vDir.y;',
      ' vec3 col = h > 0.0 ? mix(horizonColor, topColor, pow(h, 0.55)) : mix(horizonColor, bottomColor, pow(-h, 0.6));',
      ' float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);',
      ' col += sunColor * (pow(s, 350.0) * 1.4 + pow(s, 8.0) * 0.12);',
      ' gl_FragColor = vec4(col, 1.0); }'
    ].join('\n')
  })
);
scene.add(skyDome);

/* ---------------- canvas texture helpers ---------------- */
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function grassTexture(repeat, base) {
  const t = canvasTexture(512, 512, (g, w, h) => {
    const rnd = seededRand(1234);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    // worn brown earth patches showing through the grass (as in PicaSim's Meadow photos)
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 16;
      g.fillStyle = 'rgba(122,102,70,' + (0.10 + rnd() * 0.22).toFixed(2) + ')';
      g.beginPath(); g.ellipse(x, y, r, r * 0.6, rnd() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * w, y = rnd() * h, l = 2 + rnd() * 4;
      g.strokeStyle = `rgba(${40 + rnd() * 70 | 0},${95 + rnd() * 70 | 0},${25 + rnd() * 35 | 0},${0.25 + rnd() * 0.4})`;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 2, y - l); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  return t;
}
function cloudTexture() {
  return canvasTexture(256, 128, (g, w, h) => {
    const rnd = seededRand(77);
    for (let i = 0; i < 26; i++) {
      const x = w * (0.15 + rnd() * 0.7), y = h * (0.35 + rnd() * 0.35), r = 14 + rnd() * 30;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  });
}

/* ---------------- clouds ---------------- */
const cloudGroup = new THREE.Group(); scene.add(cloudGroup);
{
  const tex = cloudTexture(); const rnd = seededRand(99);
  for (let i = 0; i < 22; i++) {
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.75, depthWrite: false, fog: false });
    const s = new THREE.Sprite(m);
    const a = rnd() * Math.PI * 2, r = 180 + rnd() * 650;
    s.position.set(Math.cos(a) * r, 130 + rnd() * 160, Math.sin(a) * r - 100);
    const sc = 140 + rnd() * 220; s.scale.set(sc, sc * 0.42, 1);
    cloudGroup.add(s);
  }
}

/* ---------------- scenery: indoor hall (after PicaSim's hall panorama) ---------------- */
function hallFloorTexture() {
  return canvasTexture(1024, 1024, (g, w, h) => {
    const rnd = seededRand(42);
    g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${140 + rnd() * 60 | 0},${145 + rnd() * 60 | 0},${150 + rnd() * 60 | 0},0.12)`; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
    // court lines: red centre line along the hall, circles, coloured arcs
    g.strokeStyle = '#b91c1c'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
    g.strokeStyle = '#166534'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * 0.2, 0); g.lineTo(w * 0.2, h); g.stroke();
    g.beginPath(); g.moveTo(w * 0.8, 0); g.lineTo(w * 0.8, h); g.stroke();
    const cols = ['#1d4ed8', '#eab308', '#111827', '#16a34a'];
    cols.forEach((c, i) => {
      g.strokeStyle = c; g.lineWidth = 4;
      g.beginPath(); g.arc(w * (0.3 + i * 0.13), h * 0.35, 80 + i * 22, 0.3, 3.6); g.stroke();
      g.beginPath(); g.arc(w * (0.75 - i * 0.1), h * 0.72, 95 + i * 18, 2.8, 6.1); g.stroke();
    });
    g.strokeStyle = '#111827'; g.lineWidth = 5;
    g.beginPath(); g.arc(w / 2, h * 0.5, 95, 0, 7); g.stroke();
    g.beginPath(); g.arc(w / 2, h * 0.18, 62, 0, 7); g.stroke();
    g.beginPath(); g.arc(w / 2, h * 0.84, 62, 0, 7); g.stroke();
    // transverse court lines across the width (red/green/blue stripes near each end, as in the hall photo)
    const trans = [[0.10, '#b91c1c'], [0.14, '#16a34a'], [0.20, '#1d4ed8'], [0.80, '#1d4ed8'], [0.86, '#16a34a'], [0.90, '#b91c1c'], [0.96, '#1d4ed8']];
    trans.forEach(([ty, c]) => { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h * ty); g.lineTo(w, h * ty); g.stroke(); });
    g.strokeStyle = '#111827'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, h * 0.30); g.lineTo(w, h * 0.30); g.stroke();
    g.beginPath(); g.moveTo(0, h * 0.70); g.lineTo(w, h * 0.70); g.stroke();
    g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
  });
}
function hallWallTexture(repX) {
  const t = canvasTexture(1024, 256, (g, w, h) => {
    const rnd = seededRand(7);
    // upper corrugated green wall with windows
    for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#2f5145' : '#27443a'; g.fillRect(x, 0, 16, 92); }
    // small dark high windows in the green wall
    for (let i = 0; i < 5; i++) { const x = 90 + i * 190; g.fillStyle = '#151a1c'; g.fillRect(x, 20, 52, 44); g.fillStyle = '#39443f'; g.fillRect(x, 20, 52, 4); g.fillRect(x, 40, 52, 3); }
    // red beam
    g.fillStyle = '#8e2430'; g.fillRect(0, 92, w, 17);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 92, w, 3);
    // lower wood panelling
    for (let x = 0; x < w; x += 42) {
      const sh = 195 + (rnd() * 30 | 0);
      g.fillStyle = `rgb(${sh},${sh - 32},${sh - 78})`; g.fillRect(x, 109, 42, h - 109);
      g.fillStyle = 'rgba(90,60,25,0.55)'; g.fillRect(x, 109, 2, h - 109);
    }
    g.fillStyle = 'rgba(70,45,20,0.35)'; g.fillRect(0, h - 9, w, 9);
  });
  if (repX) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(repX, 1); }
  return t;
}
function buildHall() {
  const grp = new THREE.Group();
  const W = 44, L = 70, H = 11;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ map: hallFloorTexture(), roughness: 0.35, metalness: 0.05 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; grp.add(floor);
  const wallMatFar = new THREE.MeshStandardMaterial({ map: hallWallTexture(0), roughness: 0.85 });
  const wallMatSide = new THREE.MeshStandardMaterial({ map: hallWallTexture(3), roughness: 0.85 });
  const mkWall = (w, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), mat); m.position.y = H / 2; m.receiveShadow = true; return m; };
  const far = mkWall(W, wallMatFar); far.position.z = -L / 2; grp.add(far);
  const near = mkWall(W, wallMatFar); near.position.z = L / 2; near.rotation.y = Math.PI; grp.add(near);
  const left = mkWall(L, wallMatSide); left.position.set(-W / 2, H / 2, 0); left.rotation.y = Math.PI / 2; grp.add(left);
  const right = mkWall(L, wallMatSide); right.position.set(W / 2, H / 2, 0); right.rotation.y = -Math.PI / 2; grp.add(right);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshStandardMaterial({ color: 0xd6d6d2, roughness: 0.95 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = H; grp.add(ceil);
  // ceiling: long beams running the length of the hall + fluorescent strip rows (as in the Litermonthalle photo)
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8 });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff6dd });
  [-11, 11].forEach(x => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, L), beamMat); b.position.set(x, H - 0.25, 0); grp.add(b); });
  for (let z = -L / 2 + 3.5; z < L / 2; z += 7) {
    [-14, -7, 0, 7, 14].forEach(x => { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 6.2), lightMat); s.rotation.x = Math.PI / 2; s.position.set(x, H - 0.06, z); grp.add(s); });
  }
  // thin red columns along both side walls
  const colMat = new THREE.MeshStandardMaterial({ color: 0x8e2430, roughness: 0.7 });
  for (let z = -L / 2 + 3; z < L / 2; z += 5.75) {
    [-W / 2 + 0.25, W / 2 - 0.25].forEach(x => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, 0.35), colMat); c.position.set(x, H / 2, z); c.castShadow = true; grp.add(c); });
  }
  // thin red pilasters on the far wall
  for (let x = -W / 2 + 3; x < W / 2; x += 5.5) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, 0.18), colMat); c.position.set(x, H / 2, -L / 2 + 0.12); grp.add(c);
  }
  // basketball hoops on far wall
  const boardTex = canvasTexture(256, 160, (g, w, h) => {
    g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111827'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8);
    g.strokeStyle = '#dc2626'; g.lineWidth = 5; g.strokeRect(w / 2 - 32, h - 66, 64, 48);
  });
  [-12, 0, 12].forEach(x => {
    const hoop = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 0.07), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.6 }));
    hoop.add(board);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.018, 8, 20), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 }));
    rim.rotation.x = Math.PI / 2; rim.position.set(0, -0.62, 0.32); hoop.add(rim);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.55), beamMat); arm.position.set(0, 0.35, -0.3); hoop.add(arm);
    hoop.position.set(x, 3.9, -L / 2 + 0.55); hoop.rotation.y = 0; grp.add(hoop);
  });
  // scoreboard (far wall, centre high — as in the photo)
  const scoreTex = canvasTexture(512, 160, (g, w, h) => {
    g.fillStyle = '#f1f5f9'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#b91c1c'; g.fillRect(12, 22, 74, 74);
    g.fillStyle = '#fff'; g.font = 'bold 54px sans-serif'; g.fillText('P', 34, 80);
    g.fillStyle = '#111827'; g.font = 'bold 34px sans-serif'; g.fillText('PHOENIX HALL', 108, 62);
    g.font = '28px monospace'; g.fillStyle = '#334155'; g.fillText('HOME  00   00  AWAY', 108, 112);
  });
  const score = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.7), new THREE.MeshStandardMaterial({ map: scoreTex, roughness: 0.7 }));
  score.position.set(0, 6.6, -L / 2 + 0.06); grp.add(score);
  // bright doorway glow (far wall right) + real light contribution
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  glow.position.set(15.5, 2.0, -L / 2 + 0.05); grp.add(glow);
  const pl = new THREE.PointLight(0xfff4dd, 120, 60, 1.9); pl.position.set(0, H - 1, 0); grp.add(pl);
  const pl2 = new THREE.PointLight(0xffffff, 55, 45, 1.9); pl2.position.set(12, 3, -L / 2 + 4); grp.add(pl2);
  return grp;
}

/* ---------------- scenery: meadow + slope ---------------- */
function treeRing(group, count, placer, seed) {
  const rnd = seededRand(seed);
  const coneGeo = new THREE.ConeGeometry(2.6, 7.5, 7); coneGeo.translate(0, 5.4, 0);
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.3, 2.2, 6); trunkGeo.translate(0, 1.1, 0);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.95 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5b4632, roughness: 0.95 });
  const cones = new THREE.InstancedMesh(coneGeo, coneMat, count);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  cones.castShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const p = placer(rnd, i);
    e.set(0, rnd() * Math.PI * 2, 0); q.setFromEuler(e);
    const s = 0.8 + rnd() * 1.5; sc.set(s, s * (0.85 + rnd() * 0.4), s);
    // mix in flatter round trees by squashing some cones wide
    if (rnd() < 0.4) sc.x *= 1.5, sc.z *= 1.5, sc.y *= 0.62;
    v.set(p.x, terrainHeightAt(p.x, p.z), p.z);
    m.compose(v, q, sc); cones.setMatrixAt(i, m); trunks.setMatrixAt(i, m);
  }
  group.add(cones, trunks);
}
// height used while building scenery (before placeKey switches, use the target place)
let buildingPlace = 'meadow';
function terrainHeightAt(x, z) { return buildingPlace === 'slope' ? slopeHeight(x, z) : 0; }

function buildWindsock(x, z) {
  const grp = new THREE.Group();
  const gy = terrainHeightAt(x, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.6, 8), new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.4 }));
  pole.position.y = 2.3; pole.castShadow = true; grp.add(pole);
  const sockPivot = new THREE.Group(); sockPivot.position.y = 4.4; grp.add(sockPivot);
  const sockTex = canvasTexture(128, 32, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f8fafc' : '#ea580c'; g.fillRect(0, i * h / 6, w, h / 6); } });
  const sock = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.7, 10, 1, true), new THREE.MeshStandardMaterial({ map: sockTex, side: THREE.DoubleSide, roughness: 0.8 }));
  sock.rotation.z = -Math.PI / 2; // cone point (tip) toward +X local = downwind, wide mouth at the pole
  sock.position.x = 0.95; sockPivot.add(sock);
  grp.position.set(x, gy, z);
  grp.userData.sockPivot = sockPivot;
  return grp;
}
function distantHills(group, list) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x5b7d5a, roughness: 1 });
  list.forEach(([x, z, r, ht]) => {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12), mat);
    hill.scale.y = ht / r; hill.position.set(x, -r * 0.12, z); group.add(hill);
  });
}
/* Painted panorama backdrops recreating PicaSim's photo places:
   Meadow = open flat grassland, broken altocumulus, low dry hills.
   MeadowSlope = grassy ridge, rocky mountains on the horizon. */
function panoramaTexture(kind) {
  return canvasTexture(2048, 1024, (g, w, h) => {
    const rnd = seededRand(kind === 'slope' ? 2024 : 779);
    const horizon = h * 0.5;
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#1a5fc0'); sky.addColorStop(0.45, '#3d8ade'); sky.addColorStop(0.75, '#8ac0ee'); sky.addColorStop(1, '#d6eefb');
    g.fillStyle = sky; g.fillRect(0, 0, w, horizon + 2);
    // broken altocumulus cloud fleets
    for (let i = 0; i < 380; i++) {
      const cx = 25 + rnd() * (w - 50), cy = 30 + Math.pow(rnd(), 1.4) * horizon * 0.82;
      const len = 40 + rnd() * 180, puffs = 5 + (rnd() * 6 | 0);
      for (let j = 0; j < puffs; j++) {
        const px = cx + (rnd() - 0.5) * len, py = cy + (rnd() - 0.5) * 7;
        const rx = 8 + rnd() * 26, ry = rx * (0.14 + rnd() * 0.1);
        g.fillStyle = 'rgba(255,255,255,' + (0.28 + rnd() * 0.3).toFixed(2) + ')';
        g.beginPath(); g.ellipse(px, py, rx, ry, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,' + (0.35 + rnd() * 0.3).toFixed(2) + ')';
        g.beginPath(); g.ellipse(px, py, rx * 0.55, ry * 0.6, 0, 0, 7); g.fill();
      }
    }
    // distant hills / mountains silhouette (periodic sines: tiles seamlessly)
    const TAU = Math.PI * 2;
    const hillY = x => {
      if (kind === 'slope') return horizon - (6 + 12 * Math.pow(Math.abs(Math.sin(x / w * TAU * 2 + 1.2)), 1.5) + 6 * Math.sin(x / w * TAU * 5 + 0.7) + 3 * Math.sin(x / w * TAU * 11));
      return horizon - (4 + 9 * Math.sin(x / w * TAU * 2 + 0.5) + 5 * Math.sin(x / w * TAU * 5 + 2.1) + 2.5 * Math.sin(x / w * TAU * 13 + 4));
    };
    const hillGrad = g.createLinearGradient(0, horizon - 60, 0, horizon + 34);
    if (kind === 'slope') { hillGrad.addColorStop(0, '#7d8aa0'); hillGrad.addColorStop(0.6, '#8d8a76'); hillGrad.addColorStop(1, '#767d66'); }
    else { hillGrad.addColorStop(0, '#b8a888'); hillGrad.addColorStop(1, '#8f8763'); }
    g.fillStyle = hillGrad;
    g.beginPath(); g.moveTo(0, horizon + 34);
    for (let x = 0; x <= w; x += 16) g.lineTo(x, hillY(x));
    g.lineTo(w, horizon + 34); g.closePath(); g.fill();
    // rocky shading flecks on the slope mountains
    if (kind === 'slope') {
      for (let i = 0; i < 900; i++) {
        const x = rnd() * w, y = hillY(x) + rnd() * 30;
        g.fillStyle = 'rgba(' + (rnd() < 0.5 ? '60,66,78' : '150,148,130') + ',' + (0.12 + rnd() * 0.2).toFixed(2) + ')';
        g.fillRect(x, y, 2 + rnd() * 7, 1.5 + rnd() * 3);
      }
    }
    // horizon haze
    const haze = g.createLinearGradient(0, horizon - 8, 0, horizon + 30);
    haze.addColorStop(0, 'rgba(255,255,255,0)'); haze.addColorStop(0.5, 'rgba(240,248,255,0.5)'); haze.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = haze; g.fillRect(0, horizon - 8, w, 38);
    // ground below horizon blends into the 3D grass
    const gr2 = g.createLinearGradient(0, horizon, 0, h);
    gr2.addColorStop(0, '#8aa453'); gr2.addColorStop(0.25, '#75913f'); gr2.addColorStop(1, '#5d7d33');
    g.fillStyle = gr2; g.fillRect(0, horizon + 26, w, h - horizon);
    for (let i = 0; i < 7000; i++) {
      const x = rnd() * w, y = horizon + 30 + rnd() * (h - horizon - 32);
      g.fillStyle = 'rgba(' + (50 + rnd() * 80 | 0) + ',' + (95 + rnd() * 60 | 0) + ',' + (30 + rnd() * 30 | 0) + ',' + (0.1 + rnd() * 0.25).toFixed(2) + ')';
      g.fillRect(x, y, 2 + rnd() * 4, 1.5 + rnd() * 3);
    }
  });
}
function makePanorama(kind, center) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 40, 20),
    new THREE.MeshBasicMaterial({ map: panoramaTexture(kind), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  mesh.position.copy(center);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}
function buildMeadow() {
  buildingPlace = 'meadow';
  const grp = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(750, 48), new THREE.MeshStandardMaterial({ map: grassTexture(55, '#708f3c'), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; grp.add(ground);
  grp.add(makePanorama('meadow', new THREE.Vector3(0, 0, 28)));
  // PicaSim's Meadow is open grassland — just scattered bushes far off
  const bushGeo = new THREE.SphereGeometry(1.7, 8, 6); bushGeo.scale(1.5, 0.55, 1.15); bushGeo.translate(0, 0.75, 0);
  const bushes = new THREE.InstancedMesh(bushGeo, new THREE.MeshStandardMaterial({ color: 0x3d6128, roughness: 1 }), 40);
  bushes.castShadow = true;
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(); const r2 = seededRand(21);
    let placed = 0;
    while (placed < 40) {
      const a = r2() * Math.PI * 2, rr = 230 + r2() * 260;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr - 60;
      if (Math.hypot(x, z - 28) < 75) continue;
      e.set(0, r2() * 6.28, 0); q.setFromEuler(e);
      const s2 = 0.7 + r2() * 1.7; sc.set(s2, s2, s2); v.set(x, 0, z);
      m.compose(v, q, sc); bushes.setMatrixAt(placed++, m);
    } }
  grp.add(bushes);
  const sock = buildWindsock(7, 4); grp.add(sock); grp.userData.sock = sock;
  return grp;
}
function buildSlope() {
  buildingPlace = 'slope';
  const grp = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1000, 1000, 110, 110);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color(0x5d8a3c), cHigh = new THREE.Color(0x86a353), cRock = new THREE.Color(0x8a8378), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = slopeHeight(x, z); pos.setY(i, h);
    const t = clamp01(h / 22); tmp.copy(cLow).lerp(cHigh, t);
    const grad = Math.abs(slopeHeight(x + 2, z) - h) + Math.abs(slopeHeight(x, z + 2) - h);
    if (grad > 1.5) tmp.lerp(cRock, clamp01((grad - 1.5) / 3) * 0.55);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: grassTexture(60, '#718f40'), vertexColors: true, roughness: 1 }));
  ground.receiveShadow = true; grp.add(ground);
  grp.add(makePanorama('slope', new THREE.Vector3(0, slopeHeight(0, -67), -67)));
  treeRing(grp, 36, (rnd) => {
    // PicaSim's MeadowSlope photo is bare grass — trees only on the far plateau behind the pilot
    for (let tries = 0; tries < 16; tries++) {
      const x = (rnd() - 0.5) * 760, z = -340 + rnd() * 220;
      if (Math.abs(x) < 60 && z > -160) continue;
      if (Math.hypot(x, z + 67) < 40) continue;
      return { x, z };
    }
    return { x: 320, z: -220 };
  }, 11);
  const sock = buildWindsock(6, -64); grp.add(sock); grp.userData.sock = sock;
  return grp;
}

const hallGroup = buildHall(); hallGroup.visible = false; scene.add(hallGroup);
const meadowGroup = buildMeadow(); scene.add(meadowGroup);
const slopeGroup = buildSlope(); slopeGroup.visible = false; scene.add(slopeGroup);
const placeGroups = { hall: hallGroup, meadow: meadowGroup, slope: slopeGroup };

/* ---------------- thermals + eagles ---------------- */
let thermals = []; // {x,z,r,strength,groundY}
const thermalGroup = new THREE.Group(); scene.add(thermalGroup);
let thermalPoints = null, thermalData = null, birds = [];
function buildThermals() {
  // clear old
  while (thermalGroup.children.length) { const c = thermalGroup.children.pop(); thermalGroup.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  birds = [];
  if (placeKey === 'hall') { thermals = []; thermalPoints = null; return; }
  const rnd = seededRand((Math.random() * 1e9) | 0);
  thermals = [];
  const n = placeKey === 'meadow' ? 3 : 2;
  for (let i = 0; i < n; i++) {
    let x, z;
    if (placeKey === 'meadow') { const a = rnd() * Math.PI * 2, r = 70 + rnd() * 200; x = Math.cos(a) * r - 20; z = Math.sin(a) * r - 90; }
    else { x = (rnd() - 0.5) * 220; z = 60 + rnd() * 180; }
    thermals.push({ x, z, r: 22 + rnd() * 13, strength: 2.3 + rnd() * 1.4, groundY: terrainHeight(x, z) });
  }
  // rising mote particles inside each thermal
  const per = 70, total = per * thermals.length;
  const positions = new Float32Array(total * 3); thermalData = [];
  for (let i = 0; i < total; i++) {
    const t = thermals[i % thermals.length];
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * t.r;
    const d = { x: t.x + Math.cos(a) * rr, z: t.z + Math.sin(a) * rr, y: rnd() * 110, t: i % thermals.length };
    thermalData.push(d);
    positions.set([d.x, t.groundY + d.y, d.z], i * 3);
  }
  const pgeo = new THREE.BufferGeometry();
  pgeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  thermalPoints = new THREE.Points(pgeo, new THREE.PointsMaterial({ color: 0xfde68a, size: 1.6, transparent: true, opacity: 0.55, depthWrite: false }));
  thermalGroup.add(thermalPoints);
  // eagles circling the first thermals (PicaSim has circling eagles too)
  thermals.slice(0, 2).forEach((t, idx) => {
    const bird = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x4a3421, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 8), mat); body.rotation.x = Math.PI / 2; bird.add(body); // cone point -> +Z (lookAt forward)
    const wingGeo = new THREE.PlaneGeometry(1.7, 0.42); wingGeo.translate(0.85, 0, 0);
    const wl = new THREE.Mesh(wingGeo, new THREE.MeshStandardMaterial({ color: 0x5b4130, side: THREE.DoubleSide, roughness: 0.9 }));
    const wr = new THREE.Mesh(wingGeo, new THREE.MeshStandardMaterial({ color: 0x5b4130, side: THREE.DoubleSide, roughness: 0.9 }));
    wl.rotation.x = -Math.PI / 2; wr.rotation.x = -Math.PI / 2; wr.scale.x = -1;
    const wlP = new THREE.Group(), wrP = new THREE.Group(); wlP.add(wl); wrP.add(wr); bird.add(wlP, wrP);
    bird.scale.setScalar(2.4);
    thermalGroup.add(bird);
    birds.push({ grp: bird, wl: wlP, wr: wrP, t, ang: rnd() * 6.28, dir: idx ? -1 : 1, h: 26 + rnd() * 30, speed: 0.35 + rnd() * 0.15 });
  });
}
function airUpAt(x, y, z) { // returns vertical air velocity (m/s) from ridge lift + thermals
  if (placeKey === 'hall') return 0;
  let up = 0;
  const agl = y - terrainHeight(x, z);
  if (placeKey === 'slope' && agl < 60) {
    const e = 2;
    const dhdx = (slopeHeight(x + e, z) - slopeHeight(x - e, z)) / (2 * e);
    const dhdz = (slopeHeight(x, z + e) - slopeHeight(x, z - e)) / (2 * e);
    const intoS = windVecNow.x * dhdx + windVecNow.z * dhdz;
    if (intoS > 0) up += intoS * 1.05 * Math.exp(-Math.max(0, agl) / 17);
  }
  for (const t of thermals) {
    const dx = x - t.x, dz = z - t.z, d2 = dx * dx + dz * dz;
    const fade = clamp01(1 - Math.max(0, y - t.groundY) / 170);
    up += t.strength * Math.exp(-d2 / (t.r * t.r)) * fade;
  }
  return up;
}

/* ---------------- aircraft models (3D) ---------------- */
function wingGeometry(span, chord, thick, sign) { // planform extruded, nose = -Z
  const s = new THREE.Shape();
  const X = v => sign * v;
  s.moveTo(0, -chord * 0.42);
  s.quadraticCurveTo(X(span * 0.55), -chord * 0.50, X(span * 0.94), -chord * 0.30);
  s.quadraticCurveTo(X(span), -chord * 0.04, X(span * 0.96), chord * 0.20);
  s.lineTo(X(span * 0.55), chord * 0.42);
  s.lineTo(0, chord * 0.58);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  geo.rotateX(Math.PI / 2); // shape Y -> Z (leading edge -Z), thickness -> -Y
  geo.translate(0, thick / 2, 0);
  return geo;
}
function buildPlane(spec) {
  const g = new THREE.Group();
  const matMain = new THREE.MeshStandardMaterial({ color: spec.color, roughness: 0.5, metalness: 0.08, side: THREE.DoubleSide });
  const matAccent = new THREE.MeshStandardMaterial({ color: spec.accent, roughness: 0.5, metalness: 0.08, side: THREE.DoubleSide });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 });
  const matGlass = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.15, metalness: 0.4 });
  const span = spec.span, chord = spec.chord, thick = chord * 0.13;
  const r = chord * 0.52;               // fuselage radius (real metres)
  const L = span * 0.88;                 // fuselage length
  const dih = spec.dihedral * D2R;
  const surf = {}; const wheels = [];
  const addBox = (parent, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };

  // fuselage: capsule + tapered tail cone + cowl
  const fuse = new THREE.Mesh(new THREE.CapsuleGeometry(r, L * 0.52, 4, 12), matMain);
  fuse.geometry.rotateX(Math.PI / 2); fuse.castShadow = true; g.add(fuse);
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.30, r * 0.95, L * 0.34, 12), matMain);
  tailCone.geometry.rotateX(Math.PI / 2); // top (small r) -> +Z tail
  tailCone.position.z = L * 0.30; tailCone.castShadow = true; g.add(tailCone);
  if (spec.thrustMax > 0) {
    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.0, r * 0.92, L * 0.18, 14), matAccent);
    cowl.geometry.rotateX(Math.PI / 2); cowl.position.z = -L * 0.30; cowl.castShadow = true; g.add(cowl);
  }
  // canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, 16, 12), matGlass);
  canopy.scale.set(0.78, 0.55, 2.1); canopy.position.set(0, r * 0.72, -L * 0.06); canopy.castShadow = true; g.add(canopy);
  // stripe along fuselage (kept within the capsule's cylindrical section)
  addBox(g, r * 1.92, r * 0.30, L * 0.34, matAccent, 0, -r * 0.08, -L * 0.02);

  // wings (two halves, dihedral) with ailerons + flaps
  const wingY = r * spec.wingY * 2.2, wingZ = -chord * 0.05;
  [1, -1].forEach(sign => {
    const half = new THREE.Group(); half.position.set(0, wingY, wingZ); half.rotation.z = sign * dih; g.add(half);
    const wgeo = wingGeometry(span / 2, chord, thick, sign);
    const wmesh = new THREE.Mesh(wgeo, matMain); wmesh.castShadow = true; half.add(wmesh);
    // accent tip
    addBox(half, span * 0.10, thick * 1.15, chord * 0.45, matAccent, sign * span * 0.44, 0, -chord * 0.02);
    // aileron hinge (outer trailing edge; TE at this station is ~z=+0.38 chord)
    const ailGeo = new THREE.BoxGeometry(span * 0.30, thick * 0.7, chord * 0.20); ailGeo.translate(0, 0, chord * 0.10);
    const ail = new THREE.Mesh(ailGeo, matAccent); ail.castShadow = true;
    ail.position.set(sign * span * 0.325, 0, chord * 0.20); half.add(ail);
    surf[sign > 0 ? 'ailR' : 'ailL'] = ail;
    if (spec.flaps) {
      const flGeo = new THREE.BoxGeometry(span * 0.20, thick * 0.7, chord * 0.20); flGeo.translate(0, 0, chord * 0.10);
      const fl = new THREE.Mesh(flGeo, matDark); fl.castShadow = true;
      fl.position.set(sign * span * 0.13, 0, chord * 0.34); half.add(fl);
      surf[sign > 0 ? 'flapR' : 'flapL'] = fl;
    }
  });
  // tail: fin + rudder, tailplane + elevators (T-tail for the glider)
  const tailZ = L * 0.46, finH = chord * 1.15;
  const tailY = spec.tail === 't' ? finH * 0.92 : r * 0.35;
  const fin = addBox(g, thick * 0.8, finH, chord * 0.85, matMain, 0, finH * 0.42, tailZ - chord * 0.18);
  fin.castShadow = true;
  const rudGeo = new THREE.BoxGeometry(thick * 0.7, finH * 0.88, chord * 0.34); rudGeo.translate(0, 0, chord * 0.17);
  const rudder = new THREE.Mesh(rudGeo, matAccent); rudder.castShadow = true;
  rudder.position.set(0, finH * 0.42, tailZ + chord * 0.24); g.add(rudder); surf.rudder = rudder;
  [1, -1].forEach(sign => {
    const tgeo = wingGeometry(span * 0.21, chord * 0.62, thick * 0.8, sign);
    const tm = new THREE.Mesh(tgeo, matMain); tm.castShadow = true;
    tm.position.set(0, tailY, tailZ - chord * 0.12); g.add(tm);
    const elGeo = new THREE.BoxGeometry(span * 0.17, thick * 0.6, chord * 0.20); elGeo.translate(0, 0, chord * 0.10);
    const el = new THREE.Mesh(elGeo, matAccent); el.castShadow = true;
    el.position.set(sign * span * 0.115, tailY, tailZ + chord * 0.10); g.add(el);
    surf[sign > 0 ? 'elevR' : 'elevL'] = el;
  });
  if (spec.tail === 't') addBox(g, thick * 0.9, finH * 0.16, chord * 0.6, matAccent, 0, finH * 0.92, tailZ - chord * 0.1);

  // propeller + blur disc
  let prop = null, propDisc = null;
  if (spec.thrustMax > 0) {
    prop = new THREE.Group(); prop.position.set(0, 0, -L * 0.42); g.add(prop);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, r * 1.15, 12), matAccent);
    spinner.geometry.rotateX(-Math.PI / 2); spinner.position.z = -r * 0.4; prop.add(spinner);
    const blade = addBox(prop, spec.propD, spec.propD * 0.10, 0.016, matDark, 0, 0, -r * 0.1);
    blade.castShadow = false;
    addBox(prop, spec.propD * 0.10, spec.propD * 0.10, 0.018, matAccent, spec.propD * 0.45, 0, -r * 0.1);
    addBox(prop, spec.propD * 0.10, spec.propD * 0.10, 0.018, matAccent, -spec.propD * 0.45, 0, -r * 0.1);
    propDisc = new THREE.Mesh(new THREE.CircleGeometry(spec.propD / 2, 24), new THREE.MeshBasicMaterial({ color: 0x222831, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    propDisc.position.set(0, 0, -L * 0.42 - r * 0.1); g.add(propDisc);
  }
  // landing gear
  const wheelGeoM = new THREE.CylinderGeometry(0.055, 0.055, 0.035, 12); wheelGeoM.rotateZ(Math.PI / 2);
  const mkWheel = (x, y, z, wr) => {
    const wgeo = new THREE.CylinderGeometry(wr, wr, wr * 0.62, 12); wgeo.rotateZ(Math.PI / 2);
    const strut = addBox(g, 0.03, Math.abs(y) + r * 0.5, 0.03, matDark, x, (y - r * 0.4) / 2, z);
    strut.castShadow = false;
    const wheel = new THREE.Mesh(wgeo, matDark); wheel.position.set(x, y, z); wheel.castShadow = true; g.add(wheel); wheels.push(wheel);
  };
  let clearance; // CG height above ground on its gear (real metres)
  if (spec.gear === 'tri') {
    mkWheel(0, -r - 0.12, -L * 0.30, 0.045);
    mkWheel(span * 0.18, -r - 0.09, chord * 0.12, 0.07);
    mkWheel(-span * 0.18, -r - 0.09, chord * 0.12, 0.07);
    clearance = (r + 0.165) * spec.visualScale;
  } else {
    mkWheel(0, -r - 0.06, chord * 0.05, 0.07);
    clearance = (r + 0.13) * spec.visualScale;
  }
  g.scale.setScalar(spec.visualScale);
  g.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = true; });
  return { group: g, prop, propDisc, surf, wheels, clearance };
}

/* ---------------- places ---------------- */
const PLACES = {
  hall:   { name: 'Litermonthalle Nalbach', sky: [0x0e1420, 0x1c2733, 0x11151c], fog: null, ceil: 10.4, boundsX: 20.4, boundsZ: [-33.4, 33.4], pilot: new THREE.Vector3(0, 1.7, 30), launchPos: new THREE.Vector3(0, 0, 21), launchYaw: 0, wind: { speed: 0, from: 'S' }, sunInt: 1.5, ambInt: 0.85, hemiInt: 0.7 },
  meadow: { name: 'Meadow', sky: [0x2f6fb4, 0xcfe6f7, 0x8a7a5c], fog: [0xbcd6ea, 150, 1050], ceil: 600, boundsX: 900, boundsZ: [-900, 900], pilot: new THREE.Vector3(0, 1.7, 28), launchPos: new THREE.Vector3(0, 0, 15), launchYaw: 0, wind: { speed: 3, from: 'SW' }, sunInt: 2.8, ambInt: 0.3, hemiInt: 0.55 },
  slope:  { name: 'MeadowSlope', sky: [0x3565a8, 0xd7e9f5, 0x8a7a5c], fog: [0xc3d9ec, 160, 1100], ceil: 600, boundsX: 900, boundsZ: [-900, 900], pilot: new THREE.Vector3(0, 0, -67), launchPos: new THREE.Vector3(0, 0, -55), launchYaw: Math.PI, wind: { speed: 6, from: 'S' }, sunInt: 2.8, ambInt: 0.3, hemiInt: 0.55 }
};
let placeKey = 'meadow', modelKey = 'v2';
let pilotPos = PLACES.meadow.pilot.clone();
let pilotDatum = 0;
const wind = { speed: 3, from: 'SW' };
const windVecNow = new THREE.Vector3();
function updateWindVec() {
  windVecNow.set(0, 0, 0);
  if (placeKey === 'hall' || wind.speed <= 0) return;
  const v = wind.speed / Math.SQRT2;
  switch (wind.from) { // FROM direction -> blowing vector (north = -Z, east = +X)
    case 'N': windVecNow.set(0, 0, wind.speed); break;
    case 'S': windVecNow.set(0, 0, -wind.speed); break;
    case 'E': windVecNow.set(-wind.speed, 0, 0); break;
    case 'W': windVecNow.set(wind.speed, 0, 0); break;
    case 'SW': windVecNow.set(v, 0, -v); break;
    case 'NW': windVecNow.set(v, 0, v); break;
    case 'SE': windVecNow.set(-v, 0, -v); break;
    case 'NE': windVecNow.set(-v, 0, v); break;
  }
}
updateWindVec();

/* ---------------- sim state ---------------- */
let spec = MODELS[modelKey];
let planeBuilt = buildPlane(spec);
scene.add(planeBuilt.group);
const S = { // flight state
  mode: 'ready', // ready | flying | paused | crashed | landed
  pos: new THREE.Vector3(), vel: new THREE.Vector3(),
  quat: new THREE.Quaternion(), rates: new THREE.Vector3(), // body rates: x pitch, y yaw, z roll
  throttle: 0, throttleSm: 0, battery: 100,
  onGround: true, wasAirborne: false, releasing: false, headingYaw: 0,
  elevIn: 0, ailIn: 0, rudIn: 0, flapIdx: 0, brake: false,
  time: 0, maxAlt: 0, maxSpeed: 0, dist: 0, lastLanding: '',
  crashAxis: new THREE.Vector3(1, 0, 0), crashSpin: 0,
  aoa: 0, stalled: false, liftNow: 0, airUp: 0, speedRel: 0, vf: 0, propAngle: 0
};
let rateIdx = 0, cameraMode = 'pilot', pipOn = true, soundOn = true;
let fovTarget = 55, fovManual = 55;

/* ---------------- audio (procedural engine + wind) ---------------- */
let AC = null, engOsc = null, engGain = null, engFilter = null, windGain = null, windFilter = null;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const master = AC.createGain(); master.gain.value = soundOn ? 0.5 : 0; master.connect(AC.destination); AC._master = master;
    engFilter = AC.createBiquadFilter(); engFilter.type = 'lowpass'; engFilter.frequency.value = 420; engFilter.connect(master);
    engGain = AC.createGain(); engGain.gain.value = 0; engGain.connect(engFilter);
    engOsc = AC.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 55; engOsc.connect(engGain); engOsc.start();
    const sub = AC.createOscillator(); sub.type = 'square'; sub.frequency.value = 28; const sg = AC.createGain(); sg.gain.value = 0.4; sub.connect(sg); sg.connect(engGain); sub.start(); AC._sub = sub;
    // wind noise loop
    const len = 2 * AC.sampleRate, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
    windFilter = AC.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 650; windFilter.Q.value = 0.6;
    windGain = AC.createGain(); windGain.gain.value = 0;
    src.connect(windFilter); windFilter.connect(windGain); windGain.connect(master); src.start();
  } catch (e) { AC = null; }
}
function crashSound() {
  if (!AC || !soundOn) return;
  try {
    const len = 0.35 * AC.sampleRate, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = AC.createBufferSource(); src.buffer = buf;
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    const g = AC.createGain(); g.gain.value = 0.8;
    src.connect(f); f.connect(g); g.connect(AC._master); src.start();
  } catch (e) { /* ignore */ }
}

/* ---------------- input: sticks, keys, gamepad ---------------- */
const keys = new Set();
const stickL = { x: 0, y: 0, active: false, id: null };
const stickR = { x: 0, y: 0, active: false, id: null };
function bindStick(elId, knobId, st, isLeft) {
  const el = $(elId), knob = $(knobId); if (!el) return;
  const setFromEvent = ev => {
    const r = el.getBoundingClientRect();
    let dx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
    st.x = dx; st.y = dy;
    if (isLeft) S.throttle = clamp01(-dy); // left stick vertical = throttle, stays where left
    knob.style.transform = `translate(calc(-50% + ${dx * 48}px), calc(-50% + ${dy * 48}px))`;
  };
  el.addEventListener('pointerdown', ev => { st.active = true; st.id = ev.pointerId; el.setPointerCapture(ev.pointerId); setFromEvent(ev); ev.preventDefault(); });
  el.addEventListener('pointermove', ev => { if (st.active && ev.pointerId === st.id) setFromEvent(ev); });
  const end = ev => {
    if (ev.pointerId !== st.id) return;
    st.active = false; st.id = null;
    if (isLeft) { st.x = 0; knob.style.transform = `translate(-50%, calc(-50% + ${st.y * 48}px))`; } // rudder recentres, throttle stays
    else { st.x = 0; st.y = 0; knob.style.transform = 'translate(-50%,-50%)'; }
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
bindStick('simStickL', 'simKnobL', stickL, true);
bindStick('simStickR', 'simKnobR', stickR, false);
function updateStickKnobsFromKeys() { // mirror keyboard/gamepad onto the right stick + left rudder
  const knobR = $('simKnobR'); if (knobR && !stickR.active) knobR.style.transform = `translate(calc(-50% + ${S.ailIn * 48}px), calc(-50% + ${-S.elevIn * 48}px))`;
  const knobL = $('simKnobL'); if (knobL && !stickL.active) knobL.style.transform = `translate(calc(-50% + ${S.rudIn * 48}px), calc(-50% + ${-S.throttle * 48}px))`;
}

let padPrev = [], padSeen = false;
function pollGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = pads && [...pads].find(p => p && p.connected);
  if (!gp) return null;
  if (!padSeen) {
    padSeen = true; setStatus('Gamepad connected — left stick throttle/rudder, right stick elevator/aileron.');
    gp.buttons.forEach((b, i) => { padPrev[i] = b.pressed; }); // held buttons don't fire on first poll
  }
  const dz = v => Math.abs(v) < 0.12 ? 0 : v;
  const ax = i => gp.axes[i] || 0;
  const out = {
    rud: dz(ax(0)), thr: clamp01(-ax(1)), ail: dz(ax(2)), elev: dz(-ax(3)),
    rudOn: Math.abs(ax(0)) > 0.12, thrOn: Math.abs(ax(1)) > 0.12, ailOn: Math.abs(ax(2)) > 0.12, elevOn: Math.abs(ax(3)) > 0.12
  };
  gp.buttons.forEach((b, i) => {
    const was = padPrev[i]; padPrev[i] = b.pressed;
    if (b.pressed && !was) {
      if (i === 3) cycleCamera();
      else if (i === 9) togglePause();
      else if (i === 8) restartFlight();
      else if (i === 2) cycleRates();
      else if (i === 1) cycleFlaps();
    }
  });
  return out;
}
function readInputs(dt) {
  const rates = RATES[rateIdx];
  let elev = (keys.has('ArrowUp') ? 1 : 0) + (keys.has('ArrowDown') ? -1 : 0);
  let ail = (keys.has('ArrowRight') ? 1 : 0) + (keys.has('ArrowLeft') ? -1 : 0);
  let rud = (keys.has('KeyD') ? 1 : 0) + (keys.has('KeyA') ? -1 : 0);
  if (keys.has('KeyW')) S.throttle = clamp01(S.throttle + dt * 0.6);
  if (keys.has('KeyS')) S.throttle = clamp01(S.throttle - dt * 0.6);
  if (stickR.active) { elev = -stickR.y; ail = stickR.x; }
  if (stickL.active) rud = stickL.x;
  const gp = pollGamepad();
  if (gp) { // only axes actually pushed override keyboard/sticks
    if (gp.elevOn) elev = gp.elev;
    if (gp.ailOn) ail = gp.ail;
    if (gp.rudOn) rud = gp.rud;
    if (gp.thrOn) S.throttle = gp.thr;
  }
  const k = Math.min(1, dt * 9);
  S.elevIn += (clamp(elev, -1, 1) * rates - S.elevIn) * k;
  S.ailIn += (clamp(ail, -1, 1) * rates - S.ailIn) * k;
  S.rudIn += (clamp(rud, -1, 1) * rates - S.rudIn) * k;
}
window.addEventListener('keydown', e => {
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) { keys.add(e.code); return; }
  keys.add(e.code);
  switch (e.code) {
    case 'KeyC': cycleCamera(); break;
    case 'KeyZ': toggleZoom(); break;
    case 'KeyP': togglePause(); break;
    case 'KeyR': cycleRates(); break;
    case 'KeyF': cycleFlaps(); break;
    case 'KeyB': toggleBrake(); break;
    case 'KeyX': S.throttle = 0; break;
    case 'KeyL': case 'Backspace': restartFlight(); break;
    case 'Enter': case 'Space': if (S.mode !== 'flying') startFlight(); break;
    case 'KeyH': toggleSticks(); break;
  }
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
canvas.addEventListener('wheel', e => {
  if (cameraMode !== 'pilot') return;
  e.preventDefault();
  fovManual = clamp(fovManual + Math.sign(e.deltaY) * 3, 16, 70);
  fovTarget = fovManual;
}, { passive: false });

/* ---------------- physics ---------------- */
const _fwd = new THREE.Vector3(), _right = new THREE.Vector3(), _up = new THREE.Vector3(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _dq = new THREE.Quaternion(), _e = new THREE.Euler();
function basis() {
  _fwd.set(0, 0, -1).applyQuaternion(S.quat);
  _right.set(1, 0, 0).applyQuaternion(S.quat);
  _up.set(0, 1, 0).applyQuaternion(S.quat);
}
function physicsStep(dt) {
  const area = spec.span * spec.chord;
  const foil = FOILS[spec.foil];
  basis();
  S.airUp = airUpAt(S.pos.x, S.pos.y, S.pos.z);
  _v1.copy(windVecNow); _v1.y += S.airUp;                    // air velocity
  _v2.copy(S.vel).sub(_v1);                                  // relative wind (velocity through air)
  const speed = _v2.length(); S.speedRel = speed;
  const vbF = _v2.dot(_fwd), vbR = _v2.dot(_right), vbU = _v2.dot(_up);
  S.vf = vbF;
  const aoaDeg = Math.atan2(-vbU, Math.max(vbF, 0.001)) / D2R;
  const aoaEff = aoaDeg + spec.incidence;
  S.aoa = aoaDeg;
  const { CL, CD } = foilCLCD(aoaEff, foil);
  S.stalled = aoaEff > foil.posAtt + foil.posRange * 0.45 || aoaEff < foil.negAtt - Math.abs(foil.negRange) * 0.45;
  // ground effect
  const groundY0 = terrainHeight(S.pos.x, S.pos.z);
  const agl = S.pos.y - groundY0 - planeBuilt.clearance / spec.visualScale;
  let liftMul = 1, dragMul = 1;
  if (agl < spec.span && agl > -1) { const t = clamp01(agl / spec.span); liftMul = 1 + 0.28 * (1 - t); dragMul = 1 - 0.12 * (1 - t); }
  const q = 0.5 * RHO * speed * speed;
  const flapAmt = [0, 0.35, 0.7][S.flapIdx];
  const CLx = CL + flapAmt * 0.35;
  const CDx = CD * dragMul + 0.015 + flapAmt * 0.06 + (S.brake ? 0.16 : 0); // +0.015 fuselage parasite drag
  const liftMag = q * area * CLx * liftMul * (S.brake ? 0.55 : 1);
  const dragMag = q * area * CDx;
  S.liftNow = liftMag;
  // forces
  const force = _v1.set(0, -G * spec.mass, 0); // reuse _v1 as force accumulator (air vel already consumed)
  if (speed > 0.05) {
    const liftDir = new THREE.Vector3().crossVectors(_right, _v2).normalize();
    if (liftDir.lengthSq() > 0) force.addScaledVector(liftDir, liftMag);
    force.addScaledVector(_v2, -dragMag / speed);
    // fuselage side-force damping (crossflow)
    const sideArea = spec.span * 0.9 * spec.chord * 0.55;
    force.addScaledVector(_right, -0.5 * RHO * sideArea * Math.abs(vbR) * vbR * 1.4);
  }
  // thrust with spool lag + prop efficiency fall-off
  const thrTarget = S.throttle * spec.thrustMax;
  S.throttleSm += (clamp01(S.throttle) - S.throttleSm) * Math.min(1, dt * 4);
  if (spec.thrustMax > 0) {
    const eff = clamp(1 - Math.max(0, vbF) / 48, 0.12, 1);
    force.addScaledVector(_fwd, spec.thrustMax * S.throttleSm * eff);
  }
  S.vel.addScaledVector(force, dt / spec.mass);
  S.pos.addScaledVector(S.vel, dt);
  S.dist += Math.hypot(S.vel.x, S.vel.z) * dt;
  S.maxSpeed = Math.max(S.maxSpeed, speed);
  S.maxAlt = Math.max(S.maxAlt, S.pos.y - terrainHeight(S.pos.x, S.pos.z));
  if (spec.endurance > 0) S.battery = Math.max(0, S.battery - S.throttleSm * dt * 100 / (spec.endurance * 60));

  /* ---- attitude moments ---- */
  const qRef = 0.5 * RHO * spec.cruise * spec.cruise;
  const qWash = spec.thrustMax > 0 ? 0.5 * RHO * Math.pow(13 * S.throttleSm, 2) * 0.38 : 0;
  const effQ = clamp((q + qWash) / qRef, 0.10, 1.9);
  const beta = speed > 0.5 ? Math.asin(clamp(vbR / speed, -1, 1)) : 0;
  const trim = spec.trimAoA + flapAmt * 2 - S.throttleSm * spec.thrustPitch - flapAmt * 1.2;
  let momX = -spec.pitchStab * (aoaEff - trim) * (0.30 + 0.70 * effQ) + S.elevIn * spec.pitchAuth * (0.35 + 0.65 * effQ);
  momX -= spec.dampP * S.rates.x * (0.35 + effQ);
  if (S.stalled) momX -= 1.7 * clamp01((Math.abs(aoaEff) - foil.posAtt) / 10); // nose drops in the stall
  let momZ = -S.ailIn * spec.rollAuth * (0.3 + 0.7 * effQ) - spec.rollStab * _right.y - spec.dampR * S.rates.z * (0.4 + effQ)
    - spec.dihedral * beta * effQ;
  if (S.stalled) momZ += spec.taildrop * Math.sign(_right.y || 0.01) * clamp01((Math.abs(aoaEff) - foil.posAtt) / 8) * 1.6; // drops the low wing
  let momY = -S.rudIn * spec.yawAuth * (0.3 + 0.7 * effQ) - spec.yawStab * beta * effQ - spec.dampY * S.rates.y * (0.4 + effQ)
    + S.ailIn * spec.adverse * effQ;
  if (S.onGround && !S.releasing) { S.rates.set(0, 0, 0); }
  else {
    S.rates.x += momX * dt; S.rates.y += momY * dt; S.rates.z += momZ * dt;
    S.rates.clampLength(0, 4.6);
  }
  _dq.set(S.rates.x * dt / 2, S.rates.y * dt / 2, S.rates.z * dt / 2, 1).normalize();
  S.quat.multiply(_dq).normalize();

  /* ---- ground / walls / ceiling ---- */
  handleGround(dt, liftMag);
}
function handleGround(dt, liftMag) {
  const place = PLACES[placeKey];
  const gy = terrainHeight(S.pos.x, S.pos.z) + planeBuilt.clearance;
  if (S.onGround) {
    // rolling: stick to terrain, friction, steering
    S.pos.y = gy;
    S.vel.y = 0;
    const hSpeed = Math.hypot(S.vel.x, S.vel.z);
    const rollFric = S.throttle > 0.05 && spec.thrustMax > 0 ? 0.12 : 1.5;
    const decay = Math.exp(-rollFric * dt);
    S.vel.x *= decay; S.vel.z *= decay;
    if (hSpeed < 0.35 && S.throttle < 0.05) { S.vel.x = 0; S.vel.z = 0; }
    // steering with rudder (nosewheel): nose right = headingYaw decreases
    if (hSpeed > 0.4) S.headingYaw -= S.rudIn * Math.min(1, hSpeed / 6) * 1.5 * dt + S.ailIn * 0.25 * dt * clamp01(hSpeed / 8);
    basis();
    const canRotate = spec.thrustMax > 0 ? (S.vf > spec.rotate * 0.92 && S.elevIn > 0.18) : false;
    if (canRotate) S.releasing = true;
    if (!S.releasing) {
      _e.set(0, S.headingYaw, 0, 'YXZ'); const target = new THREE.Quaternion().setFromEuler(_e);
      S.quat.slerp(target, Math.min(1, dt * 10));
      S.rates.set(0, 0, 0);
    } else {
      // pitch up on the roll; lift off when lift beats weight
      if (liftMag > spec.mass * G * 0.97 && S.vf > spec.rotate * 0.85) {
        S.onGround = false; S.wasAirborne = true; S.releasing = false;
        S.vel.y = Math.max(S.vel.y, 0.4);
      }
    }
    if (S.battery <= 0 && spec.thrustMax > 0) S.throttle = 0;
  } else if (S.pos.y <= gy) {
    // touchdown
    const sink = -S.vel.y;
    basis();
    const bankDeg = Math.asin(clamp(_right.y, -1, 1)) / D2R; // + banked left (right wing up)
    const slopeTouch = placeKey === 'slope' ? Math.abs(slopeHeight(S.pos.x + 2, S.pos.z) - slopeHeight(S.pos.x - 2, S.pos.z)) / 4 : 0;
    S.pos.y = gy;
    if (sink > 3.4 || Math.abs(bankDeg) > 30 || speedCrashCheck() || slopeTouch > 0.75) {
      crash(sink > 3.4 ? 'You arrived vertically. Sink rate was ' + sink.toFixed(1) + ' m/s — flare before touchdown.' : Math.abs(bankDeg) > 30 ? 'The low wing caught the ground in a bank. Level out before landing.' : 'The airframe broke up on impact.');
      return;
    }
    S.onGround = true; S.releasing = false; S.vel.y = 0;
    // align heading to velocity for the roll-out
    basis();
    if (Math.hypot(S.vel.x, S.vel.z) > 0.5) S.headingYaw = Math.atan2(-S.vel.x, -S.vel.z);
    const qGood = sink < 1.2 && Math.abs(bankDeg) < 10;
    S.lastLanding = qGood ? 'Greased it — textbook touchdown.' : sink < 2.2 ? 'A firm arrival, but in one piece.' : 'Bounced it in. The gear took a beating.';
  }
  // bounds
  if (placeKey === 'hall') {
    if (Math.abs(S.pos.x) > place.boundsX) { impactWall('x'); }
    if (S.pos.z < place.boundsZ[0] || S.pos.z > place.boundsZ[1]) { impactWall('z'); }
    if (S.pos.y > place.ceil) { S.pos.y = place.ceil; S.vel.y = Math.min(S.vel.y, 0); }
  } else {
    const r = Math.hypot(S.pos.x, S.pos.z);
    if (r > 470) { const s = 470 / r; S.pos.x *= s; S.pos.z *= s; }
    if (S.pos.y > place.ceil) { S.pos.y = place.ceil; S.vel.y = Math.min(S.vel.y, 0); }
  }
}
function speedCrashCheck() { return S.speedRel > 26 && S.vel.y < -4.5; }
function impactWall(axis) {
  const vn = axis === 'x' ? S.vel.x : S.vel.z;
  if (Math.abs(vn) > 7) { crash('You flew into the hall wall. The wall wins.'); return; }
  if (axis === 'x') { S.pos.x = Math.sign(S.pos.x) * PLACES.hall.boundsX; S.vel.x *= -0.3; }
  else { S.pos.z = clamp(S.pos.z, PLACES.hall.boundsZ[0], PLACES.hall.boundsZ[1]); S.vel.z *= -0.3; }
}

/* ---------------- flight lifecycle ---------------- */
function groundClearanceNow() { return planeBuilt.clearance; }
function resetSim(toReady) {
  const place = PLACES[placeKey];
  S.vel.set(0, 0, 0); S.rates.set(0, 0, 0);
  S.throttle = 0; S.throttleSm = 0; S.battery = 100;
  S.onGround = true; S.wasAirborne = false; S.releasing = false;
  S.elevIn = S.ailIn = S.rudIn = 0; S.flapIdx = 0; S.brake = false;
  S.time = 0; S.maxAlt = 0; S.maxSpeed = 0; S.dist = 0; S.lastLanding = '';
  S.headingYaw = place.launchYaw;
  _e.set(0, place.launchYaw, 0, 'YXZ'); S.quat.setFromEuler(_e);
  const lp = place.launchPos;
  const gy = terrainHeight(lp.x, lp.z) + groundClearanceNow();
  if (spec.thrustMax > 0) {
    S.pos.set(lp.x, gy, lp.z);
  } else {
    // glider held at hand-launch point, hovering in ready view
    S.pos.set(lp.x, gy + 1.1, lp.z); S.onGround = false;
  }
  basis(); snapCamera();
  updateFlapBtn(); updateBrakeBtn();
  if (toReady) showReady();
}
function handLaunch() {
  // tossed nose-up ~4 degrees at 9.4 m/s, like a real hand launch (PicaSim launchSpeed)
  _e.set(4 * D2R, PLACES[placeKey].launchYaw, 0, 'YXZ'); S.quat.setFromEuler(_e);
  basis();
  S.pos.y = Math.max(S.pos.y, terrainHeight(S.pos.x, S.pos.z) + groundClearanceNow() + 0.7);
  S.vel.copy(_fwd).multiplyScalar(9.4); S.vel.y += 0.2;
  S.onGround = false; S.wasAirborne = true; S.rates.set(0, 0, 0);
}
function startFlight() {
  initAudio();
  if (S.mode === 'flying') return;
  hideOverlay();
  if (S.mode === 'paused') { S.mode = 'flying'; return; }
  // fresh flight from ready / crashed / landed
  resetAirframeStateOnly();
  S.mode = 'flying'; S.time = 0;
  if (spec.thrustMax > 0) {
    S.throttle = Math.max(S.throttle, 0.55);
    setStatus('Take-off roll — throttle up, ease the elevator at rotate speed.');
  } else {
    handLaunch();
    setStatus('Hand launch! Let the glider settle onto its glide.');
  }
}
function resetAirframeStateOnly() {
  const place = PLACES[placeKey];
  S.vel.set(0, 0, 0); S.rates.set(0, 0, 0); S.throttleSm = 0; S.battery = 100;
  S.time = 0; S.maxAlt = 0; S.maxSpeed = 0; S.dist = 0; S.lastLanding = '';
  S.elevIn = S.ailIn = S.rudIn = 0;
  S.headingYaw = place.launchYaw;
  _e.set(0, place.launchYaw, 0, 'YXZ'); S.quat.setFromEuler(_e);
  const lp = place.launchPos;
  const gy = terrainHeight(lp.x, lp.z) + groundClearanceNow();
  if (spec.thrustMax > 0) { S.pos.set(lp.x, gy, lp.z); S.onGround = true; S.wasAirborne = false; }
  else { S.pos.set(lp.x, gy + 1.1, lp.z); S.onGround = false; S.wasAirborne = false; }
  S.releasing = false;
}
function restartFlight() {
  initAudio(); hideOverlay();
  resetAirframeStateOnly();
  S.mode = 'flying'; S.time = 0;
  if (spec.thrustMax > 0) S.throttle = 0.55;
  else { handLaunch(); }
  setStatus('Restarted.');
}
function crash(reason) {
  if (S.mode === 'crashed') return;
  S.mode = 'crashed'; S.crashReason = reason;
  S.crashAxis.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
  S.crashSpin = 2.4; S.vel.multiplyScalar(0.12);
  crashSound();
  showResult('Crashed', reason);
}
function finishLanding() {
  S.mode = 'landed';
  showResult(S.lastLanding.startsWith('Greased') ? 'Beautiful landing' : 'Flight complete', S.lastLanding || 'Down safely.');
}
function togglePause() {
  if (S.mode === 'flying') { S.mode = 'paused'; showPaused(); }
  else if (S.mode === 'paused') { S.mode = 'flying'; hideOverlay(); }
}

/* ---------------- overlay / HUD / status ---------------- */
const overlay = $('simOverlay'), ovKicker = $('ovKicker'), ovTitle = $('ovTitle'), ovText = $('ovText'), ovStats = $('ovStats'), startBtn = $('simStartBtn');
function statHTML() {
  return `<div><span>Time</span><strong>${S.time.toFixed(1)}s</strong></div><div><span>Max alt</span><strong>${S.maxAlt.toFixed(0)}m</strong></div><div><span>Max speed</span><strong>${S.maxSpeed.toFixed(1)}m/s</strong></div>`;
}
function showReady() {
  S.mode = 'ready';
  ovKicker.textContent = spec.name + ' · ' + PLACES[placeKey].name;
  ovTitle.textContent = spec.thrustMax > 0 ? 'Ready for take-off' : 'Ready to launch';
  ovText.textContent = spec.desc + (spec.thrustMax > 0 ? ' Advance throttle (W or left stick up), then ease the elevator to rotate.' : ' Hit launch — the Alis is tossed forward at about 9 m/s.');
  ovStats.innerHTML = ''; ovStats.style.display = 'none';
  startBtn.textContent = spec.thrustMax > 0 ? 'Take Off' : 'Hand Launch';
  overlay.classList.remove('hidden');
}
function showResult(title, reason) {
  ovKicker.textContent = 'Flight over';
  ovTitle.textContent = title;
  ovText.textContent = reason;
  ovStats.innerHTML = statHTML(); ovStats.style.display = 'grid';
  startBtn.textContent = 'Fly Again';
  overlay.classList.remove('hidden');
}
function showPaused() {
  ovKicker.textContent = 'Paused';
  ovTitle.textContent = 'Holding';
  ovText.textContent = 'The simulator is frozen mid-air. Resume when ready — or restart the flight.';
  ovStats.innerHTML = statHTML(); ovStats.style.display = 'grid';
  startBtn.textContent = 'Resume';
  overlay.classList.remove('hidden');
}
function hideOverlay() { overlay.classList.add('hidden'); }
startBtn.addEventListener('click', () => {
  initAudio();
  if (S.mode === 'paused') { S.mode = 'flying'; hideOverlay(); }
  else startFlight();
});
const hudTime = $('hudTime'), hudSpeed = $('hudSpeed'), hudVario = $('hudVario'), hudAlt = $('hudAlt');
const stallPill = $('simStall'), liftPill = $('simLift'), statusEl = $('simStatus');
let statusTimer = null;
function setStatus(txt) { if (!statusEl) return; statusEl.textContent = txt; clearTimeout(statusTimer); statusTimer = setTimeout(() => { statusEl.textContent = ''; }, 6000); }
let hudTick = 0;
function updateHUD(dt) {
  hudTick += dt; if (hudTick < 0.08) return; hudTick = 0;
  const vy = S.vel.y;
  hudTime.textContent = S.time.toFixed(1) + 's';
  hudSpeed.textContent = S.speedRel.toFixed(1) + 'm/s';
  hudVario.textContent = (vy >= 0 ? '+' : '') + vy.toFixed(2) + 'm/s';
  hudAlt.textContent = (S.pos.y - pilotDatum).toFixed(1) + 'm';
  stallPill.classList.toggle('show', S.mode === 'flying' && S.stalled && !S.onGround);
  const up = S.airUp;
  if (S.mode === 'flying' && !S.onGround && up > 0.4) { liftPill.textContent = (placeKey === 'slope' ? 'RIDGE LIFT +' : 'THERMAL +') + up.toFixed(1) + ' m/s'; liftPill.className = 'sim-lift up'; }
  else if (S.mode === 'flying' && !S.onGround && up < -0.4) { liftPill.textContent = 'SINK ' + up.toFixed(1) + ' m/s'; liftPill.className = 'sim-lift down'; }
  else { liftPill.textContent = 'AIR CALM'; liftPill.className = 'sim-lift'; }
  if (statusEl && !statusEl.textContent) {
    const batt = spec.endurance > 0 ? ` · Batt ${S.battery.toFixed(0)}%` : '';
    const fl = spec.flaps ? ' · Flaps ' + ['Up', 'Take-off', 'Landing'][S.flapIdx] : '';
    statusEl.textContent = `${spec.name} · AoA ${S.aoa.toFixed(0)}°${fl}${batt}`;
  }
}

/* ---------------- UI wiring ---------------- */
function selectModel(key) {
  if (!MODELS[key]) return;
  modelKey = key; spec = MODELS[key];
  document.querySelectorAll('[data-model]').forEach(el => { const on = el.getAttribute('data-model') === key; el.classList.toggle('selected', on); el.setAttribute('aria-checked', String(on)); });
  const old = planeBuilt.group;
  old.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); });
  scene.remove(old);
  planeBuilt = buildPlane(spec); scene.add(planeBuilt.group);
  resetSim(true);
}
function selectPlace(key) {
  if (!PLACES[key]) return;
  placeKey = key;
  document.querySelectorAll('[data-place]').forEach(el => { const on = el.getAttribute('data-place') === key; el.classList.toggle('selected', on); el.setAttribute('aria-checked', String(on)); });
  Object.entries(placeGroups).forEach(([k, g]) => g.visible = k === key);
  const p = PLACES[key];
  skyUniforms.topColor.value.setHex(p.sky[0]); skyUniforms.horizonColor.value.setHex(p.sky[1]); skyUniforms.bottomColor.value.setHex(p.sky[2]);
  skyDome.visible = false; // outdoor places use their photo-style panorama spheres
  cloudGroup.visible = false;
  if (p.fog) scene.fog = new THREE.Fog(p.fog[0], p.fog[1], p.fog[2]); else scene.fog = null;
  scene.background = new THREE.Color(p.sky[1]);
  sun.intensity = p.sunInt; amb.intensity = p.ambInt;
  // pilot position (slope pilot stands on the crest plateau)
  pilotPos.copy(p.pilot);
  if (key === 'slope') pilotPos.y = slopeHeight(p.pilot.x, pilotPos.z) + 1.7;
  pilotDatum = terrainHeight(pilotPos.x, pilotPos.z);
  // default wind for the new place
  wind.speed = p.wind.speed; wind.from = p.wind.from;
  const ws = $('windSpeed'), wd = $('windDir'), wv = $('windSpeedVal');
  if (ws) ws.value = String(wind.speed); if (wv) wv.textContent = wind.speed + ' m/s'; if (wd) wd.value = wind.from;
  updateWindVec();
  buildThermals();
  resetSim(true);
}
document.querySelectorAll('[data-model]').forEach(el => el.addEventListener('click', () => selectModel(el.getAttribute('data-model'))));
document.querySelectorAll('[data-place]').forEach(el => el.addEventListener('click', () => selectPlace(el.getAttribute('data-place'))));

const camBtn = $('simCamBtn'), zoomBtn = $('simZoomBtn'), ratesBtn = $('simRatesBtn'), pauseBtnTop = $('simPauseBtn'), pauseBtn = $('simPauseBtn2');
function cycleCamera() {
  const modes = ['pilot', 'chase', 'onboard'];
  cameraMode = modes[(modes.indexOf(cameraMode) + 1) % modes.length];
  if (camBtn) camBtn.textContent = 'Camera: ' + cameraMode[0].toUpperCase() + cameraMode.slice(1);
  $('simPipFrame')?.classList.toggle('hidden', !(pipOn && cameraMode === 'pilot'));
  setStatus('Camera: ' + cameraMode + (cameraMode === 'pilot' ? ' — fixed pilot station with zoom window top-left.' : '.'));
}
function toggleZoom() {
  if (cameraMode !== 'pilot') { cycleCamera(); return; }
  const zoomed = fovTarget < 30;
  fovTarget = zoomed ? 55 : 20; fovManual = fovTarget;
  zoomBtn?.classList.toggle('active', !zoomed);
}
function cycleRates() { rateIdx = (rateIdx + 1) % RATES.length; if (ratesBtn) ratesBtn.textContent = 'Rates: ' + RATE_NAMES[rateIdx]; setStatus('Control rates: ' + RATE_NAMES[rateIdx]); }
function cycleFlaps() {
  if (!spec.flaps) { setStatus(spec.name + ' has no flaps.'); return; }
  S.flapIdx = (S.flapIdx + 1) % 3; updateFlapBtn();
}
function updateFlapBtn() { const b = $('simFlapBtn'); if (b) b.textContent = 'Flaps: ' + ['Up', 'Take-off', 'Landing'][S.flapIdx]; }
function toggleBrake() { S.brake = !S.brake; updateBrakeBtn(); setStatus(S.brake ? 'Spoilers/brake out — drag up, lift killed.' : 'Brake stowed.'); }
function updateBrakeBtn() { const b = $('simBrakeBtn'); if (b) { b.textContent = S.brake ? 'Brake: Out' : 'Brake'; b.classList.toggle('active', S.brake); } }
let sticksHidden = false;
function toggleSticks() {
  sticksHidden = !sticksHidden;
  document.querySelectorAll('.sim-stick-wrap').forEach(el => el.style.display = sticksHidden ? 'none' : '');
}
camBtn?.addEventListener('click', cycleCamera);
zoomBtn?.addEventListener('click', toggleZoom);
ratesBtn?.addEventListener('click', cycleRates);
$('simFlapBtn')?.addEventListener('click', cycleFlaps);
$('simBrakeBtn')?.addEventListener('click', toggleBrake);
$('simRestartBtn')?.addEventListener('click', restartFlight);
$('simSoundBtn')?.addEventListener('click', ev => {
  soundOn = !soundOn; ev.currentTarget.textContent = 'Sound: ' + (soundOn ? 'On' : 'Off');
  if (AC && AC._master) AC._master.gain.value = soundOn ? 0.5 : 0;
  if (soundOn) initAudio();
});
pauseBtnTop?.addEventListener('click', () => { initAudio(); togglePause(); });
pauseBtn?.addEventListener('click', () => { initAudio(); togglePause(); });
const windSpeedEl = $('windSpeed'), windDirEl = $('windDir'), windValEl = $('windSpeedVal');
windSpeedEl?.addEventListener('input', () => { wind.speed = parseFloat(windSpeedEl.value); if (windValEl) windValEl.textContent = wind.speed.toFixed(1).replace(/\.0$/, '') + ' m/s'; updateWindVec(); });
windDirEl?.addEventListener('change', () => { wind.from = windDirEl.value; updateWindVec(); });

/* ---------------- cameras ---------------- */
const camPosSm = new THREE.Vector3(), camLookSm = new THREE.Vector3();
let camInit = false;
function computeCamera(dt) {
  const posK = 1 - Math.exp(-dt * 7), lookK = 1 - Math.exp(-dt * 10);
  let targetPos, targetLook;
  if (cameraMode === 'pilot') {
    targetPos = pilotPos;
    targetLook = S.pos;
    camera.fov += (fovTarget - camera.fov) * Math.min(1, dt * 8);
    camera.updateProjectionMatrix();
  } else if (cameraMode === 'chase') {
    basis();
    targetPos = _v1.copy(S.pos).addScaledVector(_fwd, -8.5 * spec.visualScale).addScaledVector(_up, 2.4 * spec.visualScale);
    targetLook = _v2.copy(S.pos).addScaledVector(_fwd, 14);
    camera.fov += (60 - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix();
  } else { // onboard
    basis();
    targetPos = _v1.copy(S.pos).addScaledVector(_up, 0.55 * spec.visualScale).addScaledVector(_fwd, 0.4);
    targetLook = _v2.copy(S.pos).addScaledVector(_fwd, 30);
    camera.fov += (72 - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix();
  }
  if (!camInit) { camPosSm.copy(targetPos); camLookSm.copy(targetLook); camInit = true; }
  if (cameraMode === 'pilot') { camPosSm.copy(targetPos); }
  else camPosSm.lerp(targetPos, posK);
  camLookSm.lerp(targetLook, lookK);
  camera.position.copy(camPosSm);
  camera.up.set(0, 1, 0);
  if (cameraMode === 'onboard') camera.up.copy(_up);
  camera.lookAt(camLookSm);
}
function snapCamera() { camInit = false; computeCamera(0.016); }

/* ---------------- visual surface deflection ---------------- */
function applySurfaces() {
  const sf = planeBuilt.surf;
  const elevDeg = -S.elevIn * 25 * D2R; // rotation.x negative = trailing edge up = nose up
  const ailDeg = 22 * D2R;
  if (sf.elevL) sf.elevL.rotation.x = elevDeg;
  if (sf.elevR) sf.elevR.rotation.x = elevDeg;
  if (sf.ailL) sf.ailL.rotation.x = (S.ailIn) * ailDeg * -1; // roll right: left aileron down... sign set below
  if (sf.ailR) surfFixAil(sf);
  if (sf.rudder) sf.rudder.rotation.y = S.rudIn * 28 * D2R;
  const flapDeg = [0, 0.35, 0.7][S.flapIdx] * 35 * D2R;
  if (sf.flapL) sf.flapL.rotation.x = flapDeg; // flap TE down = positive rotation.x (TE moves down)
  if (sf.flapR) sf.flapR.rotation.x = flapDeg;
}
function surfFixAil(sf) {
  // aileronIn + = roll right: right aileron TE up (rotation.x -), left TE down (rotation.x +)
  if (sf.ailR) sf.ailR.rotation.x = -S.ailIn * 22 * D2R;
  if (sf.ailL) sf.ailL.rotation.x = S.ailIn * 22 * D2R;
}

/* ---------------- resize ---------------- */
function resize() {
  const w = stage.clientWidth || 960, h = stage.clientHeight || 540;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

/* ---------------- environment animation ---------------- */
function animateEnvironment(dt, t) {
  // clouds drift with the wind
  if (cloudGroup.visible) {
    cloudGroup.children.forEach(c => {
      c.position.x += windVecNow.x * dt * 0.55; c.position.z += windVecNow.z * dt * 0.55;
      if (Math.abs(c.position.x) > 900) c.position.x *= -0.95;
      if (Math.abs(c.position.z) > 900) c.position.z *= -0.95;
    });
  }
  // windsock points downwind, droops when calm
  const grp = placeGroups[placeKey];
  const sockPivot = grp && grp.userData.sock && grp.userData.sock.userData.sockPivot;
  if (sockPivot) {
    const targetYaw = wind.speed > 0.2 ? Math.atan2(-windVecNow.z, windVecNow.x) : sockPivot.rotation.y;
    let d = targetYaw - sockPivot.rotation.y;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    sockPivot.rotation.y += d * Math.min(1, dt * 3);
    const droop = clamp01(1 - wind.speed / 7) * 0.85;
    sockPivot.rotation.z = -droop + Math.sin(t * 3.1) * 0.04 * (1 - droop);
  }
  // sky dome follows the action so the gradient is always around us
  skyDome.position.copy(S.pos);
  // thermal motes rise and recycle
  if (thermalPoints && thermalData) {
    const arr = thermalPoints.geometry.attributes.position;
    for (let i = 0; i < thermalData.length; i++) {
      const d = thermalData[i]; const th = thermals[d.t];
      d.y += dt * (2.2 + th.strength);
      if (d.y > 120) d.y = 0;
      const sway = Math.sin(t * 5 + i) * 0.6; // t = elapsed time (animateEnvironment arg)
      arr.setXYZ(i, d.x + sway, th.groundY + d.y, d.z);
    }
    arr.needsUpdate = true;
  }
  // eagles circle their thermals
  birds.forEach(b => {
    b.ang += dt * b.speed * b.dir;
    const r = b.t.r * 0.75;
    const x = b.t.x + Math.cos(b.ang) * r, z = b.t.z + Math.sin(b.ang) * r;
    const h = b.t.groundY + b.h + Math.sin(t * 0.4 + b.ang) * 3;
    b.grp.position.set(x, h, z);
    const tx = b.t.x + Math.cos(b.ang + 0.12 * b.dir) * r, tz = b.t.z + Math.sin(b.ang + 0.12 * b.dir) * r;
    b.grp.lookAt(tx, h, tz);
    b.grp.rotateZ(b.dir * 0.45);
    const flapAmp = 0.12 + Math.max(0, Math.sin(t * 0.35 + b.ang * 3)) * 0.55;
    const f = Math.sin(t * 7 + b.ang * 8) * flapAmp;
    b.wl.rotation.z = f; b.wr.rotation.z = -f;
  });
}

/* ---------------- audio update ---------------- */
function updateAudio() {
  if (!AC || !AC._master) return;
  const tNow = AC.currentTime;
  const rpm = 38 + S.throttleSm * 95 + (S.mode === 'flying' ? S.speedRel * 0.35 : 0);
  engOsc.frequency.setTargetAtTime(rpm, tNow, 0.08);
  AC._sub.frequency.setTargetAtTime(rpm * 0.5, tNow, 0.08);
  engFilter.frequency.setTargetAtTime(320 + S.throttleSm * 950, tNow, 0.1);
  const engVol = spec.thrustMax > 0 ? S.throttleSm * 0.16 : 0;
  engGain.gain.setTargetAtTime(engVol, tNow, 0.09);
  windFilter.frequency.setTargetAtTime(420 + S.speedRel * 26, tNow, 0.15);
  windGain.gain.setTargetAtTime(clamp01(S.speedRel / 46) * 0.12, tNow, 0.15);
}

/* ---------------- main loop ---------------- */
const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  readInputs(dt);
  if (S.mode === 'flying') {
    S.time += dt;
    const sub = Math.max(1, Math.min(6, Math.ceil(dt / 0.008)));
    const sdt = dt / sub;
    for (let i = 0; i < sub && S.mode === 'flying'; i++) physicsStep(sdt);
    if (S.mode === 'flying' && S.wasAirborne && S.onGround && Math.hypot(S.vel.x, S.vel.z) < 0.35 && S.speedRel < 0.8 && S.time > 2) finishLanding();
  } else if (S.mode === 'crashed') {
    if (S.crashSpin > 0.02) {
      _dq.setFromAxisAngle(S.crashAxis, S.crashSpin * dt); S.quat.multiply(_dq).normalize();
      S.crashSpin *= Math.exp(-dt * 2.2);
    }
  }
  // place the model; prop spin; wheel roll
  planeBuilt.group.position.copy(S.pos);
  planeBuilt.group.quaternion.copy(S.quat);
  if (planeBuilt.prop) {
    S.propAngle -= (3 + S.throttleSm * 130) * dt * (S.mode === 'ready' || S.mode === 'paused' ? 0.4 : 1);
    planeBuilt.prop.rotation.z = S.propAngle;
    if (planeBuilt.propDisc) planeBuilt.propDisc.material.opacity = S.throttleSm * 0.30;
    planeBuilt.prop.visible = !(planeBuilt.propDisc && planeBuilt.propDisc.material.opacity > 0.18);
  }
  if (S.onGround && planeBuilt.wheels.length) {
    const vf = Math.hypot(S.vel.x, S.vel.z);
    planeBuilt.wheels.forEach(w => { w.rotation.x -= vf * dt * 2.2; });
  }
  applySurfaces();
  updateStickKnobsFromKeys();
  animateEnvironment(dt, t);
  computeCamera(Math.max(dt, 0.001));
  // sun shadow follows the plane
  sun.position.copy(S.pos).addScaledVector(sunDir, 160);
  sun.target.position.copy(S.pos); sun.target.updateMatrixWorld();
  updateHUD(dt);
  updateAudio();
  // render main view
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, w, h);
  renderer.render(scene, camera);
  // zoom picture-in-picture (telephoto from the pilot's shoulder, as in PicaSim)
  if (pipOn && cameraMode === 'pilot') {
    const pw = w * 0.27, ph = h * 0.30, px = 12, py = h - 12 - ph;
    pipCam.aspect = pw / ph; pipCam.updateProjectionMatrix();
    // telephoto camera parked a few metres from the model, on the pilot's side (PicaSim's zoom window)
    _v1.copy(pilotPos).sub(S.pos);
    const pipDist = _v1.length();
    const pipMin = spec.span * spec.visualScale * 1.9; // frame the whole span, glider included
    _v1.normalize().multiplyScalar(clamp(pipDist * 0.32, pipMin, 24));
    pipCam.position.copy(S.pos).add(_v1); pipCam.position.y += 1.2;
    pipCam.up.set(0, 1, 0); pipCam.lookAt(S.pos);
    renderer.setScissorTest(true);
    renderer.setScissor(px, py, pw, ph);
    renderer.setViewport(px, py, pw, ph);
    renderer.render(scene, pipCam);
    renderer.setScissorTest(false);
  }
}

/* ---------------- init ---------------- */
selectPlace('meadow');
selectModel('v2');
resize();
snapCamera();
showReady();
requestAnimationFrame(() => { resize(); snapCamera(); });
tick();
