"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

const IMG_WIDTH = 1344;
const IMG_HEIGHT = 756;

interface Droplet {
  x: number; // normalized u in hero-pipeline-leak.jpg
  y: number; // normalized v in hero-pipeline-leak.jpg
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  alpha: number;
  kind: "lower" | "upper" | "splash";
}

interface Ripple {
  u: number;
  v: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

interface MistPuff {
  u: number;
  v: number;
  vu: number;
  vv: number;
  radius: number;
  grow: number;
  life: number;
  maxLife: number;
  alpha: number;
}

interface ViewportMetrics {
  width: number;
  height: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  renderedW: number;
  renderedH: number;
}

function computeCoverRightMetrics(width: number, height: number): ViewportMetrics {
  const safeW = Math.max(width, 1);
  const safeH = Math.max(height, 1);
  const scale = Math.max(safeW / IMG_WIDTH, safeH / IMG_HEIGHT);
  const renderedW = IMG_WIDTH * scale;
  const renderedH = IMG_HEIGHT * scale;
  // Matches Tailwind CSS `object-cover object-right` (background-position: 100% 50%)
  const offsetX = safeW - renderedW;
  const offsetY = (safeH - renderedH) * 0.5;
  return {
    width: safeW,
    height: safeH,
    scale,
    offsetX,
    offsetY,
    renderedW,
    renderedH,
  };
}

function toPxX(u: number, m: ViewportMetrics): number {
  return m.offsetX + u * m.renderedW;
}

function toPxY(v: number, m: ViewportMetrics): number {
  return m.offsetY + v * m.renderedH;
}

export function HeroLeakOverlay() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let metrics = computeCoverRightMetrics(
      container.clientWidth,
      container.clientHeight
    );
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasSize = () => {
      metrics = computeCoverRightMetrics(
        container.clientWidth,
        container.clientHeight
      );
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(metrics.width * dpr));
      canvas.height = Math.max(1, Math.round(metrics.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasSize();

    // Pre-allocated particle pools to prevent garbage-collection stutters
    const droplets: Droplet[] = [];
    const ripples: Ripple[] = [];
    const mistPuffs: MistPuff[] = [];

    const respawnLowerDroplet = (d: Droplet, randomAge = false) => {
      const spread = (Math.random() - 0.5) * 0.022;
      d.kind = "lower";
      d.x = 0.662 + spread;
      d.y = 0.578 + Math.random() * 0.024;
      // Arches downward-left matching the photographed pressurized leak angle
      d.vx = -0.095 - Math.random() * 0.075;
      d.vy = 0.14 + Math.random() * 0.12;
      d.radius = 0.9 + Math.random() * 1.9;
      d.maxLife = 0.58 + Math.random() * 0.34;
      d.life = randomAge ? Math.random() * d.maxLife : 0;
      d.alpha = 0.45 + Math.random() * 0.42;
      if (randomAge) {
        const dt = d.life;
        d.x += d.vx * dt;
        d.y += d.vy * dt + 0.5 * 0.48 * dt * dt;
        d.vy += 0.48 * dt;
      }
    };

    const respawnUpperDroplet = (d: Droplet, randomAge = false) => {
      d.kind = "upper";
      d.x = 0.712 + (Math.random() - 0.5) * 0.012;
      d.y = 0.492 + (Math.random() - 0.5) * 0.01;
      // High-pressure mist & droplets arcing upward-right from upper flange seam
      const angle = -1.24 + (Math.random() - 0.35) * 0.62;
      const speed = 0.24 + Math.random() * 0.26;
      d.vx = Math.cos(angle) * speed * 0.58;
      d.vy = Math.sin(angle) * speed;
      d.radius = 0.75 + Math.random() * 1.35;
      d.maxLife = 0.48 + Math.random() * 0.42;
      d.life = randomAge ? Math.random() * d.maxLife : 0;
      d.alpha = 0.35 + Math.random() * 0.45;
      if (randomAge) {
        const dt = d.life;
        d.x += d.vx * dt;
        d.y += d.vy * dt + 0.5 * 0.42 * dt * dt;
        d.vy += 0.42 * dt;
      }
    };

    const spawnSplashDroplet = (u: number, v: number) => {
      const slot = droplets.find(
        (item) => item.kind === "splash" && item.life >= item.maxLife
      );
      if (!slot) return;
      slot.x = u + (Math.random() - 0.5) * 0.025;
      slot.y = v;
      slot.vx = (Math.random() - 0.5) * 0.14;
      slot.vy = -0.14 - Math.random() * 0.16;
      slot.radius = 0.8 + Math.random() * 1.4;
      slot.life = 0;
      slot.maxLife = 0.28 + Math.random() * 0.24;
      slot.alpha = 0.48 + Math.random() * 0.38;
    };

    const spawnRipple = (u: number, v: number) => {
      const slot = ripples.find((r) => r.alpha <= 0.01);
      if (!slot) return;
      slot.u = u + (Math.random() - 0.5) * 0.04;
      slot.v = Math.min(0.865, Math.max(0.785, v));
      slot.radius = 0.008 + Math.random() * 0.006;
      slot.maxRadius = 0.044 + Math.random() * 0.036;
      slot.alpha = 0.34 + Math.random() * 0.16;
      slot.speed = 0.032 + Math.random() * 0.018;
    };

    const respawnMist = (p: MistPuff, upper: boolean, randomAge = false) => {
      if (upper) {
        p.u = 0.72 + Math.random() * 0.055;
        p.v = 0.47 - Math.random() * 0.14;
        p.vu = 0.014 + Math.random() * 0.02;
        p.vv = -0.045 - Math.random() * 0.035;
        p.radius = 0.016 + Math.random() * 0.018;
      } else {
        p.u = 0.555 + Math.random() * 0.065;
        p.v = 0.79 + Math.random() * 0.035;
        p.vu = (Math.random() - 0.5) * 0.018;
        p.vv = -0.022 - Math.random() * 0.018;
        p.radius = 0.022 + Math.random() * 0.022;
      }
      p.grow = 0.018 + Math.random() * 0.014;
      p.maxLife = 0.9 + Math.random() * 0.8;
      p.life = randomAge ? Math.random() * p.maxLife : 0;
      p.alpha = 0.09 + Math.random() * 0.08;
    };

    // Initialize pools
    for (let i = 0; i < 42; i++) {
      const d: Droplet = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 1,
        life: 0,
        maxLife: 1,
        alpha: 0.5,
        kind: "lower",
      };
      respawnLowerDroplet(d, true);
      droplets.push(d);
    }
    for (let i = 0; i < 30; i++) {
      const d: Droplet = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 1,
        life: 0,
        maxLife: 1,
        alpha: 0.4,
        kind: "upper",
      };
      respawnUpperDroplet(d, true);
      droplets.push(d);
    }
    for (let i = 0; i < 24; i++) {
      droplets.push({
        x: 0.58,
        y: 0.82,
        vx: 0,
        vy: 0,
        radius: 1,
        life: 1,
        maxLife: 0.3,
        alpha: 0,
        kind: "splash",
      });
    }
    for (let i = 0; i < 10; i++) {
      ripples.push({
        u: 0.57 + (Math.random() - 0.5) * 0.06,
        v: 0.815 + (Math.random() - 0.5) * 0.03,
        radius: 0.01 + (i / 10) * 0.04,
        maxRadius: 0.055,
        alpha: 0.22 * (1 - i / 10),
        speed: 0.03,
      });
    }
    for (let i = 0; i < 16; i++) {
      const puff: MistPuff = {
        u: 0,
        v: 0,
        vu: 0,
        vv: 0,
        radius: 0.02,
        grow: 0.02,
        life: 0,
        maxLife: 1,
        alpha: 0.1,
      };
      respawnMist(puff, i % 2 === 0, true);
      mistPuffs.push(puff);
    }

    const drawInternalPipeFlow = (t: number) => {
      // Subtle translucent highlight traveling downstream along the blue pipe perspective barrel
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(toPxX(0.43, metrics), toPxY(0.352, metrics));
      ctx.lineTo(toPxX(0.68, metrics), toPxY(0.545, metrics));
      ctx.lineTo(toPxX(0.665, metrics), toPxY(0.595, metrics));
      ctx.lineTo(toPxX(0.422, metrics), toPxY(0.382, metrics));
      ctx.closePath();

      ctx.moveTo(toPxX(0.735, metrics), toPxY(0.592, metrics));
      ctx.lineTo(toPxX(0.995, metrics), toPxY(0.805, metrics));
      ctx.lineTo(toPxX(0.995, metrics), toPxY(0.885, metrics));
      ctx.lineTo(toPxX(0.722, metrics), toPxY(0.675, metrics));
      ctx.closePath();
      ctx.clip();

      for (let band = 0; band < 4; band++) {
        const phase = ((t * 0.24 + band * 0.25) % 1 + 1) % 1;
        const u = 0.43 + phase * 0.56;
        const v = 0.365 + phase * 0.48;
        const px = toPxX(u, metrics);
        const py = toPxY(v, metrics);
        const rx = metrics.renderedW * (0.045 + phase * 0.03);

        const grad = ctx.createRadialGradient(px, py, 0, px, py, rx);
        const fadeEdge = Math.sin(phase * Math.PI);
        grad.addColorStop(0, `rgba(175, 226, 255, ${0.14 * fadeEdge})`);
        grad.addColorStop(0.55, `rgba(92, 184, 248, ${0.07 * fadeEdge})`);
        grad.addColorStop(1, "rgba(92, 184, 248, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, rx, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const drawWetSheenAndRipples = (t: number) => {
      // D. Wet sheen at the pipe fracture seam
      const seamX = toPxX(0.666, metrics);
      const seamY = toPxY(0.585, metrics);
      const seamR = metrics.renderedW * 0.036;
      const pulse = 0.85 + 0.15 * Math.sin(t * 4.2);
      const seamGrad = ctx.createRadialGradient(
        seamX,
        seamY,
        0,
        seamX,
        seamY,
        seamR
      );
      seamGrad.addColorStop(0, `rgba(220, 242, 255, ${0.18 * pulse})`);
      seamGrad.addColorStop(0.6, `rgba(120, 200, 255, ${0.07 * pulse})`);
      seamGrad.addColorStop(1, "rgba(120, 200, 255, 0)");
      ctx.fillStyle = seamGrad;
      ctx.beginPath();
      ctx.arc(seamX, seamY, seamR, 0, Math.PI * 2);
      ctx.fill();

      // D. Subtle puddle wet reflection & ripples in trench pool
      const poolX = toPxX(0.575, metrics);
      const poolY = toPxY(0.822, metrics);
      const poolRx = metrics.renderedW * 0.135;
      const poolRy = metrics.renderedH * 0.055;
      ctx.save();
      ctx.translate(poolX, poolY);
      ctx.scale(1, poolRy / Math.max(poolRx, 1));
      const poolGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, poolRx);
      poolGrad.addColorStop(0, `rgba(215, 240, 255, ${0.12 * pulse})`);
      poolGrad.addColorStop(0.65, `rgba(125, 198, 250, ${0.06 * pulse})`);
      poolGrad.addColorStop(1, "rgba(125, 198, 250, 0)");
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.arc(0, 0, poolRx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const r of ripples) {
        if (r.alpha <= 0.01) continue;
        const cx = toPxX(r.u, metrics);
        const cy = toPxY(r.v, metrics);
        const rx = r.radius * metrics.renderedW;
        const ry = rx * 0.34;
        ctx.save();
        ctx.strokeStyle = `rgba(232, 247, 255, ${r.alpha})`;
        ctx.lineWidth = Math.max(1.0, metrics.renderedW * 0.0014);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    };

    const drawPressurizedStreams = (t: number) => {
      // A. Primary pressurized lower cascade ribbons curving from (0.664, 0.578) into trench pool
      const lowerStrands = [
        { su: 0.664, sv: 0.578, cu: 0.635, cv: 0.648, eu: 0.572, ev: 0.818, w: 0.014, a: 0.36, freq: 6.4, phase: 0.0 },
        { su: 0.658, sv: 0.576, cu: 0.618, cv: 0.655, eu: 0.548, ev: 0.808, w: 0.009, a: 0.28, freq: 7.8, phase: 1.4 },
        { su: 0.671, sv: 0.585, cu: 0.648, cv: 0.662, eu: 0.602, ev: 0.815, w: 0.011, a: 0.32, freq: 5.7, phase: 2.6 },
        { su: 0.667, sv: 0.581, cu: 0.636, cv: 0.650, eu: 0.580, ev: 0.812, w: 0.005, a: 0.44, freq: 9.2, phase: 0.9 },
        // Secondary vertical flange drips
        { su: 0.713, sv: 0.698, cu: 0.714, cv: 0.756, eu: 0.717, ev: 0.828, w: 0.0045, a: 0.24, freq: 8.1, phase: 3.1 },
      ];

      ctx.save();
      ctx.lineCap = "round";

      for (const s of lowerStrands) {
        const wobbleC = Math.sin(t * s.freq + s.phase) * 0.0045;
        const wobbleE = Math.cos(t * (s.freq * 0.78) + s.phase) * 0.0065;
        const intensity = 0.82 + 0.18 * Math.sin(t * 5.2 + s.phase);

        const sx = toPxX(s.su, metrics);
        const sy = toPxY(s.sv, metrics);
        const cx = toPxX(s.cu + wobbleC, metrics);
        const cy = toPxY(s.cv, metrics);
        const ex = toPxX(s.eu + wobbleE, metrics);
        const ey = toPxY(s.ev, metrics);

        const grad = ctx.createLinearGradient(sx, sy, ex, ey);
        grad.addColorStop(0, `rgba(248, 253, 255, ${s.a * 1.15 * intensity})`);
        grad.addColorStop(0.45, `rgba(216, 240, 255, ${s.a * intensity})`);
        grad.addColorStop(0.88, `rgba(186, 228, 255, ${s.a * 0.65 * intensity})`);
        grad.addColorStop(1, "rgba(186, 228, 255, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1.2, s.w * metrics.renderedW);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();

        // Moving pressure wave packets sliding down the jet curve
        for (let k = 0; k < 3; k++) {
          const uProg = ((t * 1.65 + k * 0.33 + s.phase * 0.12) % 1 + 1) % 1;
          const u0 = Math.max(0, uProg - 0.12);
          const u1 = Math.min(1, uProg + 0.04);
          const quadX = (p: number) =>
            (1 - p) * (1 - p) * sx + 2 * (1 - p) * p * cx + p * p * ex;
          const quadY = (p: number) =>
            (1 - p) * (1 - p) * sy + 2 * (1 - p) * p * cy + p * p * ey;

          const pAlpha = Math.sin(uProg * Math.PI) * 0.38 * intensity;
          ctx.strokeStyle = `rgba(255, 255, 255, ${pAlpha})`;
          ctx.lineWidth = Math.max(0.9, s.w * 0.42 * metrics.renderedW);
          ctx.beginPath();
          ctx.moveTo(quadX(u0), quadY(u0));
          ctx.lineTo(quadX(u1), quadY(u1));
          ctx.stroke();
        }
      }

      // A. Upper flange high-pressure radial mist jets
      const upperJets = [
        { su: 0.712, sv: 0.493, eu: 0.778, ev: 0.325, phase: 0.3, a: 0.25 },
        { su: 0.715, sv: 0.491, eu: 0.822, ev: 0.282, phase: 1.7, a: 0.21 },
        { su: 0.708, sv: 0.495, eu: 0.752, ev: 0.362, phase: 2.9, a: 0.22 },
      ];

      for (const j of upperJets) {
        const pulse = 0.75 + 0.25 * Math.sin(t * 7.1 + j.phase);
        const jitterU = Math.sin(t * 9.5 + j.phase) * 0.008;
        const sx = toPxX(j.su, metrics);
        const sy = toPxY(j.sv, metrics);
        const cx = toPxX((j.su + j.eu) * 0.5 - 0.008, metrics);
        const cy = toPxY((j.sv + j.ev) * 0.5 + 0.012, metrics);
        const ex = toPxX(j.eu + jitterU, metrics);
        const ey = toPxY(j.ev, metrics);

        const grad = ctx.createLinearGradient(sx, sy, ex, ey);
        grad.addColorStop(0, `rgba(245, 252, 255, ${j.a * 1.1 * pulse})`);
        grad.addColorStop(0.5, `rgba(212, 238, 255, ${j.a * 0.7 * pulse})`);
        grad.addColorStop(1, "rgba(212, 238, 255, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(1.2, metrics.renderedW * 0.0055);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawMistAndDroplets = () => {
      // C. Soft translucent mist around upper jet & trench splash
      for (const p of mistPuffs) {
        const px = toPxX(p.u, metrics);
        const py = toPxY(p.v, metrics);
        const pr = p.radius * metrics.renderedW;
        const env = Math.sin((p.life / p.maxLife) * Math.PI);
        const alpha = p.alpha * env;
        if (alpha <= 0.004) continue;

        const grad = ctx.createRadialGradient(px, py, 0, px, py, pr);
        grad.addColorStop(0, `rgba(226, 244, 255, ${alpha})`);
        grad.addColorStop(0.6, `rgba(195, 228, 252, ${alpha * 0.4})`);
        grad.addColorStop(1, "rgba(195, 228, 252, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }

      // B & C. Gravity droplets + splash beads with velocity-aligned motion streak & glint
      ctx.save();
      ctx.lineCap = "round";
      const scaleRatio = metrics.renderedW / IMG_WIDTH;

      for (const d of droplets) {
        if (d.life >= d.maxLife || d.alpha <= 0.01) continue;
        const px = toPxX(d.x, metrics);
        const py = toPxY(d.y, metrics);
        const fade = Math.min(1, d.life * 7) * (1 - Math.pow(d.life / d.maxLife, 2));
        const a = d.alpha * fade;
        if (a <= 0.015) continue;

        const r = Math.max(0.9, d.radius * scaleRatio);
        const tailX = px - d.vx * metrics.renderedW * 0.028;
        const tailY = py - d.vy * metrics.renderedH * 0.028;

        ctx.strokeStyle = `rgba(232, 248, 255, ${Math.min(0.95, a * 0.95)})`;
        ctx.lineWidth = r * 1.25;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(px, py);
        ctx.stroke();

        // Crisp water specular glint at droplet head
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.95, a * 1.2)})`;
        ctx.beginPath();
        ctx.arc(px, py, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const renderFrame = (t: number) => {
      ctx.clearRect(0, 0, metrics.width, metrics.height);
      drawInternalPipeFlow(t);
      drawWetSheenAndRipples(t);
      drawPressurizedStreams(t);
      drawMistAndDroplets();
    };

    const stepSimulation = (dt: number) => {
      for (const d of droplets) {
        if (d.kind === "lower") {
          d.life += dt;
          d.vx *= 1 - dt * 0.25;
          d.vy += 0.56 * dt; // Gravity
          d.x += d.vx * dt;
          d.y += d.vy * dt;

          if (d.y >= 0.805 + Math.random() * 0.03) {
            if (Math.random() < 0.35) spawnSplashDroplet(d.x, d.y);
            if (Math.random() < 0.16) spawnRipple(d.x, d.y + 0.008);
            respawnLowerDroplet(d, false);
          } else if (d.life >= d.maxLife) {
            respawnLowerDroplet(d, false);
          }
        } else if (d.kind === "upper") {
          d.life += dt;
          d.vx *= 1 - dt * 0.45;
          d.vy += 0.44 * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.life >= d.maxLife || d.y > 0.65) {
            respawnUpperDroplet(d, false);
          }
        } else {
          // Splash bead
          if (d.life < d.maxLife) {
            d.life += dt;
            d.vy += 0.72 * dt;
            d.x += d.vx * dt;
            d.y += d.vy * dt;
          }
        }
      }

      for (const r of ripples) {
        if (r.alpha <= 0.01) continue;
        r.radius += r.speed * dt;
        r.alpha *= Math.max(0, 1 - dt * 1.45);
        if (r.radius >= r.maxRadius) r.alpha = 0;
      }

      for (const p of mistPuffs) {
        p.life += dt;
        p.u += p.vu * dt;
        p.v += p.vv * dt;
        p.radius += p.grow * dt;
        if (p.life >= p.maxLife) {
          respawnMist(p, p.v < 0.6, false);
        }
      }
    };

    // Draw initial frame immediately so first paint is never blank
    renderFrame(0);

    if (reducedMotion) {
      const resizeObs = new ResizeObserver(() => {
        syncCanvasSize();
        renderFrame(0);
      });
      resizeObs.observe(container);
      return () => resizeObs.disconnect();
    }

    let rafId: number | null = null;
    let isVisible = true;
    let isTabVisible = !document.hidden;
    let lastTs = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (!isVisible || !isTabVisible) {
        rafId = null;
        return;
      }
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      elapsed += dt;

      stepSimulation(dt);
      renderFrame(elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null || !isVisible || !isTabVisible) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const resizeObs = new ResizeObserver(() => {
      syncCanvasSize();
      renderFrame(elapsed);
    });
    resizeObs.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) startLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    startLoop();

    return () => {
      stopLoop();
      resizeObs.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
      />
    </div>
  );
}
