"use client";

import React from "react";
import {
  MousePointer,
  PenTool,
  Plus,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Box,
  Square,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { EditorTool, ViewMode } from "@/types/drone";

interface DrawingToolsProps {
  activeTool: EditorTool;
  viewMode: ViewMode;
  drawColor: string;
  canUndo: boolean;
  canRedo: boolean;
  isFullscreen: boolean;
  hasCustomContent: boolean;
  onChangeTool: (tool: EditorTool) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onChangeDrawColor: (color: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearDrawing: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
  onToggleFullscreen: () => void;
}

const TOOL_BUTTONS: {
  id: EditorTool;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "orbit", label: "Orbit", hint: "Rotate, zoom & pan sky", icon: MousePointer },
  { id: "draw", label: "Draw", hint: "Draw freehand drone shape", icon: PenTool },
  { id: "place", label: "Place", hint: "Click to place individual drone", icon: Plus },
  { id: "erase", label: "Erase", hint: "Erase drawn strokes or drones", icon: Eraser },
];

export default function DrawingTools({
  activeTool,
  viewMode,
  drawColor,
  canUndo,
  canRedo,
  isFullscreen,
  hasCustomContent,
  onChangeTool,
  onChangeViewMode,
  onChangeDrawColor,
  onUndo,
  onRedo,
  onClearDrawing,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  onToggleFullscreen,
}: DrawingToolsProps) {
  return (
    <>
      {/* Top-Left Interactive Mode Bar */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl glass-panel p-1.5">
        {TOOL_BUTTONS.map((btn) => {
          const Icon = btn.icon;
          const active = activeTool === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onChangeTool(btn.id)}
              title={btn.hint}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-cyan-500 text-slate-950 shadow-[0_0_16px_rgba(0,240,255,0.45)]"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{btn.label}</span>
            </button>
          );
        })}

        {(activeTool === "draw" || activeTool === "place") && (
          <div className="flex items-center gap-1.5 border-l border-white/15 pl-2 pr-1">
            <input
              type="color"
              value={drawColor}
              onChange={(e) => onChangeDrawColor(e.target.value)}
              title="Brush / Drone Color"
              className="h-6 w-6 cursor-pointer rounded-md border border-white/20 bg-transparent p-0"
            />
            {["#00f0ff", "#ff2e93", "#ffd166"].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChangeDrawColor(c)}
                className="h-4 w-4 rounded-full border border-white/30"
                style={{
                  backgroundColor: c,
                  outline: drawColor === c ? "2px solid white" : undefined,
                }}
                aria-label={`Brush color ${c}`}
              />
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 border-l border-white/15 pl-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-30 disabled:pointer-events-none"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          {hasCustomContent && (
            <button
              type="button"
              onClick={onClearDrawing}
              title="Clear custom drawing / manual drones"
              className="rounded-lg p-1.5 text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Top-Right 2D/3D & Viewport Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl glass-panel p-1.5">
        <div className="flex rounded-xl bg-white/5 p-0.5 border border-white/10">
          <button
            type="button"
            onClick={() => onChangeViewMode("3d")}
            title="3D Perspective View"
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === "3d"
                ? "bg-purple-500 text-white shadow-[0_0_12px_rgba(168,85,247,0.45)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Box className="h-3.5 w-3.5" />
            3D
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode("2d")}
            title="2D Orthographic Plane View"
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              viewMode === "2d"
                ? "bg-purple-500 text-white shadow-[0_0_12px_rgba(168,85,247,0.45)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Square className="h-3.5 w-3.5" />
            2D
          </button>
        </div>

        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          className="hidden sm:inline-flex rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          className="hidden sm:inline-flex rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onResetCamera}
          title="Reset Camera"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          title="Fullscreen Preview (F)"
          className="rounded-lg p-1.5 text-cyan-300 hover:bg-cyan-500/20"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </>
  );
}
