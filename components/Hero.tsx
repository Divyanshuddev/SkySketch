"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Compass, Play, Sparkles, Zap } from "lucide-react";
import { generateFormation } from "@/lib/formations";
import { hexToRgb } from "@/lib/drone-engine";
import { FormationId } from "@/types/drone";

const HERO_SEQUENCE: { id: FormationId; label: string; text?: string }[] = [
  { id: "dragon", label: "3D Dragon • 900 Drones" },
  { id: "heart", label: "Radiant Heart • 900 Drones" },
  { id: "butterfly", label: "Neon Butterfly • 900 Drones" },
  { id: "fireworks", label: "Sky Finale • 900 Drones" },
];

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const DRONE_COUNT = 750;
    const sets = HERO_SEQUENCE.map((seq) =>
      generateFormation({
        formationId: seq.id,
        droneCount: DRONE_COUNT,
        customText: seq.text,
        seed: 77,
      })
    );

    const posX = new Float32Array(DRONE_COUNT);
    const posY = new Float32Array(DRONE_COUNT);
    const posZ = new Float32Array(DRONE_COUNT);
    const colR = new Float32Array(DRONE_COUNT);
    const colG = new Float32Array(DRONE_COUNT);
    const colB = new Float32Array(DRONE_COUNT);

    for (let i = 0; i < DRONE_COUNT; i++) {
      posX[i] = sets[0][i].x;
      posY[i] = sets[0][i].y;
      posZ[i] = sets[0][i].z;
      const [r, g, b] = hexToRgb(sets[0][i].color);
      colR[i] = r;
      colG[i] = g;
      colB[i] = b;
    }

    const stars = Array.from({ length: 140 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.85,
      r: Math.random() * 1.4 + 0.3,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.max(0, (now - start) / 1000);
      const cycleDuration = 5.2;
      const rawIdx = Math.floor(elapsed / cycleDuration);
      const seqIdx = ((rawIdx % sets.length) + sets.length) % sets.length;
      const targetSet = sets[seqIdx] ?? sets[0];

      // Clear deep night sky
      const grad = ctx.createRadialGradient(
        width * 0.65,
        height * 0.38,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      grad.addColorStop(0, "#0b1433");
      grad.addColorStop(0.5, "#060919");
      grad.addColorStop(1, "#04060e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 1.6 + s.phase));
        ctx.fillStyle = `rgba(210, 230, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Position formation nicely to the right on desktop, centered on mobile
      const isDesktop = width >= 960;
      const cx = isDesktop ? width * 0.69 : width * 0.5;
      const cy = isDesktop ? height * 0.48 : height * 0.64;
      const scale = Math.min(width, height) * (isDesktop ? 0.37 : 0.29);
      const rotY = elapsed * 0.28;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);

      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < DRONE_COUNT; i++) {
        const t = targetSet?.[i];
        if (!t) continue;
        posX[i] += (t.x - posX[i]) * 0.045;
        posY[i] += (t.y - posY[i]) * 0.045;
        posZ[i] += (t.z - posZ[i]) * 0.045;

        const [tr, tg, tb] = hexToRgb(t.color);
        colR[i] += (tr - colR[i]) * 0.05;
        colG[i] += (tg - colG[i]) * 0.05;
        colB[i] += (tb - colB[i]) * 0.05;

        // 3D rotation + perspective projection
        const rx = posX[i] * cosR - posZ[i] * sinR;
        const rz = posX[i] * sinR + posZ[i] * cosR;
        const ry = posY[i] + Math.sin(elapsed * 2.2 + i * 0.1) * 0.006;

        const perspective = 2.6 / (2.6 - rz);
        const sx = cx + rx * scale * perspective;
        const sy = cy - ry * scale * perspective;

        const r = Math.round(colR[i]);
        const g = Math.round(colG[i]);
        const b = Math.round(colB[i]);
        const ptSize = Math.max(1.1, 1.8 * perspective);

        // Soft outer glow
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.16)`;
        ctx.beginPath();
        ctx.arc(sx, sy, ptSize * 3.4, 0, Math.PI * 2);
        ctx.fill();

        // Bright core LED
        ctx.fillStyle = `rgba(${Math.min(255, r + 55)}, ${Math.min(255, g + 55)}, ${Math.min(255, b + 55)}, 0.92)`;
        ctx.beginPath();
        ctx.arc(sx, sy, ptSize, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";

      // Subtle horizon glow
      const horizon = ctx.createLinearGradient(0, height * 0.72, 0, height);
      horizon.addColorStop(0, "rgba(4, 6, 14, 0)");
      horizon.addColorStop(1, "rgba(4, 6, 14, 0.98)");
      ctx.fillStyle = horizon;
      ctx.fillRect(0, height * 0.72, width, height * 0.28);

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <section className="relative min-h-[610px] lg:min-h-[680px] w-full overflow-hidden border-b border-white/10">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full pointer-events-none"
      />

      {/* Ambient radial vignette for readable left typography */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#04060e]/95 via-[#04060e]/65 to-transparent" />

      <div className="relative z-10 mx-auto flex max-w-[1600px] flex-col justify-center px-4 py-16 sm:px-6 lg:min-h-[680px] lg:py-24">
        <div className="max-w-2xl space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-cyan-300 backdrop-blur-md"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span>Turn Your Imagination Into a Sky Full of Lights.</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl leading-[1.06]"
          >
            <span className="neon-text-gradient">
              Create Your Own Drone Light Show
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl"
          >
            Design breathtaking formations, animate thousands of drones, and
            bring your imagination to life. Real-time 3D WebGL simulation, custom
            freehand drawing, and multi-scene choreography right in your browser.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <Link
              href="/editor?new=1"
              className="group inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 px-6 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_0_32px_rgba(0,240,255,0.38)] transition hover:brightness-110 active:scale-[0.98]"
            >
              <Play className="h-4 w-4 fill-white" />
              <span>Start Creating</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>

            <Link
              href="/templates"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm sm:text-base font-semibold text-white backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-white/10"
            >
              <Compass className="h-4 w-4 text-cyan-400" />
              <span>Explore Templates</span>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="grid grid-cols-3 gap-3 pt-4 max-w-lg"
          >
            <div className="glass-panel rounded-xl px-3.5 py-2.5">
              <div className="font-mono-tech text-lg font-bold text-cyan-300">
                5,000
              </div>
              <div className="text-[11px] text-slate-400">
                Virtual Drones
              </div>
            </div>
            <div className="glass-panel rounded-xl px-3.5 py-2.5">
              <div className="font-mono-tech text-lg font-bold text-purple-300">
                18+
              </div>
              <div className="text-[11px] text-slate-400">
                3D Formations
              </div>
            </div>
            <div className="glass-panel rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-1 font-mono-tech text-lg font-bold text-pink-300">
                <Zap className="h-4 w-4" />
                60 FPS
              </div>
              <div className="text-[11px] text-slate-400">
                WebGL & 2D Engine
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
