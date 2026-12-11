"use client";

import React from "react";
import { X, Keyboard, Sparkles, Sliders, MousePointer, PenTool, Layers, Download } from "lucide-react";
import { ShowSettings } from "@/types/project";

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpModal({ open, onClose }: HelpModalProps) {
  if (!open) return null;

  const sections = [
    {
      icon: Layers,
      title: "1. Choose or Design Formations",
      desc: "Pick from 18+ 3D formations on the left sidebar—including Dragon, Heart, Earth, Butterfly, Custom Text, and Uploaded Logos—or click Random for algorithmic sculptures.",
    },
    {
      icon: PenTool,
      title: "2. Freehand Draw & Manual Placement",
      desc: "Switch to the Draw tool to sketch any shape with mouse or touch—SkySketch distributes your virtual drones smoothly along the path. Use Place Drone to drop individual LEDs.",
    },
    {
      icon: MousePointer,
      title: "3. 3D Camera & 2D View",
      desc: "In Orbit mode, drag to rotate the 3D night sky, scroll to zoom, and right-drag (or Shift+drag) to pan. Toggle between immersive 3D WebGL and crisp 2D plane preview anytime.",
    },
    {
      icon: Download,
      title: "4. Timeline, Save & Export",
      desc: "Add multiple scenes to the bottom timeline, customize hold & transition durations, play the full show, and export PNG snapshots, WebM video, or JSON drone coordinates.",
    },
  ];

  const shortcuts = [
    { key: "Space", action: "Play / Pause Timeline" },
    { key: "Ctrl / Cmd + Z", action: "Undo" },
    { key: "Ctrl / Cmd + Shift + Z", action: "Redo" },
    { key: "Ctrl / Cmd + S", action: "Save to Local Storage" },
    { key: "1 / 2", action: "Toggle 3D / 2D View" },
    { key: "F", action: "Toggle Fullscreen Preview" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="glass-panel relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-white"
          aria-label="Close help"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 pb-4 border-b border-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/20 border border-purple-400/30">
            <Sparkles className="h-4.5 w-4.5 text-purple-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              SkySketch Studio Guide
            </h2>
            <p className="text-xs text-slate-400">
              Virtual 3D drone light show simulator & choreography toolkit
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
          {sections.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.title}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300">
                  <Icon className="h-4 w-4" />
                  {s.title}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {s.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">
            <Keyboard className="h-3.5 w-3.5 text-cyan-400" />
            Keyboard Shortcuts
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {shortcuts.map((sc) => (
              <div
                key={sc.key}
                className="flex items-center justify-between rounded-lg bg-slate-950/60 px-3 py-1.5 text-xs"
              >
                <span className="text-slate-300">{sc.action}</span>
                <kbd className="rounded border border-white/15 bg-white/10 px-2 py-0.5 font-mono-tech text-[10px] text-cyan-300">
                  {sc.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-500">
          Note: SkySketch is a virtual 3D light show simulator for creative
          design and visualization—not hardware flight-control software.
        </p>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings?: ShowSettings;
  onUpdateSettings?: (patch: Partial<ShowSettings>) => void;
  onClearStorage?: () => void;
}

export function SettingsModal({
  open,
  onClose,
  settings,
  onUpdateSettings,
  onClearStorage,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="glass-panel relative w-full max-w-md rounded-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-white"
          aria-label="Close settings"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 pb-4 border-b border-white/10">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/30">
            <Sliders className="h-4.5 w-4.5 text-cyan-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Studio Settings</h2>
            <p className="text-xs text-slate-400">
              Simulation environment & local browser storage
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {settings && onUpdateSettings ? (
            <>
              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-white">Auto-Rotate 3D Sky</div>
                  <div className="text-xs text-slate-400">
                    Slowly orbit camera around formations
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoRotate}
                  onChange={(e) =>
                    onUpdateSettings({ autoRotate: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-white">Ground Grid Reference</div>
                  <div className="text-xs text-slate-400">
                    Display 3D horizon grid below fleet
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showGrid}
                  onChange={(e) =>
                    onUpdateSettings({ showGrid: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-white">Light Shimmer & Motion</div>
                  <div className="text-xs text-slate-400">
                    Organic hover & twinkle modulation
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showTrails}
                  onChange={(e) =>
                    onUpdateSettings({ showTrails: e.target.checked })
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
              </label>
            </>
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs text-slate-300 leading-relaxed">
              Projects and preferences are stored locally in your browser&apos;s{" "}
              <code className="text-cyan-300">localStorage</code>—zero account
              or cloud upload required. Open the Editor to customize live
              simulation physics, drone counts (10–5,000), and sky themes.
            </div>
          )}

          {onClearStorage && (
            <div className="pt-2 border-t border-white/10 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Reset all locally saved shows
              </span>
              <button
                type="button"
                onClick={onClearStorage}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
              >
                Clear Saved Data
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
