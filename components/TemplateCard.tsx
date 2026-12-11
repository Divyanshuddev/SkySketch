"use client";

import React, { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Play, Sparkles, Clock, Users } from "lucide-react";
import { ShowTemplate } from "@/types/project";
import { generateFormation } from "@/lib/formations";

interface TemplateCardProps {
  template: ShowTemplate;
  onUseTemplate: (template: ShowTemplate) => void;
  index?: number;
}

export default function TemplateCard({
  template,
  onUseTemplate,
  index = 0,
}: TemplateCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const points = generateFormation({
      formationId: template.previewFormation,
      droneCount: 220,
      seed: 19 + index * 7,
    });

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = Math.max(0, (now - start) / 1000);
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "#050917";
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) * 0.37;
      const rot = t * 0.45 + index;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);

      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        const rx = p.x * cosR - p.z * sinR;
        const rz = p.x * sinR + p.z * cosR;
        const persp = 2.4 / (2.4 - rz);
        const sx = cx + rx * scale * persp;
        const sy = cy - p.y * scale * persp;

        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.2 * persp, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.4 * persp, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [template.previewFormation, index]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(0.3, index * 0.05) }}
      className="glass-panel glass-panel-hover group flex flex-col overflow-hidden rounded-2xl"
    >
      <div className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#050917]">
        <canvas
          ref={canvasRef}
          width={360}
          height={180}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-cyan-300 backdrop-blur-md">
          <Sparkles className="h-3 w-3" />
          {template.category}
        </div>
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${template.accentGradient} opacity-80`}
        />
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
            {template.title}
          </h3>
          <p className="text-xs leading-relaxed text-slate-400">
            {template.subtitle}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {template.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5">
          <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono-tech">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5 text-cyan-400" />
              {template.recommendedDrones}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-purple-400" />
              {template.durationLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onUseTemplate(template)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500 hover:text-slate-950"
          >
            <Play className="h-3 w-3 fill-current" />
            Launch
          </button>
        </div>
      </div>
    </motion.div>
  );
}
