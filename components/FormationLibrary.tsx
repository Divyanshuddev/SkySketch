"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Heart,
  Star,
  Circle,
  Sparkles,
  Flame,
  Rocket,
  Smile,
  Flower2,
  Moon,
  Globe,
  TreePine,
  Home,
  Car,
  Plane,
  Type,
  Crown,
  Shuffle,
  Search,
  Upload,
  Check,
} from "lucide-react";
import { FORMATION_LIBRARY, sampleImageFileToDronePoints } from "@/lib/formations";
import { FormationCategory, FormationId, LogoPresetId } from "@/types/drone";

const ICON_MAP: Record<FormationId, React.ComponentType<{ className?: string }>> = {
  heart: Heart,
  star: Star,
  circle: Circle,
  butterfly: Sparkles,
  dragon: Flame,
  rocket: Rocket,
  smiley: Smile,
  flower: Flower2,
  moon: Moon,
  earth: Globe,
  tree: TreePine,
  house: Home,
  car: Car,
  airplane: Plane,
  text: Type,
  logo: Crown,
  "custom-draw": Sparkles,
  manual: Sparkles,
  fireworks: Sparkles,
  random: Shuffle,
};

const CATEGORIES: { id: FormationCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "celebration", label: "Festive" },
  { id: "nature", label: "Nature" },
  { id: "geometric", label: "Geo" },
  { id: "transport", label: "Tech" },
  { id: "custom", label: "Custom" },
];

const LOGO_PRESETS: { id: LogoPresetId; label: string }[] = [
  { id: "skysketch", label: "SkyCrest" },
  { id: "crown", label: "Crown" },
  { id: "infinity", label: "Infinity" },
  { id: "lotus", label: "Lotus" },
  { id: "phoenix", label: "Phoenix" },
];

interface FormationLibraryProps {
  activeFormationId: FormationId;
  customText: string;
  logoPreset: LogoPresetId;
  hasCustomLogoImage: boolean;
  onSelectFormation: (id: FormationId) => void;
  onChangeCustomText: (text: string) => void;
  onChangeLogoPreset: (preset: LogoPresetId) => void;
  onUploadCustomLogo: (points: { x: number; y: number; color: string }[]) => void;
  onGenerateRandom: () => void;
}

export default function FormationLibrary({
  activeFormationId,
  customText,
  logoPreset,
  hasCustomLogoImage,
  onSelectFormation,
  onChangeCustomText,
  onChangeLogoPreset,
  onUploadCustomLogo,
  onGenerateRandom,
}: FormationLibraryProps) {
  const [category, setCategory] = useState<FormationCategory>("all");
  const [search, setSearch] = useState("");
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FORMATION_LIBRARY.filter((f) => {
      const catOk = category === "all" || f.category === category;
      const qOk =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, search]);

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadStatus("Sampling pixels...");
      const pts = await sampleImageFileToDronePoints(file);
      if (pts.length > 0) {
        onUploadCustomLogo(pts);
        setUploadStatus(`Mapped ${pts.length} drone points`);
      } else {
        setUploadStatus("No visible pixels found");
      }
    } catch {
      setUploadStatus("Could not load image");
    }
    e.target.value = "";
  };

  return (
    <aside className="flex h-full flex-col overflow-hidden bg-[#060a17]/90">
      <div className="border-b border-white/10 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Formation Library
            </h2>
            <p className="text-[11px] text-slate-400">
              Select or customize aerial shapes
            </p>
          </div>
          <button
            type="button"
            onClick={onGenerateRandom}
            title="Generate random 3D sculpture"
            className="inline-flex items-center gap-1 rounded-lg border border-purple-400/35 bg-purple-500/15 px-2.5 py-1 text-[11px] font-semibold text-purple-300 transition hover:bg-purple-500 hover:text-white"
          >
            <Shuffle className="h-3 w-3" />
            Random
          </button>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter formations..."
            className="w-full rounded-lg border border-white/10 bg-white/5 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400/50"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${
                category === c.id
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contextual Custom Text / Logo Controls */}
      {activeFormationId === "text" && (
        <div className="border-b border-cyan-500/25 bg-cyan-500/5 p-3 space-y-2">
          <label className="block text-[11px] font-semibold text-cyan-300">
            Sky Message Text
          </label>
          <input
            type="text"
            maxLength={24}
            value={customText}
            onChange={(e) => onChangeCustomText(e.target.value)}
            placeholder="Type sky greeting..."
            className="w-full rounded-lg border border-cyan-400/40 bg-slate-950/80 px-2.5 py-1.5 text-xs font-semibold tracking-wider text-white outline-none focus:border-cyan-300"
          />
          <p className="text-[10px] text-slate-400">
            Supports up to 24 chars. Use <code className="text-cyan-300">\n</code> for 2 lines.
          </p>
        </div>
      )}

      {activeFormationId === "logo" && (
        <div className="border-b border-purple-500/25 bg-purple-500/5 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-purple-300">
              Logo Emblem
            </span>
            {hasCustomLogoImage && (
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                <Check className="h-3 w-3" /> Custom Image
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {LOGO_PRESETS.map((lp) => (
              <button
                key={lp.id}
                type="button"
                onClick={() => onChangeLogoPreset(lp.id)}
                className={`rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                  logoPreset === lp.id && !hasCustomLogoImage
                    ? "border-purple-400 bg-purple-500/25 text-white"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {lp.label}
              </button>
            ))}
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            onChange={handleLogoFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => logoInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-purple-400/40 bg-purple-500/15 py-1.5 text-[11px] font-semibold text-purple-200 hover:bg-purple-500/25"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Logo Image / SVG
          </button>
          {uploadStatus && (
            <p className="text-[10px] text-cyan-300 text-center">{uploadStatus}</p>
          )}
        </div>
      )}

      {/* Formations Grid */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-2 gap-2">
          {filtered.map((item) => {
            const Icon = ICON_MAP[item.id] || Sparkles;
            const active = activeFormationId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectFormation(item.id)}
                title={item.description}
                className={`group relative flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                  active
                    ? "border-cyan-400 bg-cyan-500/15 shadow-[0_0_20px_rgba(0,240,255,0.18)]"
                    : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.07]"
                }`}
              >
                <div className="flex w-full items-center justify-between mb-1.5">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10"
                    style={{
                      background: `linear-gradient(135deg, ${item.defaultColor}28, ${item.secondaryColor}22)`,
                    }}
                  >
                    <span style={{ color: item.defaultColor }}>
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  {item.badge && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-xs font-semibold text-white group-hover:text-cyan-200 truncate w-full">
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
