"use client";

import React from "react";
import {
  Palette,
  Sparkles,
  SlidersHorizontal,
  Sun,
  Moon,
  Shuffle,
  Clock,
  Grid,
  RotateCw,
} from "lucide-react";
import { BackgroundMode, ColorMode } from "@/types/drone";
import { ShowSettings, TimelineKeyframe } from "@/types/project";

interface PropertiesPanelProps {
  settings: ShowSettings;
  activeKeyframe: TimelineKeyframe | undefined;
  onUpdateSettings: (patch: Partial<ShowSettings>) => void;
  onUpdateActiveKeyframe: (patch: Partial<TimelineKeyframe>) => void;
  onRandomColor: () => void;
}

const COLOR_MODES: { id: ColorMode; label: string }[] = [
  { id: "formation", label: "Preset" },
  { id: "solid", label: "Solid" },
  { id: "gradient", label: "Gradient" },
  { id: "rainbow", label: "Rainbow" },
  { id: "neon-pulse", label: "Pulse" },
];

const BACKGROUNDS: { id: BackgroundMode; label: string }[] = [
  { id: "night-stars", label: "Night Stars" },
  { id: "deep-cosmos", label: "Deep Cosmos" },
  { id: "city-skyline", label: "City Skyline" },
  { id: "twilight-day", label: "Twilight Day" },
];

const QUICK_SWATCHES = [
  "#00f0ff",
  "#ff2e93",
  "#a855f7",
  "#ffd166",
  "#34d399",
  "#3b82f6",
  "#fb7185",
  "#ffffff",
];

export default function PropertiesPanel({
  settings,
  activeKeyframe,
  onUpdateSettings,
  onUpdateActiveKeyframe,
  onRandomColor,
}: PropertiesPanelProps) {
  const isDay = settings.backgroundMode === "twilight-day";

  return (
    <aside className="flex h-full flex-col overflow-y-auto bg-[#060a17]/90 p-3.5 space-y-5">
      {/* Swarm Density */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <SlidersHorizontal className="h-3.5 w-3.5 text-cyan-400" />
            Fleet & Geometry
          </div>
          <span className="rounded-md bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-cyan-300">
            {settings.droneCount.toLocaleString()} drones
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Drone Count</span>
            <span className="font-mono-tech text-slate-300">10 – 5,000</span>
          </div>
          <input
            type="range"
            min={10}
            max={5000}
            step={10}
            value={settings.droneCount}
            onChange={(e) =>
              onUpdateSettings({ droneCount: Number(e.target.value) })
            }
            className="sky-slider"
          />
          <div className="flex gap-1.5 pt-1">
            {[200, 800, 1500, 3000, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onUpdateSettings({ droneCount: preset })}
                className={`flex-1 rounded py-0.5 font-mono-tech text-[10px] transition ${
                  settings.droneCount === preset
                    ? "bg-cyan-500 text-slate-950 font-bold"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                {preset >= 1000 ? `${preset / 1000}k` : preset}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Formation Scale</span>
            <span className="font-mono-tech text-cyan-300">
              {settings.formationScale.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min={0.35}
            max={2.2}
            step={0.05}
            value={settings.formationScale}
            onChange={(e) =>
              onUpdateSettings({ formationScale: Number(e.target.value) })
            }
            className="sky-slider"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Drone LED Size</span>
            <span className="font-mono-tech text-cyan-300">
              {settings.droneSize.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.8}
            step={0.05}
            value={settings.droneSize}
            onChange={(e) =>
              onUpdateSettings({ droneSize: Number(e.target.value) })
            }
            className="sky-slider"
          />
        </div>
      </section>

      {/* Lighting & Color */}
      <section className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Palette className="h-3.5 w-3.5 text-pink-400" />
            LED Color & Glow
          </div>
          <button
            type="button"
            onClick={onRandomColor}
            className="inline-flex items-center gap-1 rounded-md border border-pink-400/35 bg-pink-500/15 px-2 py-0.5 text-[10px] font-semibold text-pink-300 hover:bg-pink-500 hover:text-white transition"
          >
            <Shuffle className="h-2.5 w-2.5" />
            Random
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {COLOR_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onUpdateSettings({ colorMode: m.id })}
              className={`rounded-md py-1 text-[10px] font-semibold transition ${
                settings.colorMode === m.id
                  ? "bg-purple-500 text-white shadow-[0_0_12px_rgba(168,85,247,0.4)]"
                  : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <label className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-slate-300">
            <span>Primary</span>
            <input
              type="color"
              value={settings.primaryColor}
              onChange={(e) =>
                onUpdateSettings({
                  primaryColor: e.target.value,
                  colorMode:
                    settings.colorMode === "formation"
                      ? "solid"
                      : settings.colorMode,
                })
              }
              className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-slate-300">
            <span>Accent</span>
            <input
              type="color"
              value={settings.secondaryColor}
              onChange={(e) =>
                onUpdateSettings({
                  secondaryColor: e.target.value,
                  colorMode:
                    settings.colorMode === "formation"
                      ? "gradient"
                      : settings.colorMode,
                })
              }
              className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() =>
                onUpdateSettings({
                  primaryColor: hex,
                  colorMode:
                    settings.colorMode === "formation"
                      ? "solid"
                      : settings.colorMode,
                })
              }
              className="h-5 w-5 rounded-full border border-white/25 transition hover:scale-110"
              style={{
                backgroundColor: hex,
                boxShadow:
                  settings.primaryColor === hex ? `0 0 10px ${hex}` : undefined,
              }}
              aria-label={`Color ${hex}`}
            />
          ))}
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Glow Intensity</span>
            <span className="font-mono-tech text-cyan-300">
              {settings.glowIntensity.toFixed(2)}
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={2.4}
            step={0.05}
            value={settings.glowIntensity}
            onChange={(e) =>
              onUpdateSettings({ glowIntensity: Number(e.target.value) })
            }
            className="sky-slider"
          />
        </div>
      </section>

      {/* Motion & Scene Timing */}
      <section className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
          <Clock className="h-3.5 w-3.5 text-purple-400" />
          Motion & Timing
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Animation Speed</span>
            <span className="font-mono-tech text-cyan-300">
              {settings.animationSpeed.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min={0.25}
            max={3.0}
            step={0.05}
            value={settings.animationSpeed}
            onChange={(e) =>
              onUpdateSettings({ animationSpeed: Number(e.target.value) })
            }
            className="sky-slider"
          />
        </div>

        {activeKeyframe && (
          <>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Scene Hold Duration</span>
                <span className="font-mono-tech text-purple-300">
                  {activeKeyframe.duration.toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                step={0.5}
                value={activeKeyframe.duration}
                onChange={(e) =>
                  onUpdateActiveKeyframe({ duration: Number(e.target.value) })
                }
                className="sky-slider"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Transition Morph Time</span>
                <span className="font-mono-tech text-purple-300">
                  {activeKeyframe.transitionDuration.toFixed(1)}s
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={8}
                step={0.5}
                value={activeKeyframe.transitionDuration}
                onChange={(e) =>
                  onUpdateActiveKeyframe({
                    transitionDuration: Number(e.target.value),
                  })
                }
                className="sky-slider"
              />
            </div>
          </>
        )}
      </section>

      {/* Sky Environment */}
      <section className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Sky Environment
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                backgroundMode: isDay ? "night-stars" : "twilight-day",
              })
            }
            title="Toggle Day / Night sky"
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-200 hover:bg-white/10"
          >
            {isDay ? (
              <>
                <Moon className="h-3 w-3 text-cyan-300" /> Night
              </>
            ) : (
              <>
                <Sun className="h-3 w-3 text-amber-300" /> Day
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {BACKGROUNDS.map((bg) => (
            <button
              key={bg.id}
              type="button"
              onClick={() => onUpdateSettings({ backgroundMode: bg.id })}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                settings.backgroundMode === bg.id
                  ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                  : "border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              {bg.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ autoRotate: !settings.autoRotate })
            }
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-medium transition ${
              settings.autoRotate
                ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
            }`}
          >
            <RotateCw className="h-3 w-3" />
            Auto Orbit
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ showGrid: !settings.showGrid })}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-medium transition ${
              settings.showGrid
                ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
            }`}
          >
            <Grid className="h-3 w-3" />
            Sky Grid
          </button>
        </div>
      </section>
    </aside>
  );
}
