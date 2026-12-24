import React, { useEffect, useRef, useState } from 'react';
import { Brain, Cpu, Eye, Gauge, Lock, RotateCcw, Sparkles, X } from 'lucide-react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * ULTRON TRUE 3D INTERACTIVE ENGINE ANATOMY (Three.js + GLTFLoader)
 * ----------------------------------------------------------------------------
 * Loads ./engine.glb with full 360° OrbitControls, ACES Filmic tone mapping,
 * RoomEnvironment studio reflections, obsidian/orange lighting rig, real-time
 * articulated crankshaft/piston/camshaft/flywheel kinematics, and 8 touchable
 * 3D anatomy pins projected cleanly into screen space.
 *
 * Swap public/engine.glb anytime with any external .glb model and the loader
 * auto-centers, normalizes scale, and preserves all 8 interactive pins.
 */

const CYL_COUNT = 4;
const CRANK_PHASE = [0, Math.PI, Math.PI, 0];
const FIRE_ORDER_OFFSET = [0, Math.PI * 3, Math.PI, Math.PI * 2];
const CRANK_Y = -0.68;
const CRANK_RADIUS = 0.24;
const ROD_LENGTH = 0.78;

const DEFAULT_CAM_DESKTOP = new THREE.Vector3(1.35, 1.05, 9.8);
const DEFAULT_CAM_MOBILE = new THREE.Vector3(1.05, 0.95, 11.4);
const DEFAULT_TARGET_DESKTOP = new THREE.Vector3(0, -0.72, 0);
const DEFAULT_TARGET_MOBILE = new THREE.Vector3(0, -0.35, 0);

// Interactive ULTRON Engine Anatomy Nodes (with exact 3D world-space anchors)
export const ENGINE_PARTS = [
  {
    id: 'brain',
    name: 'ULTRON Brain',
    partLabel: 'Camshafts & Head',
    x: 0.488,
    y: 0.295,
    pos3d: [0.0, 1.08, 0.36],
    focusCam: [0.95, 2.25, 7.6],
    calloutSide: 'top-right',
    role: 'Core reasoning, planning & Tanglish decisions across all projects.',
    status: 'Groq Primary • Gemini Fallback',
    metricKey: 'thinking',
    tone: 'orange',
    aliases: ['brain', 'head', 'mind', 'cam', 'camshaft', 'thinking'],
  },
  {
    id: 'intake',
    name: 'Voice & Context Intake',
    partLabel: 'Intake Manifold',
    x: 0.322,
    y: 0.305,
    pos3d: [-2.06, 0.94, 0.56],
    focusCam: [-4.8, 1.85, 7.4],
    calloutSide: 'left',
    role: 'Pulls your voice commands, text prompts, files & web research inside.',
    status: 'Mic en-IN • Tavily Ready',
    metricKey: 'intake',
    tone: 'blue',
    aliases: ['intake', 'voice', 'mic', 'input', 'manifold', 'pipe'],
  },
  {
    id: 'memory',
    name: 'Memory Core',
    partLabel: 'Cylinders 1 & 2',
    x: 0.415,
    y: 0.492,
    pos3d: [-0.72, 0.14, 0.44],
    focusCam: [-1.85, 0.72, 7.6],
    calloutSide: 'bottom-left',
    role: 'Remembers your preferences, past chats, goals & project context.',
    status: 'Supabase Memory Sync',
    metricKey: 'memory',
    tone: 'orange',
    aliases: ['memory', 'memories', 'piston 1', 'piston 2', 'recall'],
  },
  {
    id: 'workers',
    name: 'Autonomous Workers',
    partLabel: 'Cylinders 3 & 4',
    x: 0.56,
    y: 0.492,
    pos3d: [0.72, 0.14, 0.44],
    focusCam: [1.95, 0.72, 7.6],
    calloutSide: 'bottom-right',
    role: 'Runs parallel tasks: research, leads, trading watch & draft prep.',
    status: '4 Workers Standing By',
    metricKey: 'workers',
    tone: 'green',
    aliases: ['worker', 'workers', 'agent', 'agents', 'piston 3', 'piston 4'],
  },
  {
    id: 'safety',
    name: 'Safety Lock Gate',
    partLabel: 'Left Flywheel',
    x: 0.242,
    y: 0.622,
    pos3d: [-2.08, -0.68, 0.34],
    focusCam: [-5.6, 0.35, 6.8],
    calloutSide: 'left',
    role: 'Hard human-approval lock. Zero auto-send, spend, post or deploy.',
    status: 'HARD LOCK • Manova OK Only',
    metricKey: 'safety',
    tone: 'orange',
    aliases: ['safety', 'lock', 'flywheel', 'guard', 'gear', 'approval'],
  },
  {
    id: 'power',
    name: 'Soul & Power Core',
    partLabel: 'Crankshaft & Sump',
    x: 0.488,
    y: 0.635,
    pos3d: [0.0, -0.82, 0.52],
    focusCam: [0.55, -0.15, 7.9],
    calloutSide: 'bottom',
    role: 'Drives live RPM pulse, personality, curiosity & 24/7 readiness.',
    status: 'Live Heartbeat • Nominal',
    metricKey: 'rpm',
    tone: 'orange',
    aliases: ['power', 'soul', 'crank', 'crankshaft', 'core', 'heart', 'sump', 'energy'],
  },
  {
    id: 'output',
    name: 'Action Output Shaft',
    partLabel: 'Drive Shaft',
    x: 0.742,
    y: 0.622,
    pos3d: [2.28, -0.68, 0.24],
    focusCam: [5.5, 0.35, 6.9],
    calloutSide: 'right',
    role: 'Delivers approved drafts, spawned cards, charts & task updates.',
    status: 'Approved Queue Only',
    metricKey: 'output',
    tone: 'green',
    aliases: ['output', 'shaft', 'action', 'drive', 'send'],
  },
  {
    id: 'monitor',
    name: 'Health & Shield',
    partLabel: 'Cooling Circuit',
    x: 0.652,
    y: 0.365,
    pos3d: [1.74, 0.54, 0.34],
    focusCam: [4.65, 1.35, 7.2],
    calloutSide: 'right',
    role: 'Monitors system health, blocked folders, secrets & thermal load.',
    status: 'Nominal • Blocked Folders Safe',
    metricKey: 'coolant',
    tone: 'green',
    aliases: ['health', 'shield', 'cooling', 'coolant', 'monitor', 'exhaust'],
  },
];

export default function EngineCore({
  mode = 'thinking',
  awayMode = false,
  rpmTarget = 4800,
  selectedPartId = null,
  onSelectPart,
  hasOpenCards = false,
  isMobile = false,
  resetOrbitSignal = 0,
}) {
  const mountRef = useRef(null);
  const pinElsRef = useRef({});
  const stateRef = useRef({ mode, awayMode, rpmTarget, selectedPartId, isMobile, hasOpenCards });
  const cameraGoalRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const onSelectPartRef = useRef(onSelectPart);

  const [liveRpm, setLiveRpm] = useState(rpmTarget);
  const [coolant, setCoolant] = useState(91);
  const [oilBar, setOilBar] = useState(4.2);
  const [hoveredPartId, setHoveredPartId] = useState(null);
  const [webglError, setWebglError] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [orbitMoved, setOrbitMoved] = useState(false);
  const [calloutCoords, setCalloutCoords] = useState(null);

  useEffect(() => {
    onSelectPartRef.current = onSelectPart;
  }, [onSelectPart]);

  useEffect(() => {
    stateRef.current = { mode, awayMode, rpmTarget, selectedPartId, isMobile, hasOpenCards };
  }, [mode, awayMode, rpmTarget, selectedPartId, isMobile, hasOpenCards]);

  // Reset camera on external signal
  useEffect(() => {
    if (resetOrbitSignal > 0) {
      const targetPos = (stateRef.current.isMobile ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP).clone();
      const targetLook = (stateRef.current.isMobile ? DEFAULT_TARGET_MOBILE : DEFAULT_TARGET_DESKTOP).clone();
      cameraGoalRef.current = { pos: targetPos, target: targetLook };
      setOrbitMoved(false);
    }
  }, [resetOrbitSignal]);

  // Smoothly focus camera when a part is selected
  useEffect(() => {
    if (!selectedPartId) return;
    const part = ENGINE_PARTS.find((p) => p.id === selectedPartId);
    if (!part) return;
    const focusCam = new THREE.Vector3(...part.focusCam);
    const focusTarget = new THREE.Vector3(...part.pos3d).multiplyScalar(0.32);
    cameraGoalRef.current = { pos: focusCam, target: focusTarget };
    setOrbitMoved(true);
  }, [selectedPartId]);

  // Live telemetry drift
  useEffect(() => {
    const id = setInterval(() => {
      const target = stateRef.current.rpmTarget;
      const jitter = Math.round((Math.random() - 0.5) * 120);
      setLiveRpm(Math.max(950, target + jitter));
      setCoolant(stateRef.current.awayMode ? 94 + Math.round(Math.random() * 2) : 90 + Math.round(Math.random() * 2));
      setOilBar(Number((stateRef.current.awayMode ? 4.6 + Math.random() * 0.25 : 4.1 + Math.random() * 0.22).toFixed(1)));
    }, 1100);
    return () => clearInterval(id);
  }, []);

  // Main Three.js WebGL Stage
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Free procedural studio environment reflections for crisp metallic chrome & glass
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.copy(stateRef.current.isMobile ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.minDistance = 3.2;
    controls.maxDistance = 13.0;
    // Full 360° horizontal & near-full vertical orbit
    controls.minPolarAngle = 0.06;
    controls.maxPolarAngle = Math.PI - 0.06;
    controls.target.copy(stateRef.current.isMobile ? DEFAULT_TARGET_MOBILE : DEFAULT_TARGET_DESKTOP);
    controls.update();
    controlsRef.current = controls;

    const onControlStart = () => {
      cameraGoalRef.current = null;
      setOrbitMoved(true);
    };
    controls.addEventListener('start', onControlStart);

    // Obsidian / Orange Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbe4ff, 0x261208, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.35);
    keyLight.position.set(5.5, 6.8, 6.2);
    scene.add(keyLight);

    const coolRimLight = new THREE.DirectionalLight(0x6fb7ff, 1.35);
    coolRimLight.position.set(-5.8, 3.8, -6.0);
    scene.add(coolRimLight);

    const orangeRimLight = new THREE.DirectionalLight(0xff6b1a, 1.65);
    orangeRimLight.position.set(4.5, -2.5, -4.8);
    scene.add(orangeRimLight);

    const sumpLight = new THREE.PointLight(0xff6a16, 4.2, 7.5, 1.7);
    sumpLight.position.set(0, -0.95, 0.48);
    scene.add(sumpLight);

    const intakeLight = new THREE.PointLight(0xff8c42, 2.6, 5.2, 1.8);
    intakeLight.position.set(-1.55, 0.62, 0.72);
    scene.add(intakeLight);

    const sparkLight = new THREE.PointLight(0xffb36b, 3.0, 4.2, 1.8);
    sparkLight.position.set(-1.08, 0.36, 0.15);
    scene.add(sparkLight);

    // Subtle CAD Orbital Studio Rings under the engine (obsidian + orange accents)
    const studioGroup = new THREE.Group();
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(2.86, 2.89, 96),
      new THREE.MeshBasicMaterial({
        color: 0xff6b1a,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = -1.72;
    studioGroup.add(ringOuter);

    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.17, 80),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide,
      })
    );
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = -1.74;
    studioGroup.add(ringInner);

    // Ambient obsidian studio floor reflection disc
    const floorGlow = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 64),
      new THREE.MeshBasicMaterial({
        color: 0xff5e12,
        transparent: true,
        opacity: 0.045,
        depthWrite: false,
      })
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.y = -1.75;
    studioGroup.add(floorGlow);
    scene.add(studioGroup);

    // Subtle floating orange ember dust motes around engine core
    const dustCount = 90;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 1.8 + Math.random() * 2.8;
      const a = Math.random() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 3.1;
      dustPos[i * 3 + 2] = Math.sin(a) * r * 0.72;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustCanvas = document.createElement('canvas');
    dustCanvas.width = 64;
    dustCanvas.height = 64;
    const dCtx = dustCanvas.getContext('2d');
    const dGrad = dCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    dGrad.addColorStop(0, 'rgba(255, 224, 180, 1)');
    dGrad.addColorStop(0.28, 'rgba(255, 132, 46, 0.85)');
    dGrad.addColorStop(0.7, 'rgba(255, 92, 16, 0.18)');
    dGrad.addColorStop(1, 'rgba(255, 92, 16, 0)');
    dCtx.fillStyle = dGrad;
    dCtx.fillRect(0, 0, 64, 64);
    const dustTex = new THREE.CanvasTexture(dustCanvas);

    const dustMat = new THREE.PointsMaterial({
      color: 0xffa65c,
      map: dustTex,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Load public/engine.glb via GLTFLoader
    const engineRoot = new THREE.Group();
    scene.add(engineRoot);

    let animRefs = {
      crank: null,
      flywheel: null,
      output: null,
      camFront: null,
      camRear: null,
      pistons: [],
      rods: [],
      sparks: [],
      isProcedural: false,
    };

    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      './engine.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;

        // Auto-center & normalize if someone ever swaps in an external GLB
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z);
        const hasNamedAnim = Boolean(model.getObjectByName('anim_crankshaft'));
        if (!hasNamedAnim && maxDim > 0.001) {
          const targetSpan = 4.9;
          const s = targetSpan / maxDim;
          model.scale.setScalar(s);
          model.position.sub(center.multiplyScalar(s));
        }

        // Enhance glass & emissive readability cleanly
        model.traverse((child) => {
          if (!child.isMesh) return;
          child.castShadow = false;
          child.receiveShadow = false;
          if (child.material && child.material.name === 'mat_obsidian_glass') {
            child.material.depthWrite = false;
            child.material.transparent = true;
            child.material.opacity = 0.24;
          }
          if (child.material && child.material.name === 'mat_liner_glass') {
            child.material.depthWrite = false;
            child.material.transparent = true;
            child.material.opacity = 0.22;
          }
        });

        engineRoot.add(model);

        if (hasNamedAnim) {
          animRefs = {
            crank: model.getObjectByName('anim_crankshaft') || null,
            flywheel: model.getObjectByName('anim_flywheel') || null,
            output: model.getObjectByName('anim_output_shaft') || null,
            camFront: model.getObjectByName('anim_cam_front') || null,
            camRear: model.getObjectByName('anim_cam_rear') || null,
            pistons: Array.from({ length: CYL_COUNT }, (_, i) => model.getObjectByName(`anim_piston_${i}`) || null),
            rods: Array.from({ length: CYL_COUNT }, (_, i) => model.getObjectByName(`anim_rod_${i}`) || null),
            sparks: Array.from({ length: CYL_COUNT }, (_, i) => model.getObjectByName(`anim_spark_${i}`) || null),
            isProcedural: true,
          };
        }

        setModelLoaded(true);
      },
      undefined,
      () => {
        if (!disposed) setWebglError(true);
      }
    );

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Background click clears active pin (if user clicked without dragging)
    let downPos = null;
    const onPointerDown = (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e) => {
      if (!downPos) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (dist < 5 && e.target === renderer.domElement) {
        onSelectPartRef.current?.(null);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let rafId;
    let lastTs = performance.now();
    let crankAngle = 0;
    let smoothRpm = stateRef.current.rpmTarget;
    const projVec = new THREE.Vector3();
    const CYL_X = [-1.08, -0.36, 0.36, 1.08];
    let lastCalloutKey = '';

    const animate = (ts) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const { rpmTarget: targetRpm, awayMode: isAway, mode: curMode, selectedPartId: activePartId } = stateRef.current;
      smoothRpm += (targetRpm - smoothRpm) * Math.min(1, dt * 3.4);
      const visualOmega = (smoothRpm / 4800) * (isAway ? 11.2 : 8.4);
      crankAngle = (crankAngle + dt * visualOmega) % (Math.PI * 4);

      const sparkBoost = isAway || curMode === 'executing' ? 1.35 : curMode === 'thinking' ? 1.1 : 0.85;

      // Subtle breathing float of the whole engine assembly
      engineRoot.position.y = Math.sin(ts * 0.0014) * 0.045;
      ringOuter.rotation.z = ts * 0.00018;
      ringInner.rotation.z = -ts * 0.00028;
      dustPoints.rotation.y = ts * 0.00009;

      // Animate core lights synced to firing order
      const sumpPulse = 0.5 + 0.5 * Math.sin(crankAngle * 2);
      sumpLight.intensity = (3.1 + sumpPulse * 2.1) * sparkBoost;
      intakeLight.intensity = (2.0 + Math.sin(ts * 0.004) * 0.55) * sparkBoost;

      // True articulated inline-4 engine kinematics
      if (animRefs.isProcedural) {
        if (animRefs.crank) animRefs.crank.rotation.x = crankAngle;
        if (animRefs.flywheel) animRefs.flywheel.rotation.x = crankAngle;
        if (animRefs.output) animRefs.output.rotation.x = crankAngle;
        if (animRefs.camFront) animRefs.camFront.rotation.x = crankAngle * 0.5;
        if (animRefs.camRear) animRefs.camRear.rotation.x = crankAngle * 0.5;

        let hottestFlash = 0;
        let hottestX = CYL_X[0];

        for (let i = 0; i < CYL_COUNT; i++) {
          const theta = CRANK_PHASE[i] + crankAngle;
          const jz = Math.sin(theta) * CRANK_RADIUS;
          const jy = CRANK_Y + Math.cos(theta) * CRANK_RADIUS;
          const wristY = jy + Math.sqrt(Math.max(0.0001, ROD_LENGTH * ROD_LENGTH - jz * jz));

          if (animRefs.pistons[i]) {
            animRefs.pistons[i].position.y = wristY;
          }
          if (animRefs.rods[i]) {
            animRefs.rods[i].position.y = wristY;
            animRefs.rods[i].rotation.x = Math.atan2(-jz, wristY - jy);
          }

          const cycleDiff = ((crankAngle - FIRE_ORDER_OFFSET[i]) % (Math.PI * 4) + Math.PI * 4) % (Math.PI * 4);
          let flash = 0;
          if (cycleDiff < 1.15) {
            flash = Math.pow(1 - cycleDiff / 1.15, 2.2) * sparkBoost;
          }
          if (animRefs.sparks[i]?.material) {
            animRefs.sparks[i].material.opacity = 0.1 + Math.min(0.88, flash * 0.78);
            animRefs.sparks[i].material.emissiveIntensity = 1.0 + flash * 3.8;
          }
          if (flash > hottestFlash) {
            hottestFlash = flash;
            hottestX = CYL_X[i];
          }
        }

        sparkLight.position.x += (hottestX - sparkLight.position.x) * Math.min(1, dt * 14);
        sparkLight.intensity = 1.6 + hottestFlash * 5.2;
      }

      // Smooth camera transition toward selected part or reset target
      if (cameraGoalRef.current) {
        const alpha = Math.min(1, dt * 5.2);
        camera.position.lerp(cameraGoalRef.current.pos, alpha);
        controls.target.lerp(cameraGoalRef.current.target, alpha);
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.03 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.02
        ) {
          cameraGoalRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      // Project all 8 touchable 3D anatomy pins directly to screen space
      const rect = renderer.domElement.getBoundingClientRect();
      const cw = rect.width || width;
      const ch = rect.height || height;
      const rootY = engineRoot.position.y;

      for (const part of ENGINE_PARTS) {
        const el = pinElsRef.current[part.id];
        if (!el) continue;
        projVec.set(part.pos3d[0], part.pos3d[1] + rootY, part.pos3d[2]);
        projVec.project(camera);

        const inFront = projVec.z >= -1 && projVec.z <= 1;
        const sx = (projVec.x * 0.5 + 0.5) * cw;
        const sy = (-projVec.y * 0.5 + 0.5) * ch;

        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.opacity = inFront ? '1' : '0';
        el.style.pointerEvents = inFront ? 'auto' : 'none';
      }

      // Update live screen coordinate for active callout leader line on desktop
      if (activePartId && !stateRef.current.isMobile) {
        const part = ENGINE_PARTS.find((p) => p.id === activePartId);
        if (part) {
          projVec.set(part.pos3d[0], part.pos3d[1] + rootY, part.pos3d[2]);
          projVec.project(camera);
          const sx = Math.round((projVec.x * 0.5 + 0.5) * cw);
          const sy = Math.round((-projVec.y * 0.5 + 0.5) * ch);
          const key = `${activePartId}:${sx}:${sy}:${cw}x${ch}`;
          if (key !== lastCalloutKey) {
            lastCalloutKey = key;
            setCalloutCoords({ id: activePartId, sx, sy, cw, ch });
          }
        }
      } else if (lastCalloutKey !== '') {
        lastCalloutKey = '';
        setCalloutCoords(null);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTarget.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      dustTex.dispose();
      renderer.dispose();
    };
  }, []);

  const activePart = ENGINE_PARTS.find((p) => p.id === (selectedPartId || hoveredPartId)) || null;
  const selectedPart = ENGINE_PARTS.find((p) => p.id === selectedPartId) || null;
  const rpmPct = Math.min(100, Math.max(16, (liveRpm / 7000) * 100));

  const getMetricValue = (key) => {
    if (key === 'rpm') return `${liveRpm.toLocaleString('en-IN')} RPM`;
    if (key === 'coolant') return `${coolant}°C • ${oilBar} bar`;
    if (key === 'thinking') return mode === 'listening' ? 'Listening' : awayMode ? 'Autonomous' : 'Active';
    if (key === 'safety') return 'LOCKED (0 Auto-Send)';
    return 'Online';
  };

  // Screen-space leader line geometry for desktop callout
  const leaderGeometry = (() => {
    if (isMobile || !activePart || !calloutCoords || calloutCoords.id !== activePart.id) return null;
    const { sx, sy, cw, ch } = calloutCoords;
    const onLeft = sx < cw * 0.45;
    const onTop = sy < ch * 0.45;
    const boxW = 264;
    const boxH = 112;
    const ex = onLeft ? Math.max(24 + boxW, sx - 90) : Math.min(cw - 24 - boxW, sx + 90);
    const ey = onTop ? Math.max(122, sy - 64) : Math.min(ch - 210, sy + 64);
    const mx = sx + (ex - sx) * 0.48;
    const boxX = onLeft ? Math.max(16, ex - boxW - 10) : Math.min(cw - boxW - 16, ex + 10);
    const boxY = Math.max(100, Math.min(ch - boxH - 180, ey - boxH * 0.45));
    return { sx, sy, mx, ey, ex, boxX, boxY, boxW, boxH };
  })();

  const handleResetView = () => {
    const pos = (isMobile ? DEFAULT_CAM_MOBILE : DEFAULT_CAM_DESKTOP).clone();
    const target = (isMobile ? DEFAULT_TARGET_MOBILE : DEFAULT_TARGET_DESKTOP).clone();
    cameraGoalRef.current = { pos, target };
    setOrbitMoved(false);
    onSelectPart?.(null);
  };

  return (
    <>
      {/* Top-center compact Engine Telemetry Strip */}
      <div className="engine-telemetry-strip" role="status" aria-live="polite">
        <div className={`tele-pill ${mode === 'thinking' || awayMode ? 'active' : ''}`}>
          <Cpu size={13} />
          <span>{awayMode ? 'Autonomous' : mode === 'listening' ? 'Listening' : 'Thinking'}</span>
          <span className="dot-bar" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </div>
        <div className="tele-divider" />
        <div className={`tele-pill ${mode === 'watching' ? 'active' : ''}`}>
          <Eye size={13} />
          <span>{webglError ? 'Fallback' : modelLoaded ? '3D GLB' : 'Loading'}</span>
        </div>
        <div className="tele-divider" />
        <div className="tele-rpm">
          <Gauge size={13} color="#ff8c42" />
          <span>RPM {liveRpm.toLocaleString('en-IN')}</span>
          <div className="rpm-meter" aria-hidden="true">
            <div className="rpm-meter-fill" style={{ width: `${rpmPct}%` }} />
          </div>
        </div>
        {(orbitMoved || selectedPartId) && (
          <>
            <div className="tele-divider" />
            <button
              type="button"
              className="tele-reset-btn"
              onClick={handleResetView}
              title="Reset 360° 3D camera"
            >
              <RotateCcw size={12} />
              <span>3D Reset</span>
            </button>
          </>
        )}
      </div>

      {/* True Three.js WebGL Stage with Full 360° OrbitControls */}
      <div className={`webgl-engine-stage ${hasOpenCards && isMobile ? 'docked-top' : ''}`}>
        <div className="webgl-aura-backdrop" aria-hidden="true" />

        {webglError ? (
          <img
            src="./ultron-engine-core.jpg"
            alt="ULTRON Engine Core"
            className="engine-core-img"
            style={{ maxWidth: 'min(80vw, 1080px)', objectFit: 'contain' }}
          />
        ) : (
          <div ref={mountRef} className="webgl-mount" aria-label="Interactive 3D ULTRON Engine Model" />
        )}

        {/* Screen-space projected Touchable 3D Anatomy Pins (all 8 subsystems) */}
        {!webglError && (
          <div className="webgl-pins-layer" aria-label="Engine Anatomy Pins">
            {ENGINE_PARTS.map((part) => {
              const isActive = selectedPartId === part.id;
              const isHovered = hoveredPartId === part.id;
              return (
                <button
                  key={part.id}
                  id={`engine-part-${part.id}`}
                  ref={(el) => {
                    pinElsRef.current[part.id] = el;
                  }}
                  type="button"
                  className={`anatomy-node webgl-pin tone-${part.tone} ${isActive ? 'active' : ''} ${isHovered ? 'hovered' : ''}`}
                  style={{ left: 0, top: 0, opacity: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPart?.(isActive ? null : part.id);
                  }}
                  onMouseEnter={() => {
                    if (!isMobile) setHoveredPartId(part.id);
                  }}
                  onMouseLeave={() => {
                    if (!isMobile) setHoveredPartId(null);
                  }}
                  aria-label={`Inspect ${part.name} (${part.partLabel})`}
                  title={`${part.name} — tap to inspect`}
                >
                  <span className="anatomy-node-ring" />
                  <span className="anatomy-node-core" />
                  {!isMobile && !activePart && (
                    <span className="anatomy-micro-tag">{part.name.replace('ULTRON ', '')}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Desktop Animated SVG Leader Line + Glass Callout */}
        {leaderGeometry && activePart && (() => {
          const strokeColor =
            activePart.tone === 'green'
              ? '#22c55e'
              : activePart.tone === 'blue'
                ? '#38bdf8'
                : '#ff8c42';
          return (
            <svg
              key={activePart.id}
              className="leader-overlay-svg"
              aria-hidden="true"
            >
              <circle
                cx={leaderGeometry.sx}
                cy={leaderGeometry.sy}
                r="17"
                fill="none"
                stroke={strokeColor}
                strokeWidth="1.4"
                opacity="0.55"
                className="leader-ring-pulse"
              />
              <circle cx={leaderGeometry.sx} cy={leaderGeometry.sy} r="5" fill={strokeColor} />
              <polyline
                points={`${leaderGeometry.sx},${leaderGeometry.sy} ${leaderGeometry.mx},${leaderGeometry.ey} ${leaderGeometry.ex},${leaderGeometry.ey}`}
                fill="none"
                stroke={strokeColor}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="leader-draw-line"
              />
              <circle cx={leaderGeometry.ex} cy={leaderGeometry.ey} r="3.2" fill={strokeColor} />
              <foreignObject
                x={leaderGeometry.boxX}
                y={leaderGeometry.boxY}
                width={leaderGeometry.boxW}
                height={leaderGeometry.boxH}
              >
                <div className={`anatomy-callout-box tone-${activePart.tone}`}>
                  <div className="anatomy-callout-eyebrow">
                    {activePart.partLabel} · {getMetricValue(activePart.metricKey)}
                  </div>
                  <div className="anatomy-callout-title">{activePart.name}</div>
                  <div className="anatomy-callout-desc">{activePart.role}</div>
                </div>
              </foreignObject>
            </svg>
          );
        })()}

        {/* Subtle interactive 360° hint */}
        {!hasOpenCards && !selectedPartId && !isMobile && (
          <div className="engine-bottom-hint-3d">
            <Sparkles size={12} color="#ff8c42" />
            <span>Drag for full 360° orbit · Scroll to zoom · Tap any of 8 glowing pins</span>
          </div>
        )}
      </div>

      {/* Mobile Compact Inspection Sheet when a part is touched on phone */}
      {isMobile && selectedPart && (
        <div className="mobile-part-sheet" role="status" aria-live="polite">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <div className="anatomy-callout-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {selectedPart.id === 'brain' ? <Brain size={11} /> : selectedPart.id === 'safety' ? <Lock size={11} /> : <Sparkles size={11} />}
                <span>{selectedPart.partLabel} · {getMetricValue(selectedPart.metricKey)}</span>
              </div>
              <div className="anatomy-callout-title">{selectedPart.name}</div>
            </div>
            <button
              type="button"
              className="card-ctrl-btn close"
              onClick={() => onSelectPart?.(null)}
              aria-label="Close part detail"
            >
              <X size={15} />
            </button>
          </div>
          <div className="anatomy-callout-desc">{selectedPart.role}</div>
          <div className="mobile-part-status">{selectedPart.status}</div>
        </div>
      )}
    </>
  );
}
