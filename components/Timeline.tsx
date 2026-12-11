"use client";

import React from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Copy,
  ChevronLeft,
  ChevronRight,
  Film,
} from "lucide-react";
import { TimelineKeyframe } from "@/types/project";
import { buildTimelineSchedule } from "@/lib/drone-engine";

interface TimelineProps {
  keyframes: TimelineKeyframe[];
  activeIndex: number;
  isPlaying: boolean;
  playheadTime: number;
  onTogglePlay: () => void;
  onRestart: () => void;
  onScrub: (time: number) => void;
  onSelectKeyframe: (index: number) => void;
  onAddKeyframe: () => void;
  onDuplicateKeyframe: (index: number) => void;
  onDeleteKeyframe: (index: number) => void;
  onMoveKeyframe: (index: number, dir: -1 | 1) => void;
}

function formatSec(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
}

export default function Timeline({
  keyframes,
  activeIndex,
  isPlaying,
  playheadTime,
  onTogglePlay,
  onRestart,
  onScrub,
  onSelectKeyframe,
  onAddKeyframe,
  onDuplicateKeyframe,
  onDeleteKeyframe,
  onMoveKeyframe,
}: TimelineProps) {
  const { segments, totalDuration } = buildTimelineSchedule(keyframes);
  const clampedTime = Math.min(totalDuration, Math.max(0, playheadTime));

  return (
    <section className="border-t border-white/10 bg-[#050814]/95 backdrop-blur-xl px-3 py-2.5 sm:px-4">
      {/* Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              isPlaying
                ? "bg-pink-500 text-white shadow-[0_0_18px_rgba(255,46,147,0.45)]"
                : "bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow-[0_0_18px_rgba(0,240,255,0.35)]"
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                Play Show
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            title="Restart Show"
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Restart</span>
          </button>

          <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono-tech text-[11px] text-slate-300">
            <Film className="h-3 w-3 text-cyan-400" />
            <span className="text-cyan-300">{formatSec(clampedTime)}</span>
            <span className="text-slate-500">/</span>
            <span>{formatSec(totalDuration)}</span>
          </div>
        </div>

        {/* Scrubber */}
        <div className="flex-1 min-w-[160px] max-w-xl px-1">
          <input
            type="range"
            min={0}
            max={totalDuration}
            step={0.05}
            value={clampedTime}
            onChange={(e) => onScrub(Number(e.target.value))}
            className="sky-slider"
            aria-label="Timeline playhead"
          />
        </div>

        <button
          type="button"
          onClick={onAddKeyframe}
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500 hover:text-slate-950"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Scene
        </button>
      </div>

      {/* Horizontal Keyframe Cards */}
      <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
        {keyframes.map((kf, idx) => {
          const isActive = idx === activeIndex;
          const seg = segments[idx];
          const isPlayheadHere =
            isPlaying &&
            seg &&
            clampedTime >= seg.startTime &&
            clampedTime <= seg.endTime;

          return (
            <div
              key={kf.id}
              onClick={() => onSelectKeyframe(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onSelectKeyframe(idx);
              }}
              className={`group relative flex min-w-[168px] max-w-[195px] shrink-0 cursor-pointer flex-col justify-between rounded-xl border p-2.5 transition ${
                isActive || isPlayheadHere
                  ? "border-cyan-400 bg-cyan-500/15 shadow-[0_0_18px_rgba(0,240,255,0.16)]"
                  : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="font-mono-tech text-[10px] font-bold text-cyan-400">
                  #{idx + 1}
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-tech text-[9px] text-slate-300">
                  {kf.duration}s
                  {idx > 0 ? ` • ${kf.transitionDuration}s` : ""}
                </span>
              </div>

              <div className="mt-1 truncate text-xs font-semibold text-white">
                {kf.formationId === "text" && kf.customText
                  ? `"${kf.customText}"`
                  : kf.name}
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-1.5 opacity-80 group-hover:opacity-100">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveKeyframe(idx, -1);
                    }}
                    disabled={idx === 0}
                    title="Move earlier"
                    className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ChevronLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMoveKeyframe(idx, 1);
                    }}
                    disabled={idx === keyframes.length - 1}
                    title="Move later"
                    className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white disabled:opacity-25"
                  >
                    <ChevronRight className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicateKeyframe(idx);
                    }}
                    title="Duplicate scene"
                    className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-cyan-300"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteKeyframe(idx);
                    }}
                    disabled={keyframes.length <= 1}
                    title="Delete scene"
                    className="rounded p-0.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-25"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
