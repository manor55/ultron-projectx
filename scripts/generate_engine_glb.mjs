import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Minimal polyfills for GLTFExporter binary mode in Node.js 22
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          if (typeof this.onloadend === 'function') this.onloadend({ target: this });
          if (typeof this.onload === 'function') this.onload({ target: this });
        })
        .catch((err) => {
          if (typeof this.onerror === 'function') this.onerror(err);
        });
    }
    readAsDataURL(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          const b64 = Buffer.from(buf).toString('base64');
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
          if (typeof this.onloadend === 'function') this.onloadend({ target: this });
          if (typeof this.onload === 'function') this.onload({ target: this });
        })
        .catch((err) => {
          if (typeof this.onerror === 'function') this.onerror(err);
        });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(__dirname, '..', 'public', 'engine.glb');

// Layout constants — exact 4-cylinder inline engine proportions (centered at 0,0,0)
const CYL_X = [-1.08, -0.36, 0.36, 1.08];
const CRANK_PHASE = [0, Math.PI, Math.PI, 0];
const CRANK_Y = -0.68;
const CRANK_RADIUS = 0.24;
const ROD_LENGTH = 0.78;
const PISTON_R = 0.255;

function makeMaterials() {
  return {
    darkSteel: new THREE.MeshStandardMaterial({
      name: 'mat_dark_steel',
      color: 0x262930,
      metalness: 0.9,
      roughness: 0.32,
    }),
    machinedSteel: new THREE.MeshStandardMaterial({
      name: 'mat_machined_steel',
      color: 0x8b93a1,
      metalness: 0.94,
      roughness: 0.22,
    }),
    chrome: new THREE.MeshStandardMaterial({
      name: 'mat_chrome',
      color: 0xd9dee6,
      metalness: 0.98,
      roughness: 0.14,
    }),
    graphite: new THREE.MeshStandardMaterial({
      name: 'mat_graphite',
      color: 0x15171c,
      metalness: 0.72,
      roughness: 0.45,
    }),
    obsidianGlass: new THREE.MeshStandardMaterial({
      name: 'mat_obsidian_glass',
      color: 0x1c222d,
      metalness: 0.35,
      roughness: 0.16,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    linerGlass: new THREE.MeshStandardMaterial({
      name: 'mat_liner_glass',
      color: 0x2a313d,
      metalness: 0.45,
      roughness: 0.18,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    orangeCore: new THREE.MeshStandardMaterial({
      name: 'mat_orange_core',
      color: 0xff7b29,
      emissive: 0xff5a0a,
      emissiveIntensity: 2.2,
      metalness: 0.25,
      roughness: 0.25,
    }),
    orangeTube: new THREE.MeshStandardMaterial({
      name: 'mat_orange_tube',
      color: 0xff9244,
      emissive: 0xff6210,
      emissiveIntensity: 1.55,
      metalness: 0.2,
      roughness: 0.3,
      transparent: true,
      opacity: 0.88,
    }),
    orangeWire: new THREE.MeshStandardMaterial({
      name: 'mat_orange_wire',
      color: 0xffa85c,
      emissive: 0xff6a14,
      emissiveIntensity: 1.35,
      metalness: 0.4,
      roughness: 0.32,
    }),
    sparkGlow: new THREE.MeshStandardMaterial({
      name: 'mat_spark_glow',
      color: 0xfff0d4,
      emissive: 0xff8c2b,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    coolantGlow: new THREE.MeshStandardMaterial({
      name: 'mat_coolant_glow',
      color: 0x35d67a,
      emissive: 0x16a34a,
      emissiveIntensity: 1.1,
      metalness: 0.25,
      roughness: 0.3,
    }),
    intakeBlue: new THREE.MeshStandardMaterial({
      name: 'mat_intake_blue',
      color: 0x4fc3f7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.0,
      metalness: 0.35,
      roughness: 0.28,
    }),
    copper: new THREE.MeshStandardMaterial({
      name: 'mat_copper',
      color: 0xb86f42,
      metalness: 0.88,
      roughness: 0.28,
    }),
    exhaustHeat: new THREE.MeshStandardMaterial({
      name: 'mat_exhaust_heat',
      color: 0x474147,
      emissive: 0x3d1908,
      emissiveIntensity: 0.45,
      metalness: 0.88,
      roughness: 0.38,
    }),
  };
}

function addBoltRow(parent, mat, positions, radius = 0.032, height = 0.045, axis = 'y') {
  const geo = new THREE.CylinderGeometry(radius, radius, height, 6);
  for (const [x, y, z] of positions) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    parent.add(m);
  }
}

function createHelixSpring(radius, height, turns, tubeRadius, material) {
  const pts = [];
  const samples = turns * 18;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const angle = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, samples, tubeRadius, 7, false), material);
}

function createCounterweightGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.14, 0.14);
  shape.quadraticCurveTo(0, 0.22, 0.14, 0.14);
  shape.lineTo(0.24, -0.06);
  shape.absarc(0, -0.08, 0.32, 0.06, Math.PI - 0.06, true);
  shape.lineTo(-0.14, 0.14);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createCamLobeGeometry() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.088, 0, Math.PI * 1.45, false);
  shape.quadraticCurveTo(0.11, 0.17, 0.0, 0.19);
  shape.quadraticCurveTo(-0.11, 0.17, Math.cos(Math.PI * 1.45) * 0.088, Math.sin(Math.PI * 1.45) * 0.088);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createGear(outerR, innerR, thickness, teeth, mat, accentMat = null) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.5;
    const a3 = a0 + step * 0.72;
    const rIn = outerR - 0.06;
    if (i === 0) shape.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    else shape.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
  }
  shape.closePath();

  if (innerR > 0.01) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  g.add(new THREE.Mesh(geo, mat));

  if (accentMat) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.62, 0.018, 10, 48), accentMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = -thickness * 0.52;
    g.add(ring);
  }
  return g;
}

function buildUltronEngine() {
  const root = new THREE.Group();
  root.name = 'ULTRON_Engine_Core';
  const M = makeMaterials();

  // 1. TRANSLUCENT OBSIDIAN GLASS ENGINE BLOCK & SUMP (Full 360° Cutaway)
  const blockGroup = new THREE.Group();
  blockGroup.name = 'engine_block_shell';
  root.add(blockGroup);

  const deckFrame = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.085, 1.12), M.darkSteel);
  deckFrame.position.set(0, 0.48, 0);
  blockGroup.add(deckFrame);

  const backBlockGlass = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.92, 0.06), M.obsidianGlass);
  backBlockGlass.position.set(0, 0.0, -0.52);
  blockGroup.add(backBlockGlass);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.98, 1.06), M.obsidianGlass);
  leftWall.position.set(-1.58, -0.02, 0);
  blockGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.98, 1.06), M.obsidianGlass);
  rightWall.position.set(1.58, -0.02, 0);
  blockGroup.add(rightWall);

  for (const sx of [-1.6, 1.6]) {
    const pillarFront = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.02, 0.075), M.darkSteel);
    pillarFront.position.set(sx, -0.02, 0.51);
    blockGroup.add(pillarFront);
    const pillarBack = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.02, 0.075), M.darkSteel);
    pillarBack.position.set(sx, -0.02, -0.51);
    blockGroup.add(pillarBack);
  }
  const topFrontRail = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.055, 0.065), M.machinedSteel);
  topFrontRail.position.set(0, 0.48, 0.54);
  blockGroup.add(topFrontRail);
  const topBackRail = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.055, 0.065), M.machinedSteel);
  topBackRail.position.set(0, 0.48, -0.54);
  blockGroup.add(topBackRail);

  const skirtFlange = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.07, 1.24), M.darkSteel);
  skirtFlange.position.set(0, -0.56, 0);
  blockGroup.add(skirtFlange);

  const sumpBolts = [];
  for (let i = 0; i < 9; i++) {
    const bx = -1.52 + (i / 8) * 3.04;
    sumpBolts.push([bx, -0.51, 0.57]);
    sumpBolts.push([bx, -0.51, -0.57]);
  }
  addBoltRow(blockGroup, M.chrome, sumpBolts, 0.026, 0.048, 'y');

  const sumpMain = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.48, 1.04), M.obsidianGlass);
  sumpMain.position.set(0, -0.84, 0);
  blockGroup.add(sumpMain);

  const sumpDeep = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 0.94), M.obsidianGlass);
  sumpDeep.position.set(0.02, -1.2, 0);
  blockGroup.add(sumpDeep);

  const sumpBasePlate = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.98), M.darkSteel);
  sumpBasePlate.position.set(0.02, -1.38, 0);
  blockGroup.add(sumpBasePlate);
  for (let i = -3; i <= 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.065, 0.92), M.machinedSteel);
    rib.position.set(0.02 + i * 0.24, -1.41, 0);
    blockGroup.add(rib);
  }
  const drainPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 6), M.orangeWire);
  drainPlug.position.set(0.02, -1.43, 0.14);
  drainPlug.rotation.x = Math.PI / 2;
  blockGroup.add(drainPlug);

  const sumpRail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.75, 16), M.orangeCore);
  sumpRail.rotation.z = Math.PI / 2;
  sumpRail.position.set(0, -1.04, 0);
  blockGroup.add(sumpRail);
  for (let i = 0; i < 4; i++) {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 10), M.orangeTube);
    riser.position.set(CYL_X[i], -0.96, -0.26);
    blockGroup.add(riser);
  }

  for (const bx of [-1.45, -0.72, 0.0, 0.72, 1.45]) {
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.88, 0.96), M.graphite);
    web.position.set(bx, -0.1, -0.04);
    blockGroup.add(web);
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 24, Math.PI), M.darkSteel);
    cap.rotation.y = Math.PI / 2;
    cap.rotation.x = Math.PI;
    cap.position.set(bx, CRANK_Y, 0);
    blockGroup.add(cap);
  }

  for (const cx of CYL_X) {
    const rearRib = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.92, 0.08), M.darkSteel);
    rearRib.position.set(cx, 0.02, -0.54);
    blockGroup.add(rearRib);
  }

  const vcFrameBase = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.08, 1.06), M.darkSteel);
  vcFrameBase.position.set(0, 1.18, 0);
  blockGroup.add(vcFrameBase);
  const vcGlassTop = new THREE.Mesh(new THREE.BoxGeometry(3.04, 0.24, 0.92), M.obsidianGlass);
  vcGlassTop.position.set(0, 1.32, 0);
  blockGroup.add(vcGlassTop);
  const vcCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.42), M.darkSteel);
  vcCap.position.set(-0.22, 1.48, 0);
  blockGroup.add(vcCap);

  // 2. CYLINDER HEAD, DUAL OVERHEAD CAMSHAFTS & VALVE SPRINGS (BRAIN)
  const headGroup = new THREE.Group();
  headGroup.name = 'head_camshafts';
  root.add(headGroup);

  const headShelf = new THREE.Mesh(new THREE.BoxGeometry(3.02, 0.075, 0.98), M.graphite);
  headShelf.position.set(0, 0.72, 0);
  headGroup.add(headShelf);

  for (const bx of [-1.42, -0.72, 0.0, 0.72, 1.42]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.82), M.darkSteel);
    tower.position.set(bx, 0.94, 0);
    headGroup.add(tower);
  }

  const lobeGeo = createCamLobeGeometry();
  const camConfigs = [
    { name: 'anim_cam_front', z: 0.24 },
    { name: 'anim_cam_rear', z: -0.24 },
  ];
  camConfigs.forEach((cfg, cIdx) => {
    const cam = new THREE.Group();
    cam.name = cfg.name;
    cam.position.set(0, 1.04, cfg.z);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 3.22, 20), M.chrome);
    shaft.rotation.z = Math.PI / 2;
    cam.add(shaft);

    CYL_X.forEach((cx, i) => {
      [-0.12, 0.12].forEach((dx, j) => {
        const lobe = new THREE.Mesh(lobeGeo, M.machinedSteel);
        lobe.position.set(cx + dx, 0, 0);
        lobe.rotation.x = i * 1.57 + j * 0.22 + cIdx * 0.8;
        cam.add(lobe);
      });
    });

    const camGear = createGear(0.28, 0.07, 0.075, 28, M.darkSteel, M.orangeWire);
    camGear.position.set(-1.68, 0, 0);
    cam.add(camGear);
    headGroup.add(cam);
  });

  CYL_X.forEach((cx, idx) => {
    [-0.12, 0.12].forEach((dx) => {
      [-0.24, 0.24].forEach((dz) => {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10), M.chrome);
        stem.position.set(cx + dx, 0.72, dz);
        headGroup.add(stem);

        const spring = createHelixSpring(0.058, 0.26, 5, 0.012, M.machinedSteel);
        spring.position.set(cx + dx, 0.62, dz);
        headGroup.add(spring);

        const retainer = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.055, 0.032, 16), M.darkSteel);
        retainer.position.set(cx + dx, 0.89, dz);
        headGroup.add(retainer);
      });
    });

    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.48, 12), M.graphite);
    coil.position.set(cx, 0.92, 0);
    headGroup.add(coil);

    const sparkTip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 12), M.orangeCore);
    sparkTip.position.set(cx, 0.56, 0);
    headGroup.add(sparkTip);

    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 18), M.orangeWire);
    capRing.rotation.x = Math.PI / 2;
    capRing.position.set(cx, 1.16, 0);
    headGroup.add(capRing);

    if (idx < 3) {
      const link = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.72, 8), M.orangeTube);
      link.rotation.z = Math.PI / 2;
      link.position.set(cx + 0.36, 1.16, 0);
      headGroup.add(link);
    }
  });

  const neuralRail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.95, 16), M.darkSteel);
  neuralRail.rotation.z = Math.PI / 2;
  neuralRail.position.set(0, 1.24, 0.34);
  headGroup.add(neuralRail);
  const neuralRailGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.9, 12), M.orangeCore);
  neuralRailGlow.rotation.z = Math.PI / 2;
  neuralRailGlow.position.set(0, 1.24, 0.38);
  headGroup.add(neuralRailGlow);

  // Timing belt frame loop
  const beltShape = new THREE.Shape();
  beltShape.moveTo(-0.55, 1.04);
  beltShape.absarc(-0.24, 1.04, 0.31, Math.PI, Math.PI * 0.5, true);
  beltShape.lineTo(0.24, 1.35);
  beltShape.absarc(0.24, 1.04, 0.31, Math.PI * 0.5, 0, true);
  beltShape.lineTo(0.19, CRANK_Y);
  beltShape.absarc(0, CRANK_Y, 0.19, 0, Math.PI, true);
  beltShape.lineTo(-0.55, 1.04);
  const beltHole = new THREE.Path();
  beltHole.moveTo(-0.46, 1.04);
  beltHole.lineTo(-0.24, 1.26);
  beltHole.lineTo(0.24, 1.26);
  beltHole.lineTo(0.46, 1.04);
  beltHole.lineTo(0.11, CRANK_Y);
  beltHole.lineTo(-0.11, CRANK_Y);
  beltHole.closePath();
  beltShape.holes.push(beltHole);
  const beltGeo = new THREE.ExtrudeGeometry(beltShape, { depth: 0.075, bevelEnabled: false });
  beltGeo.center();
  beltGeo.rotateY(Math.PI / 2);
  const timingBelt = new THREE.Mesh(beltGeo, M.graphite);
  timingBelt.position.set(-1.68, 0.18, 0);
  headGroup.add(timingBelt);

  // 3. VOICE & CONTEXT INTAKE MANIFOLD
  const intakeGroup = new THREE.Group();
  intakeGroup.name = 'intake_manifold';
  root.add(intakeGroup);

  const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.48), M.darkSteel);
  plenum.position.set(-1.86, 0.94, 0.42);
  intakeGroup.add(plenum);

  const throttle = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.34, 24), M.machinedSteel);
  throttle.rotation.z = Math.PI / 2;
  throttle.position.set(-2.24, 0.94, 0.42);
  intakeGroup.add(throttle);

  const throttleRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 12, 32), M.intakeBlue);
  throttleRing.rotation.y = Math.PI / 2;
  throttleRing.position.set(-2.41, 0.94, 0.42);
  intakeGroup.add(throttleRing);

  const throttleCore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 24), M.orangeCore);
  throttleCore.rotation.z = Math.PI / 2;
  throttleCore.position.set(-2.35, 0.94, 0.42);
  intakeGroup.add(throttleCore);

  CYL_X.forEach((cx, i) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.92, 0.94 - i * 0.03, 0.46),
      new THREE.Vector3(-1.58, 0.64 - i * 0.025, 0.56 + (i % 2) * 0.035),
      new THREE.Vector3(-1.26, 0.44 - i * 0.012, 0.58),
      new THREE.Vector3(cx - 0.16, 0.44, 0.52),
      new THREE.Vector3(cx, 0.46, 0.36),
    ]);
    intakeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.024, 10, false), M.orangeCore));
    intakeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.056, 12, false), M.obsidianGlass));

    const subCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.92, 0.98 - i * 0.02, 0.41),
      new THREE.Vector3(-1.52, 0.72 - i * 0.02, 0.52),
      new THREE.Vector3(cx, 0.54, 0.46),
    ]);
    intakeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(subCurve, 26, 0.011, 8, false), M.orangeTube));
  });

  // 4. CYLINDERS 1 & 2 (MEMORY) + CYLINDERS 3 & 4 (WORKERS)
  const memoryGroup = new THREE.Group();
  memoryGroup.name = 'cylinders_memory';
  root.add(memoryGroup);

  const workersGroup = new THREE.Group();
  workersGroup.name = 'cylinders_workers';
  root.add(workersGroup);

  CYL_X.forEach((cx, i) => {
    const targetGroup = i < 2 ? memoryGroup : workersGroup;

    const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.78, 32, 1, true), M.linerGlass);
    liner.position.set(cx, 0.09, 0);
    targetGroup.add(liner);

    const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.02, 10, 32), M.machinedSteel);
    topRing.rotation.x = Math.PI / 2;
    topRing.position.set(cx, 0.46, 0);
    targetGroup.add(topRing);

    const botRing = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.018, 10, 32), M.darkSteel);
    botRing.rotation.x = Math.PI / 2;
    botRing.position.set(cx, -0.29, 0);
    targetGroup.add(botRing);

    const sparkDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 24), M.sparkGlow.clone());
    sparkDisc.name = `anim_spark_${i}`;
    sparkDisc.position.set(cx, 0.41, 0);
    targetGroup.add(sparkDisc);

    const theta = CRANK_PHASE[i];
    const jz = Math.sin(theta) * CRANK_RADIUS;
    const jy = CRANK_Y + Math.cos(theta) * CRANK_RADIUS;
    const wristY = jy + Math.sqrt(Math.max(0.001, ROD_LENGTH * ROD_LENGTH - jz * jz));

    const piston = new THREE.Group();
    piston.name = `anim_piston_${i}`;
    piston.position.set(cx, wristY, 0);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(PISTON_R, PISTON_R, 0.19, 28), M.chrome);
    crown.position.y = 0.12;
    piston.add(crown);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(PISTON_R - 0.012, PISTON_R - 0.02, 0.18, 28), M.machinedSteel);
    skirt.position.y = -0.02;
    piston.add(skirt);

    [0.18, 0.135, 0.09].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(PISTON_R + 0.004, 0.01, 8, 28), M.graphite);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      piston.add(ring);
    });

    const emberRim = new THREE.Mesh(new THREE.TorusGeometry(PISTON_R - 0.02, 0.012, 8, 24), M.orangeCore);
    emberRim.rotation.x = Math.PI / 2;
    emberRim.position.y = 0.215;
    piston.add(emberRim);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.36, 16), M.chrome);
    pin.rotation.z = Math.PI / 2;
    piston.add(pin);
    targetGroup.add(piston);

    const rod = new THREE.Group();
    rod.name = `anim_rod_${i}`;
    rod.position.set(cx, wristY, 0);

    const rodBeam = new THREE.Mesh(new THREE.BoxGeometry(0.058, ROD_LENGTH, 0.09), M.machinedSteel);
    rodBeam.position.set(0, -ROD_LENGTH / 2, 0);
    rod.add(rodBeam);

    const rodFlangeF = new THREE.Mesh(new THREE.BoxGeometry(0.095, ROD_LENGTH * 0.85, 0.028), M.darkSteel);
    rodFlangeF.position.set(0, -ROD_LENGTH / 2, 0.045);
    rod.add(rodFlangeF);

    const rodFlangeB = new THREE.Mesh(new THREE.BoxGeometry(0.095, ROD_LENGTH * 0.85, 0.028), M.darkSteel);
    rodFlangeB.position.set(0, -ROD_LENGTH / 2, -0.045);
    rod.add(rodFlangeB);

    const bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.11, 20), M.chrome);
    bigEnd.rotation.z = Math.PI / 2;
    bigEnd.position.set(0, -ROD_LENGTH, 0);
    rod.add(bigEnd);

    const bigEndGlow = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.012, 8, 20), M.orangeWire);
    bigEndGlow.rotation.y = Math.PI / 2;
    bigEndGlow.position.set(0, -ROD_LENGTH, 0);
    rod.add(bigEndGlow);

    targetGroup.add(rod);
  });

  // 5. CRANKSHAFT & POWER CORE
  const crankGroup = new THREE.Group();
  crankGroup.name = 'crankshaft_core';
  root.add(crankGroup);

  const animCrank = new THREE.Group();
  animCrank.name = 'anim_crankshaft';
  animCrank.position.set(0, CRANK_Y, 0);
  crankGroup.add(animCrank);

  const mainAxis = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 3.65, 24), M.chrome);
  mainAxis.rotation.z = Math.PI / 2;
  animCrank.add(mainAxis);

  const crankGear = createGear(0.19, 0.07, 0.09, 20, M.darkSteel, M.orangeCore);
  crankGear.position.set(-1.68, 0, 0);
  animCrank.add(crankGear);

  const cwGeo = createCounterweightGeometry();
  CYL_X.forEach((cx, i) => {
    const theta = CRANK_PHASE[i];
    const throwY = Math.cos(theta) * CRANK_RADIUS;
    const throwZ = Math.sin(theta) * CRANK_RADIUS;

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.22, 20), M.chrome);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(cx, throwY, throwZ);
    animCrank.add(pin);

    [-0.17, 0.17].forEach((dx) => {
      const cw = new THREE.Mesh(cwGeo, M.darkSteel);
      cw.position.set(cx + dx, -throwY * 0.16, -throwZ * 0.16);
      cw.rotation.x = theta;
      animCrank.add(cw);
    });

    const cheekGlow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.013, 8, 24), M.orangeCore);
    cheekGlow.rotation.y = Math.PI / 2;
    cheekGlow.position.set(cx - 0.115, 0, 0);
    animCrank.add(cheekGlow);
  });

  // 6. LEFT FLYWHEEL / SAFETY LOCK GATE
  const flywheelGroup = new THREE.Group();
  flywheelGroup.name = 'flywheel_safety';
  root.add(flywheelGroup);

  const animFlywheel = new THREE.Group();
  animFlywheel.name = 'anim_flywheel';
  animFlywheel.position.set(-2.08, CRANK_Y, 0);
  flywheelGroup.add(animFlywheel);

  animFlywheel.add(createGear(0.68, 0.34, 0.16, 36, M.darkSteel, M.orangeCore));

  const fwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.24, 28), M.machinedSteel);
  fwHub.rotation.z = Math.PI / 2;
  animFlywheel.add(fwHub);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.29, 12), M.chrome);
    lug.rotation.z = Math.PI / 2;
    lug.position.set(-0.02, Math.cos(a) * 0.24, Math.sin(a) * 0.24);
    animFlywheel.add(lug);
  }
  const safetyCap = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.024, 12, 48), M.orangeWire);
  safetyCap.rotation.y = Math.PI / 2;
  safetyCap.position.x = -0.11;
  animFlywheel.add(safetyCap);

  const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 12, 48), M.obsidianGlass);
  guardRing.rotation.y = Math.PI / 2;
  guardRing.position.set(-1.92, CRANK_Y, 0);
  flywheelGroup.add(guardRing);

  // 7. RIGHT ACTION OUTPUT DRIVE SHAFT
  const outputGroup = new THREE.Group();
  outputGroup.name = 'output_shaft';
  root.add(outputGroup);

  const animOutput = new THREE.Group();
  animOutput.name = 'anim_output_shaft';
  animOutput.position.set(1.62, CRANK_Y, 0);
  outputGroup.add(animOutput);

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.16, 28), M.darkSteel);
  flange.rotation.z = Math.PI / 2;
  flange.position.x = 0.08;
  animOutput.add(flange);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.34, 24), M.machinedSteel);
  collar.rotation.z = Math.PI / 2;
  collar.position.x = 0.32;
  animOutput.add(collar);

  const shaftMain = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.62, 24), M.chrome);
  shaftMain.rotation.z = Math.PI / 2;
  shaftMain.position.x = 0.72;
  animOutput.add(shaftMain);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const spline = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.028, 0.028), M.darkSteel);
    spline.position.set(0.76, Math.cos(a) * 0.148, Math.sin(a) * 0.148);
    spline.rotation.x = a;
    animOutput.add(spline);
  }

  const torqueRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 10, 32), M.coolantGlow);
  torqueRing.rotation.y = Math.PI / 2;
  torqueRing.position.x = 0.44;
  animOutput.add(torqueRing);

  // 8. COOLING CIRCUIT & REAR EXHAUST HEADER (Rich 360° Rear Geometry!)
  const coolingGroup = new THREE.Group();
  coolingGroup.name = 'cooling_circuit';
  root.add(coolingGroup);

  const exhaustFlange = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.22, 0.08), M.darkSteel);
  exhaustFlange.position.set(0, 0.68, -0.56);
  coolingGroup.add(exhaustFlange);

  CYL_X.forEach((cx, i) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 0.68, -0.58),
      new THREE.Vector3(cx, 0.62, -0.92 - (i % 2) * 0.04),
      new THREE.Vector3(cx + 0.18, 0.18 - i * 0.03, -0.98),
      new THREE.Vector3(1.18, -0.18, -0.84),
      new THREE.Vector3(1.64, -0.18, -0.58),
    ]);
    coolingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.088, 12, false), M.exhaustHeat));
  });

  const turboVolute = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.11, 14, 32), M.darkSteel);
  turboVolute.position.set(1.68, 0.05, -0.52);
  coolingGroup.add(turboVolute);
  const turboCore = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 20), M.orangeCore);
  turboCore.rotation.z = Math.PI / 2;
  turboCore.position.set(1.68, 0.05, -0.52);
  coolingGroup.add(turboCore);

  const coolantCurveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.45, 0.94, -0.62),
    new THREE.Vector3(1.22, 0.94, -0.64),
    new THREE.Vector3(1.74, 0.84, -0.44),
    new THREE.Vector3(1.86, 0.62, -0.06),
    new THREE.Vector3(1.78, 0.52, 0.18),
  ]);
  coolingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(coolantCurveA, 32, 0.036, 10, false), M.machinedSteel));
  coolingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(coolantCurveA, 32, 0.018, 8, false), M.coolantGlow));

  const coolantCurveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.86, 0.72, -0.66),
    new THREE.Vector3(1.66, 0.62, -0.58),
    new THREE.Vector3(1.94, 0.32, -0.22),
    new THREE.Vector3(1.8, -0.06, 0.18),
    new THREE.Vector3(1.52, -0.26, 0.42),
  ]);
  coolingGroup.add(new THREE.Mesh(new THREE.TubeGeometry(coolantCurveB, 32, 0.028, 10, false), M.copper));

  const coolerBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.42), M.darkSteel);
  coolerBlock.position.set(1.72, 0.52, 0.18);
  coolingGroup.add(coolerBlock);
  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.46), M.machinedSteel);
    fin.position.set(1.72, 0.52 + i * 0.07, 0.18);
    coolingGroup.add(fin);
  }
  const shieldHalo = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 10, 24), M.coolantGlow);
  shieldHalo.rotation.y = Math.PI / 2;
  shieldHalo.position.set(1.89, 0.52, 0.18);
  coolingGroup.add(shieldHalo);

  const alt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 24), M.graphite);
  alt.rotation.z = Math.PI / 2;
  alt.position.set(-1.12, -0.26, -0.78);
  coolingGroup.add(alt);
  const altCoil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 10, 24), M.copper);
  altCoil.rotation.y = Math.PI / 2;
  altCoil.position.set(-1.34, -0.26, -0.78);
  coolingGroup.add(altCoil);

  const rearBolts = [];
  for (let i = 0; i < 8; i++) {
    rearBolts.push([-1.4 + (i / 7) * 2.8, 0.56, -0.56]);
  }
  addBoltRow(coolingGroup, M.chrome, rearBolts, 0.028, 0.048, 'z');

  return root;
}

async function main() {
  const engine = buildUltronEngine();
  const exporter = new GLTFExporter();

  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      engine,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(Buffer.from(result));
        } else {
          reject(new Error('Expected binary GLB ArrayBuffer from GLTFExporter'));
        }
      },
      (err) => reject(err),
      { binary: true, onlyVisible: true }
    );
  });

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, glbBuffer);
  console.log(`Generated ${OUT_PATH} (${(glbBuffer.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
