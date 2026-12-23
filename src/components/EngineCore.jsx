import React, { useEffect, useRef, useState } from 'react';
import { Brain, Cpu, Eye, Gauge, Lock, RotateCcw, Sparkles, X } from 'lucide-react';

/**
 * ULTRON 3D INTERACTIVE ENGINE ANATOMY
 * ----------------------------------------------------------------------------
 * Uses the exact approved 4-cylinder inline cutaway image inside a real
 * interactive CSS 3D preserve-3d stage (drag to orbit/tilt with mouse or touch,
 * gentle breathing inertia, multi-depth CAD + Canvas2D + interactive hotspot layers).
 *
 * Every mechanical part is a real living ULTRON subsystem.
 * Tap / click any part (or ask ULTRON by voice/text, e.g. "show brain",
 * "what is memory") to draw an animated SVG leader line with its name,
 * live status, and what that part does.
 */

const CYLINDERS = [
  { id: 1, cx: 0.382, w: 0.039, crankPhase: 0, fireOffset: 0 },
  { id: 2, cx: 0.449, w: 0.041, crankPhase: Math.PI, fireOffset: Math.PI * 3 },
  { id: 3, cx: 0.526, w: 0.041, crankPhase: Math.PI, fireOffset: Math.PI },
  { id: 4, cx: 0.594, w: 0.039, crankPhase: 0, fireOffset: Math.PI * 2 },
];

const MAIN_ENERGY_PATH = [
  { x: 0.304, y: 0.296 },
  { x: 0.336, y: 0.305 },
  { x: 0.352, y: 0.348 },
  { x: 0.365, y: 0.392 },
  { x: 0.392, y: 0.411 },
  { x: 0.448, y: 0.414 },
  { x: 0.526, y: 0.414 },
  { x: 0.594, y: 0.417 },
  { x: 0.629, y: 0.436 },
  { x: 0.649, y: 0.492 },
  { x: 0.652, y: 0.585 },
];

const BRANCH_PATHS = CYLINDERS.map((cyl, idx) => [
  { x: cyl.cx - (idx === 0 ? 0.008 : 0), y: 0.408 },
  { x: cyl.cx, y: 0.435 },
  { x: cyl.cx, y: 0.464 },
]);

// Interactive ULTRON Engine Anatomy Nodes (normalized coords on 1344x756)
export const ENGINE_PARTS = [
  {
    id: 'brain',
    name: 'ULTRON Brain',
    partLabel: 'Camshafts & Head',
    x: 0.488,
    y: 0.295,
    calloutSide: 'top-right',
    cardOffset: { dx: 120, dy: -115 },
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
    calloutSide: 'left',
    cardOffset: { dx: -250, dy: -90 },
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
    calloutSide: 'bottom-left',
    cardOffset: { dx: -275, dy: 90 },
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
    calloutSide: 'bottom-right',
    cardOffset: { dx: 115, dy: 95 },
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
    calloutSide: 'left',
    cardOffset: { dx: -215, dy: 82 },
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
    calloutSide: 'bottom',
    cardOffset: { dx: -105, dy: 115 },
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
    calloutSide: 'right',
    cardOffset: { dx: 40, dy: -105 },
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
    calloutSide: 'right',
    cardOffset: { dx: 110, dy: -75 },
    role: 'Monitors system health, blocked folders, secrets & thermal load.',
    status: 'Nominal • Blocked Folders Safe',
    metricKey: 'coolant',
    tone: 'green',
    aliases: ['health', 'shield', 'cooling', 'coolant', 'monitor', 'pipe', 'exhaust'],
  },
];

function samplePolyline(pts, t) {
  const clamped = Math.max(0, Math.min(1, t));
  const totalSegs = pts.length - 1;
  const scaled = clamped * totalSegs;
  const i = Math.min(totalSegs - 1, Math.floor(scaled));
  const local = scaled - i;
  return {
    x: pts[i].x + (pts[i + 1].x - pts[i].x) * local,
    y: pts[i].y + (pts[i + 1].y - pts[i].y) * local,
  };
}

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
  const canvasRef = useRef(null);
  const stateRef = useRef({ mode, awayMode, rpmTarget, selectedPartId });
  const dragRef = useRef(null);

  const [liveRpm, setLiveRpm] = useState(rpmTarget);
  const [coolant, setCoolant] = useState(91);
  const [oilBar, setOilBar] = useState(4.2);

  // Interactive 3D tilt/orbit state
  const [orbit, setOrbit] = useState({ rx: 5, ry: -6, zoom: 1 });
  const [isDragging3D, setIsDragging3D] = useState(false);
  const [hoveredPartId, setHoveredPartId] = useState(null);

  useEffect(() => {
    stateRef.current = { mode, awayMode, rpmTarget, selectedPartId };
  }, [mode, awayMode, rpmTarget, selectedPartId]);

  useEffect(() => {
    if (resetOrbitSignal > 0) {
      setOrbit({ rx: 4, ry: -5, zoom: 1 });
    }
  }, [resetOrbitSignal]);

  // Gentle auto-angle camera slightly toward selected part when inspecting!
  useEffect(() => {
    if (!selectedPartId) return;
    const part = ENGINE_PARTS.find((p) => p.id === selectedPartId);
    if (!part) return;
    const targetRy = (part.x - 0.5) * -28;
    const targetRx = (part.y - 0.5) * 18;
    setOrbit((prev) => ({
      rx: Math.max(-22, Math.min(22, targetRx)),
      ry: Math.max(-32, Math.min(32, targetRy)),
      zoom: prev.zoom > 1 ? prev.zoom : 1.04,
    }));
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

  // 60fps Canvas2D mechanical + energy core animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId;
    let lastTs = performance.now();
    let crankAngle = 0;
    let smoothRpm = stateRef.current.rpmTarget;

    const particles = Array.from({ length: 62 }, (_, i) => ({
      pathType: i < 36 ? 'main' : i % 4,
      t: Math.random(),
      speed: 0.18 + Math.random() * 0.28,
      size: 1.5 + Math.random() * 2.1,
      alpha: 0.45 + Math.random() * 0.5,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const render = (ts) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      const { rpmTarget: target, awayMode: isAway, mode: curMode, selectedPartId: activePart } = stateRef.current;
      smoothRpm += (target - smoothRpm) * Math.min(1, dt * 3.4);

      const visualOmega = (smoothRpm / 4800) * (isAway ? 12.2 : 9.4);
      crankAngle = (crankAngle + dt * visualOmega) % (Math.PI * 4);

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const crankY = 0.625 * H;
      const crankThrowY = 0.025 * H;
      const crankThrowX = 0.011 * W;
      const rodLen = 0.114 * H;
      const sparkBoost = isAway || curMode === 'executing' ? 1.28 : curMode === 'thinking' ? 1.08 : 0.85;

      // 1. Oil sump thermal core glow synced to crank firing
      const sumpPulse = 0.5 + 0.5 * Math.sin(crankAngle * 2);
      const sumpGrad = ctx.createRadialGradient(0.49 * W, 0.585 * H, W * 0.01, 0.49 * W, 0.585 * H, W * 0.175);
      sumpGrad.addColorStop(0, `rgba(255, 112, 28, ${(0.09 + sumpPulse * 0.085) * sparkBoost})`);
      sumpGrad.addColorStop(0.55, `rgba(255, 76, 12, ${(0.04 + sumpPulse * 0.03) * sparkBoost})`);
      sumpGrad.addColorStop(1, 'rgba(255, 76, 12, 0)');
      ctx.fillStyle = sumpGrad;
      ctx.fillRect(0.28 * W, 0.42 * H, 0.42 * W, 0.34 * H);

      // Highlight glow around currently touched part
      if (activePart) {
        const ptObj = ENGINE_PARTS.find((p) => p.id === activePart);
        if (ptObj) {
          const hx = ptObj.x * W;
          const hy = ptObj.y * H;
          const hPulse = 0.55 + 0.45 * Math.sin(ts * 0.006);
          const hGrad = ctx.createRadialGradient(hx, hy, W * 0.004, hx, hy, W * 0.095);
          hGrad.addColorStop(0, `rgba(255, 145, 58, ${0.32 * hPulse})`);
          hGrad.addColorStop(0.5, `rgba(255, 107, 26, ${0.12 * hPulse})`);
          hGrad.addColorStop(1, 'rgba(255, 107, 26, 0)');
          ctx.fillStyle = hGrad;
          ctx.beginPath();
          ctx.arc(hx, hy, W * 0.095, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Left Flywheel Rotating Teeth (3D perspective elliptical gear)
      const fwX = 0.242 * W;
      const fwY = 0.622 * H;
      const fwRx = 0.021 * W;
      const fwRy = 0.072 * H;
      const teethCount = 18;
      ctx.save();
      for (let i = 0; i < teethCount; i++) {
        const a = (i / teethCount) * Math.PI * 2 + crankAngle;
        const depth = Math.sin(a);
        const yOff = Math.cos(a) * fwRy;
        const xOff = depth * fwRx * 0.34;
        if (depth > -0.28) {
          const alpha = 0.16 + (depth + 0.28) * 0.42;
          ctx.strokeStyle = depth > 0.72 ? `rgba(255, 152, 74, ${alpha})` : `rgba(255, 255, 255, ${alpha * 0.68})`;
          ctx.lineWidth = Math.max(1, W * 0.0014);
          ctx.beginPath();
          ctx.moveTo(fwX + xOff - fwRx * 0.6, fwY + yOff);
          ctx.lineTo(fwX + xOff + fwRx * 0.45, fwY + yOff);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Right Output Shaft torque pulse
      const rsX = 0.748 * W;
      const rsY = 0.622 * H;
      const rsPulse = 0.5 + 0.5 * Math.sin(crankAngle * 2 + 0.8);
      const rsGrad = ctx.createRadialGradient(rsX, rsY, 1, rsX, rsY, 0.036 * W);
      rsGrad.addColorStop(0, `rgba(255, 158, 92, ${0.22 + rsPulse * 0.22})`);
      rsGrad.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = rsGrad;
      ctx.beginPath();
      ctx.arc(rsX, rsY, 0.036 * W, 0, Math.PI * 2);
      ctx.fill();

      // 3. Intake Manifold glowing energy ribbon + particles
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      MAIN_ENERGY_PATH.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x * W, p.y * H);
        else ctx.lineTo(p.x * W, p.y * H);
      });
      ctx.strokeStyle = `rgba(255, 114, 30, ${0.14 + sumpPulse * 0.09})`;
      ctx.lineWidth = Math.max(2, W * 0.0042);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      const flowSpeedMult = (smoothRpm / 4200) * (isAway ? 1.4 : 1.0);
      for (const pt of particles) {
        pt.t = (pt.t + dt * pt.speed * flowSpeedMult) % 1;
        const pos =
          pt.pathType === 'main'
            ? samplePolyline(MAIN_ENERGY_PATH, pt.t)
            : samplePolyline(BRANCH_PATHS[pt.pathType], pt.t);
        const px = pos.x * W;
        const py = pos.y * H;
        const rad = pt.size * (W / 1200) * (isAway ? 1.2 : 1.0);

        const pGrad = ctx.createRadialGradient(px, py, 0, px, py, rad * 3.2);
        pGrad.addColorStop(0, `rgba(255, 232, 195, ${pt.alpha})`);
        pGrad.addColorStop(0.35, `rgba(255, 112, 24, ${pt.alpha * 0.85})`);
        pGrad.addColorStop(1, 'rgba(255, 92, 12, 0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(px, py, rad * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Reciprocating Pistons ×4, Connecting Rods, Camshafts & Combustion Flashes
      CYLINDERS.forEach((cyl, idx) => {
        const theta = crankAngle + cyl.crankPhase;
        const cx = cyl.cx * W;
        const pw = cyl.w * W;
        const ph = 0.056 * H;

        const journalX = cx + Math.sin(theta) * crankThrowX;
        const journalY = crankY - Math.cos(theta) * crankThrowY;
        const dySq = Math.max(0.0001, rodLen * rodLen - (journalX - cx) * (journalX - cx));
        const wristY = journalY - Math.sqrt(dySq);
        const crownY = wristY - 0.025 * H;

        const cycleDiff = ((crankAngle - cyl.fireOffset) % (Math.PI * 4) + Math.PI * 4) % (Math.PI * 4);
        let flash = 0;
        if (cycleDiff < 1.1) {
          flash = Math.pow(1 - cycleDiff / 1.1, 2.2) * sparkBoost;
        }

        // Upper camshaft lobes & valve springs (Brain layer!)
        const camY = 0.305 * H;
        const valveOpen = Math.max(0, Math.sin(crankAngle * 0.5 + idx * 1.57)) * 0.014 * H;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 168, 92, ${0.28 + flash * 0.65})`;
        ctx.lineWidth = Math.max(1.2, W * 0.0014);
        [-0.24, 0.24].forEach((offset) => {
          const vx = cx + pw * offset;
          ctx.beginPath();
          ctx.moveTo(vx, camY);
          ctx.lineTo(vx, camY + 0.078 * H + valveOpen);
          ctx.stroke();

          for (let c = 0; c < 4; c++) {
            const sy = camY + 0.024 * H + (c / 4) * (0.045 * H + valveOpen);
            ctx.beginPath();
            ctx.moveTo(vx - pw * 0.12, sy);
            ctx.lineTo(vx + pw * 0.12, sy + 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.22 + flash * 0.38})`;
            ctx.stroke();
          }
        });
        ctx.restore();

        // Combustion flash
        if (flash > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const cGrad = ctx.createRadialGradient(cx, crownY - 0.008 * H, 1, cx, crownY - 0.006 * H, pw * 1.25);
          cGrad.addColorStop(0, `rgba(255, 246, 224, ${Math.min(0.95, flash * 0.9)})`);
          cGrad.addColorStop(0.28, `rgba(255, 128, 34, ${Math.min(0.85, flash * 0.78)})`);
          cGrad.addColorStop(0.68, `rgba(255, 82, 10, ${Math.min(0.45, flash * 0.36)})`);
          cGrad.addColorStop(1, 'rgba(255, 82, 10, 0)');
          ctx.fillStyle = cGrad;
          ctx.beginPath();
          ctx.ellipse(cx, crownY - 0.008 * H, pw * 1.15, pw * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Translucent piston body + rings
        ctx.save();
        const pGrad = ctx.createLinearGradient(cx - pw * 0.5, crownY, cx + pw * 0.5, crownY);
        pGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
        pGrad.addColorStop(0.5, `rgba(255, 225, 195, ${0.18 + flash * 0.34})`);
        pGrad.addColorStop(1, 'rgba(255,255,255,0.06)');
        ctx.fillStyle = pGrad;
        ctx.fillRect(cx - pw * 0.44, crownY, pw * 0.88, ph * 0.76);

        ctx.strokeStyle = `rgba(255, 190, 125, ${0.46 + flash * 0.5})`;
        ctx.lineWidth = Math.max(1.4, W * 0.0017);
        ctx.beginPath();
        ctx.moveTo(cx - pw * 0.44, crownY);
        ctx.lineTo(cx + pw * 0.44, crownY);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 255, 255, ${0.28 + flash * 0.25})`;
        ctx.lineWidth = Math.max(1, W * 0.001);
        [0.14, 0.26].forEach((rOff) => {
          ctx.beginPath();
          ctx.moveTo(cx - pw * 0.42, crownY + ph * rOff);
          ctx.lineTo(cx + pw * 0.42, crownY + ph * rOff);
          ctx.stroke();
        });

        // Articulated Connecting Rod
        ctx.strokeStyle = `rgba(255, 178, 118, ${0.44 + flash * 0.38})`;
        ctx.lineWidth = Math.max(2.6, pw * 0.14);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, wristY);
        ctx.lineTo(journalX, journalY);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 245, 232, ${0.28 + flash * 0.25})`;
        ctx.lineWidth = Math.max(1, pw * 0.045);
        ctx.beginPath();
        ctx.moveTo(cx, wristY);
        ctx.lineTo(journalX, journalY);
        ctx.stroke();

        ctx.fillStyle = `rgba(255, 200, 140, ${0.58 + flash * 0.4})`;
        ctx.beginPath();
        ctx.arc(cx, wristY, Math.max(2.2, pw * 0.095), 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 118, 32, ${0.55 + flash * 0.35})`;
        ctx.lineWidth = Math.max(1.5, W * 0.0015);
        ctx.beginPath();
        ctx.arc(journalX, journalY, Math.max(3.5, pw * 0.17), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // 5. Crankshaft horizontal energy sweep
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulseX = (0.31 + ((crankAngle / (Math.PI * 4)) % 1) * 0.38) * W;
      const crGrad = ctx.createRadialGradient(pulseX, crankY, 1, pulseX, crankY, W * 0.055);
      crGrad.addColorStop(0, `rgba(255, 140, 50, ${0.28 * sparkBoost})`);
      crGrad.addColorStop(1, 'rgba(255, 100, 20, 0)');
      ctx.fillStyle = crGrad;
      ctx.beginPath();
      ctx.arc(pulseX, crankY, W * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 6. Neural pulse waveform on left
      ctx.save();
      const wfX0 = 0.215 * W;
      const wfY0 = 0.415 * H;
      const wfW = 0.068 * W;
      const wfH = 0.022 * H;
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const env = Math.sin(u * Math.PI);
        const amp = Math.sin(u * 16 - ts * 0.011) * env * wfH * (curMode === 'thinking' || isAway ? 1 : 0.45);
        const x = wfX0 + u * wfW;
        const y = wfY0 + amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(255, 128, 44, 0.78)';
      ctx.lineWidth = Math.max(1.2, W * 0.0012);
      ctx.stroke();
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Drag-to-Orbit 3D Engine Handlers
  const handleStagePointerDown = (e) => {
    if (e.target.closest('button')) return;
    setIsDragging3D(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initRx: orbit.rx,
      initRy: orbit.ry,
      moved: false,
    };

    const onMove = (ev) => {
      if (!dragRef.current) return;
      const dx = ev.clientX - dragRef.current.startX;
      const dy = ev.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
      setOrbit((prev) => ({
        ...prev,
        ry: Math.max(-36, Math.min(36, dragRef.current.initRy + dx * 0.14)),
        rx: Math.max(-24, Math.min(24, dragRef.current.initRx - dy * 0.12)),
      }));
    };

    const onUp = () => {
      setIsDragging3D(false);
      if (dragRef.current && !dragRef.current.moved) {
        onSelectPart?.(null);
      }
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleStageWheel = (e) => {
    if (isMobile) return;
    setOrbit((prev) => ({
      ...prev,
      zoom: Math.max(0.86, Math.min(1.24, prev.zoom - e.deltaY * 0.0006)),
    }));
  };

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

  // Compute SVG leader line target for desktop callout
  const getCalloutAnchor = (part) => {
    const sx = part.x * 1344;
    const sy = part.y * 756;
    let ex = sx + 120;
    let ey = sy - 85;
    if (part.id === 'brain') {
      ex = 760;
      ey = 112;
    } else if (part.id === 'intake') {
      ex = 198;
      ey = 152;
    } else if (part.id === 'memory') {
      ex = 220;
      ey = 528;
    } else if (part.id === 'workers') {
      ex = 875;
      ey = 588;
    } else if (part.id === 'safety') {
      ex = 160;
      ey = 626;
    } else if (part.id === 'power') {
      ex = 610;
      ey = 668;
    } else if (part.id === 'output') {
      ex = 1045;
      ey = 520;
    } else if (part.id === 'monitor') {
      ex = 985;
      ey = 178;
    }
    const mx = sx + (ex - sx) * 0.48;
    const alignRight = ex < sx;
    return { sx, sy, mx, ey, ex, alignRight };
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
          <span>Ready</span>
        </div>
        <div className="tele-divider" />
        <div className="tele-rpm">
          <Gauge size={13} color="#ff8c42" />
          <span>RPM {liveRpm.toLocaleString('en-IN')}</span>
          <div className="rpm-meter" aria-hidden="true">
            <div className="rpm-meter-fill" style={{ width: `${rpmPct}%` }} />
          </div>
        </div>
        {!isMobile && (orbit.rx !== 5 || orbit.ry !== -6 || orbit.zoom !== 1) && (
          <>
            <div className="tele-divider" />
            <button
              type="button"
              className="tele-reset-btn"
              onClick={() => {
                setOrbit({ rx: 5, ry: -6, zoom: 1 });
                onSelectPart?.(null);
              }}
              title="Reset 3D angle"
            >
              <RotateCcw size={12} />
              <span>3D Reset</span>
            </button>
          </>
        )}
      </div>

      {/* Interactive 3D Perspective Living Engine Stage */}
      <div
        className={`engine-backdrop-layer interactive-3d ${isDragging3D ? 'dragging' : ''} ${hasOpenCards && isMobile ? 'docked-top' : ''}`}
        onPointerDown={handleStagePointerDown}
        onWheel={handleStageWheel}
      >
        <div
          className={`engine-stage engine-stage-3d ${!isDragging3D && !selectedPartId ? 'idle-float-3d' : ''}`}
          style={{
            transform: `perspective(1300px) rotateX(${orbit.rx}deg) rotateY(${orbit.ry}deg) scale(${orbit.zoom})`,
          }}
        >
          {/* Back 3D CAD Depth Plane */}
          <div className="engine-3d-backplane" aria-hidden="true">
            <div className={`engine-aura ${awayMode ? 'boost' : ''}`} />
            <svg className="engine-cad-depth-svg" viewBox="0 0 1344 756" preserveAspectRatio="xMidYMid meet">
              <circle
                cx="672"
                cy="402"
                r="316"
                fill="none"
                stroke="rgba(255,255,255,0.065)"
                strokeWidth="1"
                strokeDasharray="6 11"
                className="cad-spin-slow"
              />
              <circle
                cx="672"
                cy="402"
                r="356"
                fill="none"
                stroke="rgba(255,107,26,0.11)"
                strokeWidth="1"
                strokeDasharray="24 46 6 22"
                className="cad-spin-rev"
              />
              <ellipse
                cx="672"
                cy="585"
                rx="360"
                ry="34"
                fill="none"
                stroke="rgba(255,107,26,0.13)"
                strokeWidth="1"
                strokeDasharray="4 10"
              />
            </svg>
          </div>

          {/* Core Approved 3D Cutaway Image */}
          <img
            src="./ultron-engine-core.jpg"
            alt="ULTRON 3D Interactive Engine Anatomy"
            className="engine-core-img engine-3d-midplane"
            draggable="false"
          />

          {/* Live 60fps Mechanical Overlay Layer (elevated in Z space for real parallax!) */}
          <canvas ref={canvasRef} className="engine-canvas-overlay engine-3d-mechplane" />

          {/* Animated SVG Leader Line when ANY part is touched/hovered on desktop */}
          {!isMobile && activePart && (() => {
            const a = getCalloutAnchor(activePart);
            const strokeColor =
              activePart.tone === 'green'
                ? '#22c55e'
                : activePart.tone === 'blue'
                  ? '#38bdf8'
                  : '#ff8c42';
            return (
              <svg
                key={activePart.id}
                className="engine-leader-svg engine-3d-uiplane"
                viewBox="0 0 1344 756"
                preserveAspectRatio="xMidYMid meet"
                aria-hidden="true"
              >
                {/* Pulsing origin ring */}
                <circle cx={a.sx} cy={a.sy} r="18" fill="none" stroke={strokeColor} strokeWidth="1.4" opacity="0.55" className="leader-ring-pulse" />
                <circle cx={a.sx} cy={a.sy} r="5.5" fill={strokeColor} />
                {/* Crisp animated bent leader line */}
                <polyline
                  points={`${a.sx},${a.sy} ${a.mx},${a.ey} ${a.ex},${a.ey}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="leader-draw-line"
                />
                <circle cx={a.ex} cy={a.ey} r="3.5" fill={strokeColor} />
                {/* ForeignObject sleek glass callout right at the end of the line */}
                <foreignObject
                  x={a.alignRight ? Math.max(8, a.ex - 270) : Math.min(1344 - 278, a.ex + 10)}
                  y={Math.max(12, Math.min(756 - 122, a.ey - 44))}
                  width="268"
                  height="118"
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

          {/* Interactive Touchable 3D Anatomy Hotspots on EVERY real engine subsystem */}
          <div className="engine-hotspots-layer engine-3d-uiplane">
            {ENGINE_PARTS.map((part) => {
              const isActive = selectedPartId === part.id;
              const isHovered = hoveredPartId === part.id;
              return (
                <button
                  key={part.id}
                  id={`engine-part-${part.id}`}
                  type="button"
                  className={`anatomy-node tone-${part.tone} ${isActive ? 'active' : ''} ${isHovered ? 'hovered' : ''}`}
                  style={{ left: `${part.x * 100}%`, top: `${part.y * 100}%` }}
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
        </div>

        {/* Subtle interactive hint when nothing is open */}
        {!hasOpenCards && !selectedPartId && !isMobile && (
          <div className="engine-bottom-hint">
            <Sparkles size={12} color="#ff8c42" />
            <span>Drag engine to orbit in 3D · Tap any glowing part to inspect · Scroll to zoom</span>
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
