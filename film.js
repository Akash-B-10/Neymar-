import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WORDS, CHUNKS, ENV, AUDIO_DUR, LINES } from './data.js';
let T = 0;

const W = 720, H = 1280, V3 = THREE.Vector3, PI = Math.PI;
const out = document.getElementById('out'), octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W * 1.5, H * 1.5); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 800);
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- look ----------
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([95, 165, 225, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const mc = {}; const toon = c => mc[c] ??= new THREE.MeshToonMaterial({ color: c, gradientMap: grad });
const oc = {};
function olMat(th) {
  if (oc[th]) return oc[th];
  const m = new THREE.MeshBasicMaterial({ color: 0x14141c, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'ol' + th; return oc[th] = m;
}
function M(geo, c, th = 0.025, mat) {
  const m = new THREE.Mesh(geo, mat || toon(c)); m.castShadow = true; m.receiveShadow = true;
  if (th > 0) { const o = new THREE.Mesh(geo, olMat(th)); o.castShadow = false; o.userData.ol = true; m.add(o); }
  return m;
}
const RB = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
const SPH = (r, s = 18) => new THREE.SphereGeometry(r, s, Math.round(s * 0.75));
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- expressive 2D faces ----------
function drawSpideyMask(g, o) {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(220,34,46,0.45)'; g.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * 2 * PI;
    g.beginPath(); g.moveTo(128, 120); g.lineTo(128 + Math.cos(a) * 180, 120 + Math.sin(a) * 180); g.stroke();
  }
  for (const r of [48, 92, 136]) { g.beginPath(); g.arc(128, 120, r, 0, 2 * PI); g.stroke(); }
  const expr = o.expr ?? 'normal';
  const drawLens = (side) => {
    g.save(); g.translate(128 + side * 52, 114); g.scale(side, 1);
    let topY = -36, botY = 30;
    if (expr === 'wide' || expr === 'panic') { topY = -48; botY = 38; }
    if (expr === 'squint' || expr === 'angry') { topY = -14; botY = 24; }
    if (expr === 'happy' || expr === 'grin') { topY = -32; botY = 12; }
    g.beginPath();
    g.moveTo(-26, 6); g.quadraticCurveTo(-8, topY - 8, 38, topY);
    g.quadraticCurveTo(44, 8, 22, botY); g.quadraticCurveTo(-12, botY + 4, -26, 6); g.closePath();
    g.fillStyle = '#ffffff'; g.fill();
    g.lineWidth = 14; g.strokeStyle = '#e6222e'; g.lineJoin = 'round'; g.stroke();
    g.restore();
  };
  drawLens(-1); drawLens(1);
  if (o.sweat) {
    g.fillStyle = '#62d4ff'; g.strokeStyle = '#14141c'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(212, 34); g.quadraticCurveTo(228, 68, 212, 76); g.quadraticCurveTo(196, 68, 212, 34); g.fill(); g.stroke();
  }
}

function drawHumanFace(g, o) {
  g.clearRect(0, 0, 256, 256);
  const ey = 104, ex = 50;
  const eye = (x) => {
    const t = o.eyes ?? 'normal';
    g.fillStyle = '#16161c'; g.strokeStyle = '#16161c'; g.lineCap = 'round';
    if (t === 'happy') { g.lineWidth = 11; g.beginPath(); g.arc(x, ey + 10, 18, PI * 1.1, PI * 1.9); g.stroke(); return; }
    if (t === 'closed') { g.lineWidth = 10; g.beginPath(); g.moveTo(x - 18, ey); g.lineTo(x + 18, ey); g.stroke(); return; }
    if (t === 'wide' || t === 'panic') {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, ey, 26, 30, 0, 0, 2 * PI); g.fill(); g.lineWidth = 5; g.stroke();
      g.fillStyle = '#16161c'; g.beginPath(); g.arc(x, ey, 9, 0, 2 * PI); g.fill(); return;
    }
    g.beginPath(); g.ellipse(x, ey, 14, 20, 0, 0, 2 * PI); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 4, ey - 7, 5, 0, 2 * PI); g.fill();
  };
  eye(128 - ex); eye(128 + ex);
  const br = o.brow; g.strokeStyle = '#16161c'; g.lineWidth = 10; g.lineCap = 'round';
  if (br) {
    for (const s of [-1, 1]) {
      const x = 128 + s * ex; let yi = 0, yo = 0;
      if (br === 'angry') { yi = 12; yo = -6; } if (br === 'sad') { yi = -12; yo = 6; } if (br === 'up') yi = yo = -10;
      g.beginPath(); g.moveTo(x - s * 20, 62 + yi); g.lineTo(x + s * 20, 62 + yo); g.stroke();
    }
  }
  const my = 176, m = o.mouth ?? 'smile';
  g.fillStyle = '#3a1418'; g.strokeStyle = '#16161c'; g.lineWidth = 9;
  if (m === 'smile') { g.beginPath(); g.arc(128, my - 20, 28, PI * 0.2, PI * 0.8); g.stroke(); }
  if (m === 'smirk') { g.beginPath(); g.moveTo(106, my + 4); g.quadraticCurveTo(134, my + 6, 156, my - 12); g.stroke(); }
  if (m === 'frown') { g.beginPath(); g.arc(128, my + 24, 28, PI * 1.2, PI * 1.8); g.stroke(); }
  if (m === 'laugh' || m === 'open') { g.beginPath(); g.ellipse(128, my, 24, 20, 0, 0, 2 * PI); g.fill(); g.stroke(); }
  if (o.beard) {
    g.strokeStyle = '#241a12'; g.lineWidth = 12;
    g.beginPath(); g.arc(128, my - 8, 56, PI * 0.18, PI * 0.82); g.stroke();
  }
}

function faceSlot(size, z, y, drawFn) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), basic(0xffffff, { map: tex, transparent: true, alphaTest: 0.05 }));
  mesh.position.set(0, y, z);
  const set = (o = {}) => { drawFn(c.getContext('2d'), o); tex.needsUpdate = true; };
  set(); return { mesh, set };
}

// ---------- REALISTIC SPIDER-MAN KID (#10 BRAZIL JERSEY) + CAST ----------
const ACT = [];

const brazilJerseyTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#f6d21f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#128a3e'; g.lineWidth = 34; g.beginPath(); g.moveTo(150, 0); g.lineTo(256, 120); g.lineTo(362, 0); g.stroke();
  g.fillStyle = '#128a3e'; g.beginPath(); g.roundRect(310, 145, 76, 92, 16); g.fill();
  g.fillStyle = '#f6d21f'; g.beginPath(); g.moveTo(348, 160); g.lineTo(376, 191); g.lineTo(348, 222); g.lineTo(320, 191); g.closePath(); g.fill();
  g.fillStyle = '#1c4da8'; g.beginPath(); g.arc(348, 191, 16, 0, 2 * PI); g.fill();
  g.fillStyle = '#128a3e'; g.font = '900 130px InterB, Arial Black, sans-serif'; g.textAlign = 'center'; g.fillText('10', 210, 330);
  g.fillStyle = '#128a3e'; g.fillRect(0, h - 28, w, 28);
});

const blackWebSleeveTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#15161e'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#d4222e'; g.lineWidth = 4;
  for (let y = 32; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let x = 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
});

function makeSpiderManKid() {
  const root = new THREE.Group(); root.name = 'spiderKid';
  const hips = new THREE.Group(); hips.position.y = 1.05; root.add(hips);
  const legs = [];
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.28 * s, 0, 0); hips.add(p);
    const leg = M(RB(0.56, 0.98, 0.58, 0.12), 0x161820); leg.position.y = -0.45; p.add(leg);
    const sole = M(RB(0.56, 0.12, 0.72, 0.04), 0xf4f6fa, 0.015); sole.position.set(0, -1.0, 0.08); p.add(sole);
    const upper = M(RB(0.54, 0.18, 0.66, 0.06), 0x181920, 0.015); upper.position.set(0, -0.88, 0.06); p.add(upper);
    const redAcc = M(RB(0.55, 0.1, 0.28, 0.03), 0xd92632, 0.01); redAcc.position.set(0, -0.88, 0.26); p.add(redAcc);
    legs.push(p);
  }
  const torso = new THREE.Group(); hips.add(torso);
  const jerseyMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: brazilJerseyTex, gradientMap: grad });
  const body = M(RB(1.08, 1.04, 0.64, 0.14), 0xf6d21f, 0.025, jerseyMat); body.position.y = 0.5; torso.add(body);
  const arms = [];
  const webMat = new THREE.MeshToonMaterial({ color: 0xffffff, map: blackWebSleeveTex, gradientMap: grad });
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.78 * s, 0.9, 0); torso.add(p);
    const ssSlv = M(RB(0.48, 0.36, 0.50, 0.1), 0xf6d21f, 0.02); ssSlv.position.y = -0.14; p.add(ssSlv);
    const gBand = M(RB(0.49, 0.08, 0.51, 0.03), 0x128a3e, 0.01); gBand.position.y = -0.32; p.add(gBand);
    const arm = M(RB(0.40, 0.62, 0.42, 0.1), 0x15161e, 0.02, webMat); arm.position.y = -0.58; p.add(arm);
    const hand = M(RB(0.38, 0.26, 0.40, 0.1), 0x15161e, 0.02); hand.position.y = -0.94; p.add(hand);
    arms.push(p);
  }
  const head = new THREE.Group(); head.position.y = 1.02; torso.add(head);
  const hm = M(RB(0.86, 0.84, 0.84, 0.22), 0x14151c); hm.position.y = 0.44; head.add(hm);
  const face = faceSlot(0.80, 0.426, 0.44, (g, o) => drawSpideyMask(g, o)); head.add(face.mesh);
  const cap = new THREE.Group();
  const crown = M(RB(0.92, 0.34, 0.92, 0.16), 0x141a2e, 0.022); crown.position.y = 0.14; cap.add(crown);
  const brim = M(RB(0.94, 0.06, 0.58, 0.02), 0x0f1424, 0.018); brim.position.set(0, 0.0, 0.58); cap.add(brim);
  cap.position.set(0, 0.78, -0.02); cap.rotation.set(-0.08, 0.12, -0.14); head.add(cap);

  const rig = { root, hips, torso, head, arms, legs, cap, kind: 'human' };
  rig.pose = (p = {}) => {
    arms[0].rotation.set(p.aLx ?? 0, 0, p.aLz ?? 0.08); arms[1].rotation.set(p.aRx ?? 0, 0, -(p.aRz ?? 0.08));
    legs[0].rotation.set(p.lL ?? 0, 0, p.lLz ?? 0); legs[1].rotation.set(p.lR ?? 0, 0, -(p.lRz ?? 0));
    torso.rotation.set(p.tx ?? 0, p.ty ?? 0, p.tz ?? 0); head.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0);
    hips.position.y = 1.05 + (p.y ?? 0);
  };
  rig.face = o => face.set(o || {});
  rig.pose(); ACT.push(rig); scene.add(root); return rig;
}

function makeHuman(o) {
  const skin = o.skin ?? 0xf1c27d, root = new THREE.Group(); root.name = o.name;
  const hips = new THREE.Group(); hips.position.y = 1.05; root.add(hips);
  const legs = [];
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.25 * s, 0, 0); hips.add(p);
    const leg = M(RB(0.46, 1.0, 0.48, 0.1), o.pants); leg.position.y = -0.46; p.add(leg);
    const sh = M(RB(0.5, 0.2, 0.64, 0.08), o.shoe ?? 0x222228); sh.position.set(0, -0.95, 0.07); p.add(sh); legs.push(p);
  }
  const torso = new THREE.Group(); hips.add(torso);
  const body = M(RB(1.02, 1.0, 0.58, 0.14), o.shirt); body.position.y = 0.5; torso.add(body);
  if (o.sash) { const sa = M(RB(0.16, 1.2, 0.62, 0.04), o.sash, 0.015); sa.position.set(0, 0.5, 0.01); sa.rotation.z = 0.7; torso.add(sa); }
  const arms = [];
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(0.74 * s, 0.9, 0); torso.add(p);
    const a = M(RB(0.42, 0.88, 0.44, 0.12), o.sleeve ?? o.shirt); a.position.y = -0.36; p.add(a);
    const h = M(RB(0.38, 0.26, 0.4, 0.1), o.glove ?? skin); h.position.y = -0.9; p.add(h);
    arms.push(p);
  }
  const head = new THREE.Group(); head.position.y = 1.0; torso.add(head);
  const hm = M(RB(0.86, 0.82, 0.82, 0.22), skin); hm.position.y = 0.43; head.add(hm);
  const face = faceSlot(0.78, 0.418, 0.42, (g, f) => drawHumanFace(g, f)); head.add(face.mesh);
  const hair = o.hair ?? 0x2b1e14;
  const top = M(RB(0.94, 0.28, 0.9, 0.12), hair); top.position.set(0, 0.88, -0.02); head.add(top);
  const back = M(RB(0.94, 0.56, 0.24, 0.1), hair); back.position.set(0, 0.62, -0.36); head.add(back);
  let hood = null;
  if (o.hasHood) {
    hood = M(RB(1.08, 1.02, 0.98, 0.18), 0x1e222c, 0.025); hood.position.set(0, 0.52, -0.06); head.add(hood);
  }
  if (o.hat === 'top') {
    const hat = new THREE.Group();
    hat.add(M(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 20), 0x1d1d26));
    const cr = M(new THREE.CylinderGeometry(0.4, 0.42, 0.62, 20), 0x1d1d26); cr.position.y = 0.32; hat.add(cr);
    hat.position.y = 0.88; head.add(hat);
  }
  const rig = { root, hips, torso, head, arms, legs, hood, kind: 'human' };
  rig.pose = (p = {}) => {
    arms[0].rotation.set(p.aLx ?? 0, 0, p.aLz ?? 0.08); arms[1].rotation.set(p.aRx ?? 0, 0, -(p.aRz ?? 0.08));
    legs[0].rotation.set(p.lL ?? 0, 0, p.lLz ?? 0); legs[1].rotation.set(p.lR ?? 0, 0, -(p.lRz ?? 0));
    torso.rotation.set(p.tx ?? 0, p.ty ?? 0, p.tz ?? 0); head.rotation.set(p.hx ?? 0, p.hy ?? 0, p.hz ?? 0);
    hips.position.y = 1.05 + (p.y ?? 0);
  };
  rig.face = f => face.set(f || {});
  rig.pose(); ACT.push(rig); scene.add(root); return rig;
}

// ---------- sky & lighting ----------
const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), basic(0xffffff, { side: THREE.BackSide, fog: false })); scene.add(sky);
const skyTex = {};
for (const [k, top, mid, bot] of [
  ['day', '#3b96e8', '#8dcbf4', '#e4f4fb'],
  ['gold', '#ea7b46', '#f7b16a', '#ffe6b8'],
  ['night', '#070d1e', '#101d38', '#1b2d4e'],
  ['stadium', '#081228', '#14284c', '#2a4674']
]) {
  skyTex[k] = canvasTex(16, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(0.45, mid); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
const hemi = new THREE.HemisphereLight(0xffffff, 0x806a50, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 120 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun); scene.add(sun.target);
const lampLight = new THREE.PointLight(0xffe29a, 0, 18, 1.4); scene.add(lampLight);

function mood(k) {
  sky.material.map = skyTex[k]; sky.material.needsUpdate = true;
  const L = {
    day:     [0xd6ecff, 0x7c8a5a, 1.15, 0xffffff, 2.3, [18, 30, 16], 1.12],
    gold:    [0xffd6a0, 0x6a4c36, 1.05, 0xffc07c, 2.3, [-22, 12, 14], 1.12],
    night:   [0x4c6aa0, 0x1a2033, 0.65, 0x99bbff, 1.1, [-16, 24, 12], 0.98],
    stadium: [0x88b4ff, 0x203428, 0.90, 0xe8f4ff, 1.9, [0, 26, 12], 1.08]
  }[k];
  hemi.color.set(L[0]); hemi.groundColor.set(L[1]); hemi.intensity = L[2];
  sun.color.set(L[3]); sun.intensity = L[4]; sun.position.set(...L[5]); sun.target.position.set(0, 0, 0);
  renderer.toneMappingExposure = L[6];
}

// ---------- FOOTBALL STADIUM & TOWN PITCH ----------
const pitch = new THREE.Group(); scene.add(pitch);
const turf = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), toon(0x3ba644)); turf.rotation.x = -PI / 2; turf.receiveShadow = true; pitch.add(turf);
// White pitch lines
const lineMat = basic(0xffffff);
const penaltyBox = new THREE.Mesh(new THREE.RingGeometry(4.5, 4.7, 32), lineMat); penaltyBox.rotation.x = -PI / 2; penaltyBox.position.set(0, 0.02, 1.0); pitch.add(penaltyBox);
const goalLine = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.22), lineMat); goalLine.rotation.x = -PI / 2; goalLine.position.set(0, 0.02, -7.5); pitch.add(goalLine);

// Goal Frame (at z = -7.5)
const goal = new THREE.Group(); goal.position.set(0, 0, -7.5); pitch.add(goal);
{ const postL = M(new THREE.CylinderGeometry(0.14, 0.14, 4.2, 12), 0xffffff, 0.02); postL.position.set(-4.2, 2.1, 0); goal.add(postL);
  const postR = M(new THREE.CylinderGeometry(0.14, 0.14, 4.2, 12), 0xffffff, 0.02); postR.position.set(4.2, 2.1, 0); goal.add(postR);
  const bar = M(new THREE.CylinderGeometry(0.14, 0.14, 8.6, 12), 0xffffff, 0.02); bar.rotation.z = PI / 2; bar.position.set(0, 4.2, 0); goal.add(bar);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.2), basic(0xdce6f2, { transparent: true, opacity: 0.35, side: THREE.DoubleSide })); net.position.set(0, 2.1, -1.2); goal.add(net); }

// Stadium stands & floodlights behind the goal
for (const sx of [-13, 13]) {
  const stand = M(RB(8, 7, 16, 0.2), 0x3a4254, 0.05); stand.position.set(sx, 3.5, -6); pitch.add(stand);
  const pole = M(new THREE.CylinderGeometry(0.22, 0.28, 15, 10), 0x222630, 0.03); pole.position.set(sx, 7.5, -10); pitch.add(pole);
  const flood = new THREE.Mesh(RB(3.2, 1.4, 0.4, 0.05), basic(0xfffbe0)); flood.position.set(sx, 14.8, -9.6); pitch.add(flood);
}

// Streetlamp for Neymar reveal at the stadium gate
const streetLamp = new THREE.Group(); streetLamp.position.set(-2.6, 0, -1.5); pitch.add(streetLamp);
{ const p = M(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 10), 0x22242c, 0.02); p.position.y = 3.1; streetLamp.add(p);
  const bulb = new THREE.Mesh(SPH(0.45, 14), basic(0xffe69c)); bulb.position.set(0.5, 6.1, 0); streetLamp.add(bulb); }

// ---------- PROPS ----------
// Soccer ball
const ballTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#181820';
  for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) { g.beginPath(); g.arc(x + (y % 128 ? 32 : 0), y, 16, 0, 2 * PI); g.fill(); }
});
const ball = M(SPH(0.36, 16), 0xffffff, 0.02, new THREE.MeshToonMaterial({ color: 0xffffff, map: ballTex, gradientMap: grad }));
scene.add(ball);

// Signed #10 Brazil jersey prop
const signedJersey = M(RB(0.95, 1.05, 0.14, 0.04), 0xf6d21f, 0.02, new THREE.MeshToonMaterial({ color: 0xffffff, map: brazilJerseyTex, gradientMap: grad }));
scene.add(signedJersey);

// Broom prop for groundskeeper
const broom = new THREE.Group();
{ const st = M(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), 0x8c5a32, 0.01); st.position.y = 1.1; broom.add(st);
  const br = M(RB(0.65, 0.35, 0.18, 0.04), 0xd4a44a, 0.015); br.position.y = 0.18; broom.add(br); }
scene.add(broom);

// ---------- CAST ----------
const kid = makeSpiderManKid();
const argKid = makeHuman({ name: 'argKid', shirt: 0x52b8f5, pants: 0x1c202a, hair: 0x2a1a10, skin: 0xf4cfa8 });
const porKid = makeHuman({ name: 'porKid', shirt: 0xc8242e, pants: 0x126e36, hair: 0x1a1816, skin: 0xe6b88a });
const mayor = makeHuman({ name: 'mayor', shirt: 0x222234, pants: 0x222234, hair: 0xa0a0a8, hat: 'top', sash: 0xd63031, skin: 0xf0c49a });
const rivalCap = makeHuman({ name: 'rivalCap', shirt: 0x1e222e, pants: 0x14161e, hair: 0x18181e, skin: 0xdca472 });
const rivalDef = makeHuman({ name: 'rivalDef', shirt: 0x1e222e, pants: 0x14161e, hair: 0x2c2018, skin: 0xf0c49a });
const keeper = makeHuman({ name: 'keeper', shirt: 0xff6b2b, pants: 0x181a22, glove: 0x52ff7a, hair: 0x3a2414, skin: 0xf4cfa8 });
const neymar = makeHuman({ name: 'neymar', shirt: 0x1e222c, pants: 0x181a22, hair: 0x1c140e, skin: 0xd8a274, hasHood: true });

// ---------- helpers ----------
function put(a, x, y, z, ry = 0, s = 1) { const o = a.root || a; o.visible = true; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); return a; }
function ptsBox(pts, pad = 0) { const b = new THREE.Box3(); pts.forEach(p => b.expandByPoint(Array.isArray(p) ? new V3(...p) : p)); return b.expandByScalar(pad); }
const SAFE = { x: 0.86, top: 0.86, bot: -0.31 }, SHIFT = (SAFE.top + SAFE.bot) / 2, HALFY = (SAFE.top - SAFE.bot) / 2;
function setProj(fov) { camera.fov = fov; camera.aspect = W / H; camera.updateProjectionMatrix(); camera.projectionMatrix.elements[9] = -SHIFT; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
function basis(f, roll) { let up = new V3(0, 1, 0); if (Math.abs(f.y) > 0.995) up.set(0, 0, -1); const r = new V3().crossVectors(f, up).normalize(); const u = new V3().crossVectors(r, f).normalize(); if (roll) { r.applyAxisAngle(f, roll); u.applyAxisAngle(f, roll); } return { r, u }; }
const MIN_CAM_Y = 0.45;
function fit0(box, { yaw = 0, pitch = 0.1, zoom = 1, fov = 38, roll = 0 } = {}) {
  const c = box.getCenter(new V3()); const dir = new V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); const f = dir.clone().negate(); const { r, u } = basis(f, roll);
  const cs = []; for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) cs.push(new V3(x, y, z));
  const ty = Math.tan(fov * PI / 360), tx = ty * W / H;
  const ok = d => { const cp = c.clone().addScaledVector(dir, d); for (const p of cs) { const v = p.clone().sub(cp); const z = v.dot(f); if (z < 0.05) return false; if (Math.abs(v.dot(r) / (z * tx)) > SAFE.x || Math.abs(v.dot(u) / (z * ty)) > HALFY) return false; } return true; };
  let lo = 0.05, hi = 200; for (let i = 0; i < 45; i++) { const m = (lo + hi) / 2; ok(m) ? hi = m : lo = m; }
  return { pos: c.clone().addScaledVector(dir, hi * Math.max(1, zoom)), look: c, up: u, fov };
}
function fit(box, opts = {}) {
  let o = { ...opts }, r;
  for (let i = 0; i < 30; i++) { r = fit0(box, o); if (r.pos.y >= MIN_CAM_Y || (o.pitch ?? 0.1) >= 0.02) break; o.pitch = (o.pitch ?? 0.1) * 0.88 + 0.004; }
  if (r.pos.y < MIN_CAM_Y) r.pos.y = MIN_CAM_Y;
  return r;
}
function applyCam(c) {
  c.pos.x = Math.max(-10.0, Math.min(10.0, c.pos.x));
  c.pos.z = Math.max(-6.5, Math.min(18.0, c.pos.z));
  camera.position.copy(c.pos); camera.up.copy(c.up); camera.lookAt(c.look); setProj(c.fov);
}
const ss = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
const cl = x => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const DEF = { yaw: 0, pitch: 0.1, zoom: 1, fov: 40, roll: 0 };
function mv(box, k, a, b = {}, hand = 0) {
  const q = ss(k), o = {};
  for (const key in DEF) { const va = a[key] ?? DEF[key], vb = b[key] ?? va; o[key] = va + (vb - va) * q; }
  if (hand) { o.yaw += Math.sin(T * 1.4) * 0.025 * hand; o.pitch += Math.sin(T * 1.8 + 1) * 0.018 * hand; }
  return fit(box, o);
}
function shk(c, amp) { if (amp > 0) c.pos.add(new V3((hash(T * 97.3) - 0.5) * amp, (hash(T * 89.1 + 3) - 0.5) * amp, (hash(T * 83.7 + 7) - 0.5) * amp)); return c; }
const walk = (t, amp = 0.55, f = 10) => ({ lL: Math.sin(t * f) * amp, lR: -Math.sin(t * f) * amp, aLx: -Math.sin(t * f) * amp * 0.8, aRx: Math.sin(t * f) * amp * 0.8 });

// ---------- EXTRA VFX OVERLAYS ----------
function vignette(alpha = 0.32) {
  const g = octx, gr = g.createRadialGradient(W / 2, H * 0.45, H * 0.24, W / 2, H * 0.45, H * 0.72);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${alpha})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function rainStorm(t) {
  const g = octx; g.save(); g.strokeStyle = 'rgba(180,225,255,0.52)'; g.lineWidth = 3;
  for (let i = 0; i < 75; i++) {
    const x = ((hash(i * 3.1) * W + t * 280) % (W + 80)) - 40;
    const y = ((hash(i * 7.7) * H + t * 1400) % (H + 80)) - 40;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 16, y + 48); g.stroke();
  }
  g.restore();
}
function sparkles(cx, cy, t, col = '#ffe44a', n = 10) {
  const g = octx; g.save(); g.fillStyle = col; g.strokeStyle = '#181820'; g.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const a = i / n * 2 * PI + t * 1.6, r = 75 + Math.sin(t * 5 + i) * 32;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, s = 9 + Math.sin(t * 8 + i * 2) * 5;
    g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.35, y - s * 0.35); g.lineTo(x + s, y); g.lineTo(x + s * 0.35, y + s * 0.35);
    g.lineTo(x, y + s); g.lineTo(x - s * 0.35, y + s * 0.35); g.lineTo(x - s, y); g.lineTo(x - s * 0.35, y - s * 0.35); g.closePath();
    g.fill(); g.stroke();
  }
  g.restore();
}
function confetti(t) {
  const g = octx, cols = ['#f6d21f', '#128a3e', '#34c3ff', '#ffffff', '#ff4fa3'];
  for (let i = 0; i < 80; i++) {
    g.save(); g.translate(hash(i * 7) * W, ((hash(i * 11) * H + t * 240) % H)); g.rotate(t * 4 + i);
    g.fillStyle = cols[i % 5]; g.fillRect(-7, -4, 14, 8); g.restore();
  }
}
function speedLines(cx = W / 2, cy = H * 0.44, col = 'rgba(255,230,80,0.48)') {
  const g = octx; g.strokeStyle = col;
  for (let i = 0; i < 40; i++) {
    const a = hash(i + 200) * 2 * PI, r0 = 230 + hash(i + 300) * 180, r1 = r0 + 180 + hash(i + 400) * 220;
    g.lineWidth = 2 + hash(i + 500) * 4; g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
  }
}
function flash(a, col = '255,250,230') { octx.fillStyle = `rgba(${col},${a})`; octx.fillRect(0, 0, W, H); }

function caption(t) {
  let ci = -1; for (let i = 0; i < CHUNKS.length; i++) if (CHUNKS[i][0] <= t + 0.02) ci = i; if (ci < 0) return;
  const [c0, c1, idx] = CHUNKS[ci]; if (t > c1 + 0.6 && (ci + 1 >= CHUNKS.length || CHUNKS[ci + 1][0] > t + 0.6)) return;
  const words = idx.map(i => WORDS[i]); let act = 0; words.forEach((w, i) => { if (w[0] <= t) act = i; });
  let px = 60; const g = octx;
  const meas = () => { g.font = `900 ${px}px InterB, Arial Black, sans-serif`; return words.map(w => g.measureText(w[2].toUpperCase()).width); };
  let ws = meas(), gap = 30, tot = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
  while (tot > W - 70) { px -= 4; ws = meas(); tot = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1); }
  let x = (W - tot) / 2; const y = 945; g.textBaseline = 'middle'; g.lineJoin = 'round';
  words.forEach((w, i) => {
    const s = i === act ? 1.08 : 1; g.save(); g.translate(x + ws[i] / 2, y); g.scale(s, s); g.textAlign = 'center';
    g.lineWidth = 16; g.strokeStyle = '#121218'; g.strokeText(w[2].toUpperCase(), 0, 0);
    g.fillStyle = i === act ? '#ffd21f' : '#ffffff'; g.fillText(w[2].toUpperCase(), 0, 0); g.restore(); x += ws[i] + gap;
  });
}

// ---------- reset ----------
function reset() {
  ACT.forEach(a => { a.root.visible = false; a.root.position.set(0, 0, 0); a.root.rotation.set(0, 0, 0); a.root.scale.setScalar(1); a.pose(); a.face({}); });
  ball.visible = false; signedJersey.visible = false; broom.visible = false; streetLamp.visible = false;
  neymar.hood.visible = true; lampLight.intensity = 0;
  mood('day');
}

// ---------- 25 SHOTS synced to LINES ----------
const L = (i, fb) => (typeof LINES !== 'undefined' && LINES[i]) ? LINES[i][0] : fb;
const S = [];
const shot = (t0, t1, fn) => S.push({ t0, t1, fn });

// 0. "In this town, nobody likes Neymar, except me."
shot(L(0, 0.0), L(1, 3.2), (u, t, k) => {
  mood('day');
  put(kid, 0, 0, 2.0, 0); kid.pose({ aRx: -1.4 }); kid.face({ expr: 'happy' });
  put(ball, 0.72, 2.3 + Math.sin(t * 10) * 0.12, 2.5, 0); ball.rotation.y = t * 12;
  put(argKid, -2.4, 0, 1.0, 0.4); argKid.face({ eyes: 'normal', mouth: 'frown', brow: 'angry' });
  put(porKid, 2.4, 0, 1.0, -0.4); porKid.face({ eyes: 'normal', mouth: 'frown', brow: 'angry' });
  return {
    cam: mv(ptsBox([[-3.0, 0, 0.4], [3.0, 3.6, 3.0]]), k, { yaw: -0.12, pitch: 0.08, zoom: 1.0, fov: 44 }, { yaw: 0.12, pitch: 0.06, zoom: 0.94, fov: 42 }),
    fx: () => { sparkles(W * 0.56, H * 0.44, t, '#f6d21f', 8); }
  };
});

// 1. "Every street corner has giant posters of Messi and Ronaldo."
shot(L(1, 3.2), L(2, 6.8), (u, t, k) => {
  mood('day');
  put(argKid, -1.4, 0, 1.8, 0.2); argKid.pose({ aLx: -1.2, aRx: -1.2 }); argKid.face({ eyes: 'happy', mouth: 'laugh' });
  put(porKid, 1.4, 0, 1.8, -0.2); porKid.pose({ aLx: -1.2, aRx: -1.2 }); porKid.face({ eyes: 'happy', mouth: 'laugh' });
  return { cam: mv(ptsBox([[-2.6, 0, 0.8], [2.6, 3.4, 2.8]]), k, { yaw: 0.14, pitch: 0.08, zoom: 1.0, fov: 42 }, { yaw: -0.14, pitch: 0.08, zoom: 0.96, fov: 42 }) };
});

// 2. "At recess, kids wear Argentina blue and Portugal red, and if you even try a rainbow flick on the playground, the whole crowd boos and calls you a show-off."
shot(L(2, 6.8), L(3, 15.2), (u, t, k) => {
  mood('day');
  put(kid, 0, 0, 2.0, 0); kid.pose({ lR: -0.9, aLx: -0.6, aRx: -0.6 }); kid.face({ expr: 'wide', sweat: true });
  put(ball, 0, 0.4 + Math.sin(k * PI) * 2.8, 2.0, 0);
  put(argKid, -2.2, 0, 1.4, 0.45); argKid.pose({ aLx: -1.3 }); argKid.face({ eyes: 'wide', mouth: 'open', brow: 'angry' });
  put(porKid, 2.2, 0, 1.4, -0.45); porKid.pose({ aRx: -1.3 }); porKid.face({ eyes: 'wide', mouth: 'open', brow: 'angry' });
  return { cam: mv(ptsBox([[-3.0, 0, 0.6], [3.0, 3.8, 3.0]]), k, { yaw: -0.16, pitch: 0.10, zoom: 1.0, fov: 46 }, { yaw: 0.16, pitch: 0.08, zoom: 0.96, fov: 46 }) };
});

// 3. "The mayor even banned yellow jerseys from the town stadium. Everyone said skill moves were useless."
shot(L(3, 15.2), L(4, 21.0), (u, t, k) => {
  mood('day');
  put(mayor, 0, 0, 1.8, 0); mayor.pose({ aRx: -1.4, aLx: -0.4 }); mayor.face({ eyes: 'wide', mouth: 'open', brow: 'angry' });
  return { cam: mv(ptsBox([[-1.8, 0, 0.8], [1.8, 3.6, 2.8]]), k, { yaw: 0.14, pitch: -0.04, zoom: 1.0, fov: 40 }, { yaw: -0.14, pitch: -0.06, zoom: 0.92, fov: 38 }) };
});

// 4. "But me? I wore my bright yellow number ten Brazil jersey over my black Spider-Man suit every single day."
shot(L(4, 21.0), L(5, 27.5), (u, t, k) => {
  mood('gold');
  put(kid, 0, 0, 2.0, lerp(-0.4, 0.4, ss(k))); kid.pose({ aLx: -0.35, aRx: -0.35 }); kid.face({ expr: 'happy' });
  return {
    cam: mv(ptsBox([[-1.5, 0, 1.2], [1.5, 3.5, 2.8]]), k, { yaw: -0.16, pitch: 0.08, zoom: 1.0, fov: 40 }, { yaw: 0.16, pitch: 0.06, zoom: 0.88, fov: 36 }),
    fx: () => { sparkles(W * 0.5, H * 0.5, t, '#f6d21f', 10); }
  };
});

// 5. "The other kids laughed, kicked my ball into the mud, and told me I'd never make the starting lineup."
shot(L(5, 27.5), L(6, 33.8), (u, t, k) => {
  mood('gold');
  put(kid, -1.6, 0, 2.0, 0.35); kid.pose({ hx: 0.22 }); kid.face({ expr: 'squint', sweat: true });
  put(argKid, 1.2, 0, 1.8, -0.4); argKid.pose({ lR: -0.8, aLx: -1.1 }); argKid.face({ eyes: 'happy', mouth: 'laugh' });
  put(porKid, 2.5, 0, 1.4, -0.5); porKid.face({ eyes: 'happy', mouth: 'laugh' });
  put(ball, lerp(0.5, -4.5, ss(k)), 0.36 + Math.sin(k * PI) * 1.1, 2.4, 0);
  return { cam: mv(ptsBox([[-2.6, 0, 0.8], [3.2, 3.4, 2.8]]), k, { yaw: 0.12, pitch: 0.08, zoom: 1.0, fov: 44 }, { yaw: -0.12, pitch: 0.08, zoom: 0.96, fov: 44 }) };
});

// 6. "So, every night after dark, I snuck into the empty stadium to practice alone in the rain."
shot(L(6, 33.8), L(7, 39.5), (u, t, k) => {
  mood('night');
  put(kid, lerp(-2.2, 2.2, ss(k)), 0, 1.0, PI / 2); kid.pose(walk(t, 0.65, 11)); kid.face({ expr: 'squint' });
  put(ball, lerp(-1.4, 3.0, ss(k)), 0.36 + Math.abs(Math.sin(t * 8)) * 0.8, 1.0, 0);
  return {
    cam: mv(ptsBox([[-3.5, 0, -2.0], [3.5, 4.0, 2.5]]), k, { yaw: -0.14, pitch: 0.12, zoom: 1.0, fov: 46 }, { yaw: 0.14, pitch: 0.10, zoom: 0.96, fov: 46 }),
    fx: () => { rainStorm(t); vignette(0.55); }
  };
});

// 7. "The only person who never kicked me out was the quiet old groundskeeper in a dark hoodie."
shot(L(7, 39.5), L(8, 45.2), (u, t, k) => {
  mood('night'); streetLamp.visible = true; lampLight.intensity = 2.5; lampLight.position.set(-2.0, 5.5, -1.5);
  put(neymar, -1.4, 0, -0.8, 0.35); neymar.hood.visible = true; neymar.pose({ aRx: -0.6 }); neymar.face({ eyes: 'normal', mouth: 'smile', beard: true });
  put(broom, -0.7, 0, -0.4, 0);
  return {
    cam: mv(ptsBox([[-2.6, 0, -2.0], [0.5, 3.8, 0.6]]), k, { yaw: 0.16, pitch: 0.06, zoom: 1.0, fov: 40 }, { yaw: -0.08, pitch: 0.04, zoom: 0.90, fov: 38 }),
    fx: () => { rainStorm(t); vignette(0.62); }
  };
});

// 8. "He never said a word. He just unlocked the gate, turned on the floodlights, and watched from the shadows."
shot(L(8, 45.2), L(9, 51.5), (u, t, k) => {
  mood('stadium');
  put(neymar, -3.5, 0, -2.0, 0.5); neymar.hood.visible = true; neymar.face({ eyes: 'normal', mouth: 'smirk', beard: true });
  put(kid, 1.2, 0, 1.5, -0.3); kid.pose({ lR: -0.6 }); kid.face({ expr: 'happy' });
  put(ball, 1.2, 0.4 + Math.abs(Math.sin(t * 7)) * 1.4, 2.1, 0);
  return {
    cam: mv(ptsBox([[-4.0, 0, -2.8], [2.8, 3.8, 2.8]]), k, { yaw: -0.12, pitch: 0.10, zoom: 1.0, fov: 46 }, { yaw: 0.12, pitch: 0.08, zoom: 0.96, fov: 46 }),
    fx: () => { rainStorm(t); }
  };
});

// 9. "Then came the night of the championship final."
shot(L(9, 51.5), L(10, 54.4), (u, t, k) => {
  mood('stadium');
  put(rivalCap, 0, 0, -1.5, 0, 1.25); rivalCap.face({ eyes: 'normal', mouth: 'smirk', brow: 'angry' });
  put(rivalDef, -2.4, 0, -1.8, 0.1, 1.18); rivalDef.face({ eyes: 'normal', mouth: 'frown', brow: 'angry' });
  put(keeper, 0, 0, -6.5, 0, 1.12); keeper.face({ eyes: 'normal', mouth: 'smirk' });
  return {
    cam: mv(ptsBox([[-3.5, 0, -7.5], [3.5, 4.8, 0.5]]), k, { yaw: -0.18, pitch: 0.10, zoom: 1.0, fov: 48 }, { yaw: 0.18, pitch: 0.06, zoom: 0.94, fov: 46 }),
    fx: () => { rainStorm(t); }
  };
});

// 10. "A towering, undefeated team from the next city crushed us three to zero."
shot(L(10, 54.4), L(11, 58.6), (u, t, k) => {
  mood('stadium');
  put(rivalCap, 0, 0, 1.2, 0, 1.28); rivalCap.pose({ aLx: -1.3, aRx: -1.3 }); rivalCap.face({ eyes: 'happy', mouth: 'laugh', brow: 'angry' });
  put(rivalDef, 2.4, 0, 0.6, -0.2, 1.2); rivalDef.face({ eyes: 'happy', mouth: 'laugh' });
  return {
    cam: mv(ptsBox([[-2.2, 0, -0.2], [3.2, 4.4, 2.4]]), k, { yaw: 0.14, pitch: -0.06, zoom: 1.0, fov: 42 }, { yaw: -0.14, pitch: -0.08, zoom: 0.92, fov: 40 }),
    fx: () => { rainStorm(t); }
  };
});

// 11. "Our star players were exhausted, soaked in the rain, and completely out of ideas."
shot(L(11, 58.6), L(12, 63.4), (u, t, k) => {
  mood('stadium');
  put(argKid, -1.4, -0.35, 1.8, 0.2); argKid.pose({ tx: 0.5, aLx: -0.3, aRx: -0.3 }); argKid.face({ eyes: 'closed', mouth: 'frown', brow: 'sad' });
  put(porKid, 1.4, -0.35, 1.8, -0.2); porKid.pose({ tx: 0.5, aLx: -0.3, aRx: -0.3 }); porKid.face({ eyes: 'closed', mouth: 'frown', brow: 'sad' });
  return {
    cam: mv(ptsBox([[-2.6, 0, 0.8], [2.6, 3.0, 2.8]]), k, { yaw: -0.12, pitch: 0.16, zoom: 1.0, fov: 42 }, { yaw: 0.12, pitch: 0.18, zoom: 0.96, fov: 42 }),
    fx: () => { rainStorm(t); vignette(0.55); }
  };
});

// 12. "With sixty seconds left, the coach had nobody left on the bench, except me."
shot(L(12, 63.4), L(13, 68.0), (u, t, k) => {
  mood('stadium');
  put(kid, 0, 0, 2.2, 0); kid.pose({ aLx: -0.3, aRx: -0.3 }); kid.face({ expr: 'squint' });
  return {
    cam: mv(ptsBox([[-1.4, 0.6, 1.4], [1.4, 3.5, 3.0]]), k, { yaw: 0.10, pitch: 0.04, zoom: 1.02, fov: 38 }, { yaw: -0.06, pitch: 0.02, zoom: 0.86, fov: 34 }),
    fx: () => { rainStorm(t); }
  };
});

// 13. "The crowd groaned when I stepped onto the pitch."
shot(L(13, 68.0), L(14, 71.0), (u, t, k) => {
  mood('stadium');
  put(kid, 0, 0, lerp(3.5, 1.2, ss(k)), PI); kid.pose(walk(t, 0.5, 8)); kid.face({ expr: 'squint' });
  return {
    cam: mv(ptsBox([[-2.2, 0, -2.0], [2.2, 3.8, 4.0]]), k, { yaw: 0.16, pitch: 0.08, zoom: 1.0, fov: 44 }, { yaw: -0.16, pitch: 0.06, zoom: 0.96, fov: 44 }),
    fx: () => { rainStorm(t); }
  };
});

// 14. "I took a deep breath, adjusted my cap, and called for the ball."
shot(L(14, 71.0), L(15, 75.4), (u, t, k) => {
  mood('stadium');
  put(kid, 0, 0, 2.0, 0); kid.pose({ aRx: -1.75, aLx: -0.3 }); kid.face({ expr: 'angry' });
  return {
    cam: mv(ptsBox([[-1.3, 1.0, 1.2], [1.3, 3.5, 2.8]]), k, { yaw: -0.10, pitch: 0.04, zoom: 0.98, fov: 36 }, { yaw: 0.10, pitch: 0.02, zoom: 0.86, fov: 34 }),
    fx: () => { rainStorm(t); sparkles(W * 0.52, H * 0.42, t, '#f6d21f', 8); }
  };
});

// 15. "Two defenders rushed me. I snapped a lightning elastico between them, chipped a rainbow flick straight over their giant captain's head, and curled the ball into the top corner."
shot(L(15, 75.4), L(16, 85.4), (u, t, k) => {
  mood('stadium');
  put(kid, 0, 0, lerp(3.0, -0.5, ss(k)), PI); kid.pose({ lR: -1.1, aLx: -0.8, aRx: -0.8 }); kid.face({ expr: 'angry' });
  put(rivalCap, 0, 0, -2.4, 0, 1.28); rivalCap.face({ eyes: 'panic', mouth: 'open' });
  put(rivalDef, -2.0, 0, 0.5, 0.3, 1.18); rivalDef.face({ eyes: 'wide', mouth: 'open' });
  put(keeper, lerp(0, 2.6, ss(k)), 0.4, -7.0, 0, 1.12); keeper.pose({ tz: -0.8, aLx: -2.0, aRx: -2.0 }); keeper.face({ eyes: 'panic', mouth: 'open' });
  // Ball arcs over rivalCap's head straight into top corner of the net!
  const bZ = lerp(2.2, -7.4, ss(k)), bY = 0.4 + Math.sin(k * PI) * 4.6, bX = Math.sin(k * PI) * 1.8 + lerp(0, 3.1, ss(k));
  put(ball, bX, bY, bZ, 0);
  return {
    cam: shk(mv(ptsBox([[-3.8, 0, -7.8], [3.8, 5.2, 3.6]]), k, { yaw: -0.22, pitch: 0.14, zoom: 1.0, fov: 48 }, { yaw: 0.22, pitch: 0.10, zoom: 0.92, fov: 48 }), 0.14),
    fx: () => { rainStorm(t); speedLines(W / 2, H * 0.44); sparkles(W * 0.58, H * 0.42, t, '#f6d21f', 12); }
  };
});

// 16. "The stadium froze."
shot(L(16, 85.4), L(17, 86.9), (u, t, k) => {
  mood('stadium');
  put(rivalCap, 0, 0, -1.5, 0, 1.28); rivalCap.face({ eyes: 'panic', mouth: 'open' });
  put(mayor, -2.4, 0, -1.0, 0.3); mayor.face({ eyes: 'wide', mouth: 'open' });
  return { cam: mv(ptsBox([[-3.0, 0, -2.5], [1.5, 4.2, 0.5]]), k, { yaw: 0.08, pitch: 0.06, zoom: 1.0, fov: 42 }, { yaw: -0.04, pitch: 0.04, zoom: 0.94, fov: 40 }) };
});

// 17. "Thirty seconds left. I stole the kickoff and buried a second goal from thirty yards out."
shot(L(17, 86.9), L(18, 92.2), (u, t, k) => {
  mood('stadium');
  put(kid, 0, 0, 3.2, PI); kid.pose({ lR: -1.3, aLx: -1.0, aRx: 0.6 }); kid.face({ expr: 'angry' });
  put(ball, lerp(0, -3.0, ss(k)), 0.5 + Math.sin(k * PI) * 2.2, lerp(2.4, -7.5, ss(k)), 0);
  put(keeper, 0.5, 0, -7.0, 0, 1.12); keeper.face({ eyes: 'panic', mouth: 'open' });
  return {
    cam: shk(mv(ptsBox([[-3.6, 0, -7.8], [3.6, 4.4, 3.8]]), k, { yaw: 0.20, pitch: 0.12, zoom: 1.0, fov: 46 }, { yaw: -0.18, pitch: 0.08, zoom: 0.94, fov: 46 }), 0.16),
    fx: () => { rainStorm(t); speedLines(W / 2, H * 0.44, 'rgba(255,240,120,0.52)'); }
  };
});

// 18. "Five seconds left. Three defenders boxed me in, so I froze the keeper with a fake, and tapped a no-look backheel pass for the winning goal."
shot(L(18, 92.2), L(19, 100.8), (u, t, k) => {
  mood('stadium');
  put(kid, 0, 0, -1.2, 0); kid.pose({ lR: 0.95, hy: -0.5, aLx: -0.6, aRx: -0.6 }); kid.face({ expr: 'happy' });
  put(rivalCap, -1.8, 0, -1.0, 0.4, 1.25); rivalCap.face({ eyes: 'panic', mouth: 'open' });
  put(rivalDef, 1.8, 0, -1.0, -0.4, 1.18); rivalDef.face({ eyes: 'panic', mouth: 'open' });
  put(ball, lerp(0, 2.2, ss(k)), 0.45, lerp(-1.8, -7.5, ss(k)), 0);
  put(keeper, -2.0, 0, -7.0, 0, 1.12); keeper.pose({ tz: 0.9 }); keeper.face({ eyes: 'panic', mouth: 'open' });
  return {
    cam: shk(mv(ptsBox([[-3.4, 0, -7.8], [3.4, 4.4, 0.5]]), k, { yaw: -0.18, pitch: 0.14, zoom: 1.0, fov: 46 }, { yaw: 0.18, pitch: 0.10, zoom: 0.92, fov: 44 }), 0.14),
    fx: () => { rainStorm(t); sparkles(W * 0.5, H * 0.5, t, '#f6d21f', 14); if (k > 0.8) flash((k - 0.8) / 0.2 * 0.65, '255,245,190'); }
  };
});

// 19. "The buzzer screamed. The whole town erupted, chanting my name."
shot(L(19, 100.8), L(20, 104.8), (u, t, k) => {
  mood('stadium');
  put(kid, 0, Math.abs(Math.sin(t * 9)) * 0.35, 1.6, 0); kid.pose({ aLx: -2.5, aRx: -2.5 }); kid.face({ expr: 'happy' });
  put(argKid, -2.2, Math.abs(Math.cos(t * 9)) * 0.25, 1.2, 0.3); argKid.pose({ aLx: -2.4, aRx: -2.4 }); argKid.face({ eyes: 'happy', mouth: 'laugh' });
  put(porKid, 2.2, Math.abs(Math.cos(t * 9)) * 0.25, 1.2, -0.3); porKid.pose({ aLx: -2.4, aRx: -2.4 }); porKid.face({ eyes: 'happy', mouth: 'laugh' });
  return {
    cam: mv(ptsBox([[-3.0, 0, 0.4], [3.0, 3.8, 2.6]]), k, { yaw: -0.16, pitch: 0.08, zoom: 1.0, fov: 44 }, { yaw: 0.16, pitch: 0.06, zoom: 0.94, fov: 42 }),
    fx: () => { confetti(t); }
  };
});

// 20. "After the game, I ran to the stadium gate to thank the quiet groundskeeper."
shot(L(20, 104.8), L(21, 108.6), (u, t, k) => {
  mood('night'); streetLamp.visible = true; lampLight.intensity = 3.2; lampLight.position.set(-1.5, 5.5, -1.5);
  put(kid, lerp(2.8, 0.8, ss(k)), 0, 0.8, -0.6); kid.pose(walk(t, 0.55, 10)); kid.face({ expr: 'happy' });
  put(neymar, -1.6, 0, -0.6, 0.5); neymar.hood.visible = true; neymar.face({ eyes: 'normal', mouth: 'smirk', beard: true });
  return {
    cam: mv(ptsBox([[-2.6, 0, -1.8], [2.6, 3.8, 1.8]]), k, { yaw: 0.14, pitch: 0.08, zoom: 1.0, fov: 44 }, { yaw: -0.10, pitch: 0.06, zoom: 0.94, fov: 42 }),
    fx: () => { vignette(0.54); }
  };
});

// 21. "He wasn't holding a broom anymore."
shot(L(21, 108.6), L(22, 110.6), (u, t, k) => {
  mood('night'); streetLamp.visible = true; lampLight.intensity = 3.5; lampLight.position.set(-1.2, 5.5, -1.2);
  put(neymar, 0, 0, 1.4, 0); neymar.hood.visible = true; neymar.pose({ aLx: -0.3, aRx: -0.3 }); neymar.face({ eyes: 'normal', mouth: 'smirk', beard: true });
  put(ball, 0.45, 0.36, 2.0, 0);
  return {
    cam: mv(ptsBox([[-1.4, 0, 0.6], [1.4, 3.4, 2.4]]), k, { yaw: -0.10, pitch: 0.06, zoom: 1.0, fov: 40 }, { yaw: 0.06, pitch: 0.04, zoom: 0.90, fov: 38 }),
    fx: () => { vignette(0.58); }
  };
});

// 22. "He flicked my soccer ball effortlessly onto his heel, pulled back his dark hood under the streetlamp, and tossed me a signed number ten jersey."
shot(L(22, 110.6), L(23, 116.8), (u, t, k) => {
  mood('gold'); streetLamp.visible = true; lampLight.intensity = 4.2; lampLight.position.set(-1.0, 5.2, 1.0);
  put(neymar, -0.6, 0, 1.2, 0.25); neymar.hood.visible = k < 0.42;
  neymar.pose({ lR: k < 0.4 ? -0.9 : 0, aRx: k > 0.55 ? -1.4 : -0.4 });
  neymar.face({ eyes: 'normal', mouth: 'smirk', beard: true });
  put(ball, -0.3, 0.4 + Math.sin(cl(k * 2) * PI) * 2.2, 1.8, 0);
  if (k > 0.5) put(signedJersey, lerp(0.1, 1.4, ss((k - 0.5) * 2)), 1.8 + Math.sin((k - 0.5) * 2 * PI) * 0.6, 1.8, 0.2);
  return {
    cam: mv(ptsBox([[-1.8, 0, 0.4], [1.8, 3.6, 2.4]]), k, { yaw: 0.14, pitch: 0.06, zoom: 1.0, fov: 40 }, { yaw: -0.12, pitch: 0.04, zoom: 0.88, fov: 36 }),
    fx: () => { sparkles(W * 0.54, H * 0.48, t, '#f6d21f', 12); }
  };
});

// 23. "My heart stopped. It was Neymar himself."
shot(L(23, 116.8), L(24, 119.2), (u, t, k) => {
  mood('gold'); streetLamp.visible = true; lampLight.intensity = 4.0; lampLight.position.set(0, 5.0, 2.5);
  put(kid, 0, 0, 2.0, 0); kid.pose({ aLx: -1.1, aRx: -1.1 }); kid.face({ expr: 'wide' });
  put(signedJersey, 0, 1.55, 2.55, 0);
  return {
    cam: mv(ptsBox([[-1.3, 0.8, 1.2], [1.3, 3.5, 2.8]]), k, { yaw: -0.06, pitch: 0.04, zoom: 0.98, fov: 36 }, { yaw: 0.06, pitch: 0.02, zoom: 0.84, fov: 34 }),
    fx: () => { sparkles(W * 0.5, H * 0.52, t, '#f6d21f', 12); }
  };
});

// 24. "He smirked and said, keep wearing that jersey, kid. The world always hates magic, until it saves them."
shot(L(24, 119.2), 999.0, (u, t, k) => {
  mood('gold'); streetLamp.visible = true; lampLight.intensity = 4.2; lampLight.position.set(0, 5.2, 2.5);
  put(neymar, -1.1, 0, 1.8, 0.25); neymar.hood.visible = false; neymar.pose({ aRx: -0.8 }); neymar.face({ eyes: 'happy', mouth: 'smirk', beard: true });
  put(kid, 1.1, 0, 1.8, -0.25); kid.pose({ aLx: -0.9, aRx: -0.9 }); kid.face({ expr: 'happy' });
  put(signedJersey, 1.1, 1.55, 2.35, -0.25);
  return {
    cam: mv(ptsBox([[-2.2, 0.2, 1.0], [2.2, 3.6, 2.8]]), k, { yaw: -0.10, pitch: 0.04, zoom: 1.0, fov: 40 }, { yaw: 0.0, pitch: 0.02, zoom: 0.86, fov: 36 }),
    fx: () => {
      sparkles(W * 0.5, H * 0.48, t, '#f6d21f', 10);
      if (k > 0.90) flash((k - 0.90) / 0.10, '0,0,0');
    }
  };
});

const END = AUDIO_DUR, DUR = Math.round((AUDIO_DUR + 0.5) * 100) / 100;
window.SHOT_COUNT = S.length;
window.SHOTS = S.map(s => [s.t0, s.t1]);
window.DUR = DUR;

function draw(t) {
  T = t; octx.setTransform(1.5, 0, 0, 1.5, 0, 0);
  if (t >= END) { octx.fillStyle = '#000'; octx.fillRect(0, 0, W, H); return; }
  let s = S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];
  reset(); const u = t - s.t0, k = cl(u / Math.max(0.01, s.t1 - s.t0)); const r = s.fn(u, t, k);
  ACT.forEach((a, i) => { if (a.kind === 'human' && a.root.visible) a.head.rotation.z += Math.sin(t * 1.6 + i) * 0.025; });
  applyCam(r.cam); renderer.render(scene, camera);
  octx.drawImage(renderer.domElement, 0, 0, W, H); vignette(0.28); r.fx && r.fx(); caption(t);
}
window.renderFrame = t => { draw(t); return out.toDataURL('image/jpeg', 0.92); };
window.renderShot = (i, tt) => { const s = S[i - 1]; return window.renderFrame(tt ?? (s.t0 + s.t1) / 2); };
document.fonts.load('900 60px InterB').then(() => { window.ready = true; });
