"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Save,
  FolderOpen,
  Download,
  Image as ImageIcon,
  Video,
  FileJson,
  FileCode2,
  Settings,
  HelpCircle,
  Sparkles,
  CheckCircle2,
  Layers,
  SlidersHorizontal,
  Film,
  X,
  ChevronDown,
  Square,
} from "lucide-react";
import DroneCanvas, { DroneCanvasHandle } from "@/components/DroneCanvas";
import FormationLibrary from "@/components/FormationLibrary";
import PropertiesPanel from "@/components/PropertiesPanel";
import DrawingTools from "@/components/DrawingTools";
import Timeline from "@/components/Timeline";
import { HelpModal, SettingsModal } from "@/components/StudioModals";
import { SkySketchLogo } from "@/components/Navbar";
import {
  EditorTool,
  FormationId,
  LogoPresetId,
  ManualDrone,
  StrokePath,
  ViewMode,
} from "@/types/drone";
import { ShowSettings, SkySketchProject, TimelineKeyframe } from "@/types/project";
import { FORMATION_LIBRARY } from "@/lib/formations";
import { SHOW_TEMPLATES } from "@/lib/templates";
import { buildTimelineSchedule, evaluateTimelineFrame } from "@/lib/drone-engine";
import {
  createBlankProject,
  getActiveProjectId,
  getProjectById,
  loadSavedProjects,
  saveProjectToStorage,
  setActiveProjectId,
} from "@/lib/storage";
import {
  exportCanvasAsPng,
  exportCoordinatesAsJson,
  exportProjectFile,
  startCanvasVideoRecording,
  VideoRecorderHandle,
} from "@/lib/export";

interface HistorySnapshot {
  settings: ShowSettings;
  keyframes: TimelineKeyframe[];
  activeIndex: number;
}

type MobileTab = "canvas" | "formations" | "properties";

function EditorLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#04060e] text-slate-200">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-600 shadow-[0_0_40px_rgba(0,240,255,0.45)] animate-pulse">
        <Sparkles className="h-8 w-8 text-white" />
      </div>
      <p className="mt-4 text-sm font-semibold tracking-wide text-cyan-300">
        Initializing SkySketch 3D Swarm Engine...
      </p>
    </div>
  );
}

function EditorWorkspace() {
  const searchParams = useSearchParams();
  const canvasRef = useRef<DroneCanvasHandle | null>(null);
  const simulatorContainerRef = useRef<HTMLDivElement | null>(null);
  const videoRecorderRef = useRef<VideoRecorderHandle | null>(null);

  const [project, setProject] = useState<SkySketchProject>(() =>
    createBlankProject("SkySketch Show")
  );
  const [hydrated, setHydrated] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Undo / Redo history
  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);

  // Playback & interaction state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadTime, setPlayheadTime] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>("3d");
  const [activeTool, setActiveTool] = useState<EditorTool>("orbit");
  const [drawColor, setDrawColor] = useState("#00f0ff");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  // UI panels & modals
  const [mobileTab, setMobileTab] = useState<MobileTab>("canvas");
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [savedList, setSavedList] = useState<SkySketchProject[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Load initial project from URL query (?template=..., ?project=..., ?new=1) or last active
  useEffect(() => {
    const templateId = searchParams.get("template");
    const projectId = searchParams.get("project");
    const isNew = searchParams.get("new");

    const frameId = requestAnimationFrame(() => {
      if (templateId) {
        const tpl = SHOW_TEMPLATES.find((t) => t.id === templateId);
        if (tpl) {
          const now = new Date().toISOString();
          setProject({
            id: `proj-${Date.now()}`,
            name: tpl.project.name,
            description: tpl.project.description,
            createdAt: now,
            updatedAt: now,
            settings: { ...tpl.project.settings },
            keyframes: tpl.project.keyframes.map((k) => ({ ...k })),
          });
          setActiveIndex(0);
          setHydrated(true);
          return;
        }
      }

      if (projectId) {
        const found = getProjectById(projectId);
        if (found) {
          setProject(found);
          setActiveIndex(0);
          setHydrated(true);
          return;
        }
      }

      if (!isNew) {
        const lastId = getActiveProjectId();
        if (lastId) {
          const found = getProjectById(lastId);
          if (found) {
            setProject(found);
            setActiveIndex(0);
            setHydrated(true);
            return;
          }
        }
      }

      setProject(createBlankProject("SkySketch Light Show"));
      setActiveIndex(0);
      setHydrated(true);
    });

    return () => cancelAnimationFrame(frameId);
  }, [searchParams]);

  const activeKeyframe = project.keyframes[activeIndex] ?? project.keyframes[0];

  const commitChange = useCallback(
    (
      updater: (prev: SkySketchProject) => SkySketchProject,
      nextIndex?: number
    ) => {
      setProject((prev) => {
        setPast((p) => [
          ...p.slice(-39),
          {
            settings: prev.settings,
            keyframes: prev.keyframes,
            activeIndex,
          },
        ]);
        setFuture([]);
        return updater(prev);
      });
      if (typeof nextIndex === "number") {
        setActiveIndex(nextIndex);
      }
    },
    [activeIndex]
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const prevSnap = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [
      { settings: project.settings, keyframes: project.keyframes, activeIndex },
      ...f.slice(0, 39),
    ]);
    setProject((curr) => ({
      ...curr,
      settings: prevSnap.settings,
      keyframes: prevSnap.keyframes,
    }));
    setActiveIndex(
      Math.min(prevSnap.activeIndex, Math.max(0, prevSnap.keyframes.length - 1))
    );
  }, [past, project.settings, project.keyframes, activeIndex]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const nextSnap = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [
      ...p.slice(-39),
      { settings: project.settings, keyframes: project.keyframes, activeIndex },
    ]);
    setProject((curr) => ({
      ...curr,
      settings: nextSnap.settings,
      keyframes: nextSnap.keyframes,
    }));
    setActiveIndex(
      Math.min(nextSnap.activeIndex, Math.max(0, nextSnap.keyframes.length - 1))
    );
  }, [future, project.settings, project.keyframes, activeIndex]);

  // Playback timer loop
  useEffect(() => {
    if (!isPlaying) return;
    const { totalDuration } = buildTimelineSchedule(project.keyframes);
    let last = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      setPlayheadTime((prev) => {
        const next = prev + dt * project.settings.animationSpeed;
        return next >= totalDuration ? next % totalDuration : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, project.keyframes, project.settings.animationSpeed]);

  // Sync active keyframe highlight during playback
  const effectiveActiveIndex = useMemo(() => {
    if (!isPlaying) return activeIndex;
    return evaluateTimelineFrame(project.keyframes, playheadTime).activeIndex;
  }, [isPlaying, activeIndex, project.keyframes, playheadTime]);

  const handleSaveProject = useCallback(() => {
    const next = saveProjectToStorage(project);
    setSavedList(next);
    setActiveProjectId(project.id);
    showToast(`Saved "${project.name}" to local storage`);
  }, [project, showToast]);

  const handleToggleFullscreen = useCallback(() => {
    const el = simulatorContainerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveProject();
      } else if (e.key === "1") {
        setViewMode("3d");
      } else if (e.key === "2") {
        setViewMode("2d");
      } else if (e.key.toLowerCase() === "f") {
        handleToggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo, handleSaveProject, handleToggleFullscreen]);

  // Formation selection & updates
  const handleSelectFormation = (formationId: FormationId) => {
    setIsPlaying(false);
    const meta = FORMATION_LIBRARY.find((f) => f.id === formationId);
    commitChange((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf, idx) =>
        idx === activeIndex
          ? {
              ...kf,
              formationId,
              name: meta?.name || kf.name,
              customText:
                formationId === "text"
                  ? kf.customText || "SKYSKETCH"
                  : kf.customText,
            }
          : kf
      ),
    }));
  };

  const handleUpdateSettings = (patch: Partial<ShowSettings>) => {
    setProject((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleUpdateActiveKeyframe = (patch: Partial<TimelineKeyframe>) => {
    setProject((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf, idx) =>
        idx === activeIndex ? { ...kf, ...patch } : kf
      ),
    }));
  };

  const handleRandomFormation = () => {
    setIsPlaying(false);
    const seed = Math.floor(Math.random() * 100000);
    commitChange((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf, idx) =>
        idx === activeIndex
          ? {
              ...kf,
              formationId: "random",
              name: `Sculpture #${seed % 999}`,
              seed,
            }
          : kf
      ),
    }));
    showToast("Generated new 3D procedural sculpture");
  };

  const handleRandomColor = () => {
    const palettes = [
      ["#00f0ff", "#a855f7"],
      ["#ff2e93", "#ffd166"],
      ["#34d399", "#38bdf8"],
      ["#f472b6", "#22d3ee"],
      ["#fbbf24", "#fb7185"],
    ];
    const pick = palettes[Math.floor(Math.random() * palettes.length)];
    commitChange((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        primaryColor: pick[0],
        secondaryColor: pick[1],
        colorMode: Math.random() > 0.45 ? "gradient" : "neon-pulse",
      },
    }));
  };

  // Drawing & manual drone handlers
  const handleAddStroke = (stroke: StrokePath) => {
    setIsPlaying(false);
    commitChange((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf, idx) => {
        if (idx !== activeIndex) return kf;
        const nextStrokes = [...(kf.drawnStrokes || []), stroke];
        return {
          ...kf,
          formationId: "custom-draw",
          name: "Custom Drawing",
          drawnStrokes: nextStrokes,
        };
      }),
    }));
  };

  const handlePlaceManualDrone = (drone: ManualDrone) => {
    setIsPlaying(false);
    commitChange((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf, idx) => {
        if (idx !== activeIndex) return kf;
        const nextDrones = [...(kf.manualDrones || []), drone];
        return {
          ...kf,
          formationId: "manual",
          name: `Manual Fleet (${nextDrones.length})`,
          manualDrones: nextDrones,
        };
      }),
    }));
  };

  const handleEraseNearPoint = (x: number, y: number) => {
    const radius = 0.14;
    setProject((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf, idx) => {
        if (idx !== activeIndex) return kf;
        const nextManual = (kf.manualDrones || []).filter(
          (d) => Math.hypot(d.x - x, d.y - y) > radius
        );
        const nextStrokes = (kf.drawnStrokes || []).filter(
          (st) => !st.points.some((p) => Math.hypot(p.x - x, p.y - y) <= radius)
        );
        return {
          ...kf,
          manualDrones: nextManual,
          drawnStrokes: nextStrokes,
        };
      }),
    }));
  };

  const handleClearDrawing = () => {
    commitChange((prev) => ({
      ...prev,
      keyframes: prev.keyframes.map((kf, idx) =>
        idx === activeIndex
          ? {
              ...kf,
              drawnStrokes: [],
              manualDrones: [],
              formationId:
                kf.formationId === "custom-draw" || kf.formationId === "manual"
                  ? "circle"
                  : kf.formationId,
              name:
                kf.formationId === "custom-draw" || kf.formationId === "manual"
                  ? "Circle"
                  : kf.name,
            }
          : kf
      ),
    }));
    showToast("Cleared custom drawing");
  };

  // Timeline handlers
  const handleSelectKeyframe = (idx: number) => {
    setIsPlaying(false);
    setActiveIndex(idx);
    const { segments } = buildTimelineSchedule(project.keyframes);
    if (segments[idx]) {
      setPlayheadTime(segments[idx].transitionEndTime);
    }
  };

  const handleAddKeyframe = () => {
    const pool: FormationId[] = ["star", "dragon", "flower", "rocket", "earth", "heart"];
    const nextF = pool[project.keyframes.length % pool.length];
    const meta = FORMATION_LIBRARY.find((f) => f.id === nextF);
    const newKf: TimelineKeyframe = {
      id: `kf-${Date.now()}`,
      name: meta?.name || "New Scene",
      formationId: nextF,
      duration: project.settings.defaultDuration,
      transitionDuration: 2.2,
    };
    const nextIdx = project.keyframes.length;
    commitChange(
      (prev) => ({
        ...prev,
        keyframes: [...prev.keyframes, newKf],
      }),
      nextIdx
    );
  };

  const handleDuplicateKeyframe = (idx: number) => {
    const src = project.keyframes[idx];
    if (!src) return;
    const copy: TimelineKeyframe = {
      ...src,
      id: `kf-${Date.now()}`,
      name: `${src.name} Copy`,
    };
    commitChange((prev) => {
      const next = [...prev.keyframes];
      next.splice(idx + 1, 0, copy);
      return { ...prev, keyframes: next };
    }, idx + 1);
  };

  const handleDeleteKeyframe = (idx: number) => {
    if (project.keyframes.length <= 1) return;
    commitChange((prev) => {
      const next = prev.keyframes.filter((_, i) => i !== idx);
      return { ...prev, keyframes: next };
    }, Math.max(0, idx - 1));
  };

  const handleMoveKeyframe = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= project.keyframes.length) return;
    commitChange((prev) => {
      const next = [...prev.keyframes];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...prev, keyframes: next };
    }, target);
  };

  // Export handlers
  const handleExportPng = () => {
    const ok = exportCanvasAsPng(
      canvasRef.current?.getCanvasElement() ?? null,
      project.name
    );
    setExportMenuOpen(false);
    showToast(ok ? "PNG snapshot downloaded!" : "Could not export PNG");
  };

  const handleExportJson = () => {
    const snapshot = canvasRef.current?.getCurrentSnapshot() ?? [];
    exportCoordinatesAsJson(
      project.name,
      activeKeyframe?.name || "Formation",
      snapshot
    );
    setExportMenuOpen(false);
    showToast(`Exported ${snapshot.length} drone coordinates as JSON`);
  };

  const handleExportProjectFile = () => {
    exportProjectFile(project);
    setExportMenuOpen(false);
    showToast("Downloaded .skysketch.json project file");
  };

  const handleToggleVideoRecord = () => {
    setExportMenuOpen(false);
    if (isRecording) {
      videoRecorderRef.current?.stop();
      videoRecorderRef.current = null;
      setIsRecording(false);
      return;
    }

    const canvas = canvasRef.current?.getCanvasElement();
    if (!canvas) {
      showToast("Canvas not ready for recording");
      return;
    }

    if (!isPlaying) {
      setPlayheadTime(0);
      setIsPlaying(true);
    }

    const recorder = startCanvasVideoRecording(
      canvas,
      project.name,
      () => {
        setIsRecording(false);
        showToast("Show video exported!");
      },
      (err) => {
        setIsRecording(false);
        showToast(err);
      }
    );
    if (recorder) {
      videoRecorderRef.current = recorder;
      setIsRecording(true);
      showToast("Recording live drone show... click Stop to save");
    }
  };

  const hasCustomContent = Boolean(
    (activeKeyframe?.drawnStrokes && activeKeyframe.drawnStrokes.length > 0) ||
      (activeKeyframe?.manualDrones && activeKeyframe.manualDrones.length > 0)
  );

  if (!hydrated) return <EditorLoadingScreen />;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#04060e] text-slate-100">
      {/* Studio Top Bar */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#050814]/95 px-3 sm:px-4 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            title="Back to Dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Home</span>
          </Link>

          <Link href="/" className="hidden sm:block">
            <SkySketchLogo size="sm" />
          </Link>

          <div className="h-5 w-px bg-white/10 hidden sm:block" />

          <input
            type="text"
            value={project.name}
            onChange={(e) =>
              setProject((prev) => ({ ...prev, name: e.target.value }))
            }
            aria-label="Project name"
            className="w-36 sm:w-52 truncate rounded-lg border border-transparent bg-white/5 px-2.5 py-1 text-xs sm:text-sm font-semibold text-white outline-none transition hover:border-white/15 focus:border-cyan-400/60 focus:bg-white/10"
          />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {isRecording && (
            <button
              type="button"
              onClick={handleToggleVideoRecord}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(244,63,94,0.55)] animate-pulse"
            >
              <Square className="h-3 w-3 fill-white" />
              Stop Rec
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveProject}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/15 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500 hover:text-slate-950"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSavedList(loadSavedProjects());
              setLoadModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            <FolderOpen className="h-3.5 w-3.5 text-purple-300" />
            <span className="hidden sm:inline">Load</span>
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(0,240,255,0.28)] transition hover:brightness-110"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
              <ChevronDown className="h-3 w-3" />
            </button>

            {exportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setExportMenuOpen(false)}
                />
                <div className="glass-panel absolute right-0 top-10 z-50 w-56 rounded-2xl p-1.5 shadow-2xl">
                  <button
                    type="button"
                    onClick={handleExportPng}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <ImageIcon className="h-4 w-4 text-cyan-400" />
                    Export PNG Snapshot
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleVideoRecord}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <Video className="h-4 w-4 text-pink-400" />
                    {isRecording ? "Stop & Save Video" : "Record Video (WebM)"}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <FileJson className="h-4 w-4 text-purple-400" />
                    Export Coordinates (.json)
                  </button>
                  <button
                    type="button"
                    onClick={handleExportProjectFile}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/10"
                  >
                    <FileCode2 className="h-4 w-4 text-emerald-400" />
                    Download Project File
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Settings"
            className="hidden md:inline-flex rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-white"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            title="Help & Shortcuts"
            className="hidden md:inline-flex rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-white"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Workspace */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Left Sidebar: Formation Library */}
        <div
          className={`${
            mobileTab === "formations"
              ? "absolute inset-0 z-20 flex"
              : "hidden"
          } lg:static lg:flex lg:w-[272px] shrink-0 border-r border-white/10`}
        >
          <div className="w-full h-full">
            <FormationLibrary
              activeFormationId={activeKeyframe?.formationId || "circle"}
              customText={activeKeyframe?.customText || "SKYSKETCH"}
              logoPreset={activeKeyframe?.logoPreset || "skysketch"}
              hasCustomLogoImage={Boolean(
                activeKeyframe?.customLogoPoints &&
                  activeKeyframe.customLogoPoints.length > 0
              )}
              onSelectFormation={(id) => {
                handleSelectFormation(id);
                setMobileTab("canvas");
              }}
              onChangeCustomText={(txt) =>
                handleUpdateActiveKeyframe({ customText: txt })
              }
              onChangeLogoPreset={(preset: LogoPresetId) =>
                handleUpdateActiveKeyframe({
                  logoPreset: preset,
                  customLogoPoints: undefined,
                })
              }
              onUploadCustomLogo={(pts) =>
                handleUpdateActiveKeyframe({
                  formationId: "logo",
                  customLogoPoints: pts,
                  name: "Custom Logo",
                })
              }
              onGenerateRandom={handleRandomFormation}
            />
          </div>
        </div>

        {/* Center: Interactive 3D/2D Sky Simulator */}
        <div
          ref={simulatorContainerRef}
          className="relative flex-1 min-w-0 bg-[#04060e]"
        >
          <DroneCanvas
            ref={canvasRef}
            settings={project.settings}
            keyframes={project.keyframes}
            activeKeyframeIndex={activeIndex}
            isPlaying={isPlaying}
            playheadTime={playheadTime}
            viewMode={viewMode}
            activeTool={activeTool}
            drawColor={drawColor}
            onAddStroke={handleAddStroke}
            onPlaceManualDrone={handlePlaceManualDrone}
            onEraseNearPoint={handleEraseNearPoint}
          />

          {/* Floating Drawing & Viewport Toolbar */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
            <DrawingTools
              activeTool={activeTool}
              viewMode={viewMode}
              drawColor={drawColor}
              canUndo={past.length > 0}
              canRedo={future.length > 0}
              isFullscreen={isFullscreen}
              hasCustomContent={hasCustomContent}
              onChangeTool={(tool) => {
                setActiveTool(tool);
                if (tool === "draw" || tool === "place") {
                  setIsPlaying(false);
                }
              }}
              onChangeViewMode={setViewMode}
              onChangeDrawColor={setDrawColor}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onClearDrawing={handleClearDrawing}
              onZoomIn={() => canvasRef.current?.zoomBy(0.82)}
              onZoomOut={() => canvasRef.current?.zoomBy(1.22)}
              onResetCamera={() => canvasRef.current?.resetCamera()}
              onToggleFullscreen={handleToggleFullscreen}
            />
          </div>

          {/* Bottom Telemetry Status Pill */}
          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <div className="glass-panel inline-flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[11px]">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <span className="font-semibold text-white">
                {project.keyframes[effectiveActiveIndex]?.name || "Formation"}
              </span>
              <span className="text-slate-500">•</span>
              <span className="font-mono-tech text-cyan-300">
                {project.settings.droneCount.toLocaleString()} LEDs
              </span>
              <span className="hidden sm:inline text-slate-500">•</span>
              <span className="hidden sm:inline text-slate-400 uppercase font-mono-tech text-[10px]">
                {viewMode} {activeTool}
              </span>
            </div>

            {activeTool !== "orbit" && (
              <div className="glass-panel hidden sm:inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px] text-cyan-200">
                {activeTool === "draw" &&
                  "Drag across the night sky to draw a drone path"}
                {activeTool === "place" &&
                  "Click anywhere in the sky to place an individual drone"}
                {activeTool === "erase" &&
                  "Drag over drawn strokes or manual drones to erase"}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Properties */}
        <div
          className={`${
            mobileTab === "properties"
              ? "absolute inset-0 z-20 flex"
              : "hidden"
          } lg:static lg:flex lg:w-[292px] shrink-0 border-l border-white/10`}
        >
          <div className="w-full h-full">
            <PropertiesPanel
              settings={project.settings}
              activeKeyframe={activeKeyframe}
              onUpdateSettings={handleUpdateSettings}
              onUpdateActiveKeyframe={handleUpdateActiveKeyframe}
              onRandomColor={handleRandomColor}
            />
          </div>
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="flex lg:hidden border-t border-white/10 bg-[#060a17] px-2 py-1.5 gap-1">
        <button
          type="button"
          onClick={() => setMobileTab("canvas")}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
            mobileTab === "canvas"
              ? "bg-cyan-500/20 text-cyan-300"
              : "text-slate-400"
          }`}
        >
          <Film className="h-3.5 w-3.5" />
          Sky View
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("formations")}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
            mobileTab === "formations"
              ? "bg-cyan-500/20 text-cyan-300"
              : "text-slate-400"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Formations
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("properties")}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold ${
            mobileTab === "properties"
              ? "bg-cyan-500/20 text-cyan-300"
              : "text-slate-400"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Properties
        </button>
      </div>

      {/* Bottom Animation Timeline */}
      <Timeline
        keyframes={project.keyframes}
        activeIndex={effectiveActiveIndex}
        isPlaying={isPlaying}
        playheadTime={playheadTime}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onRestart={() => {
          setPlayheadTime(0);
          setIsPlaying(true);
        }}
        onScrub={(t) => {
          setIsPlaying(false);
          setPlayheadTime(t);
          const evalRes = evaluateTimelineFrame(project.keyframes, t);
          setActiveIndex(evalRes.activeIndex);
        }}
        onSelectKeyframe={handleSelectKeyframe}
        onAddKeyframe={handleAddKeyframe}
        onDuplicateKeyframe={handleDuplicateKeyframe}
        onDeleteKeyframe={handleDeleteKeyframe}
        onMoveKeyframe={handleMoveKeyframe}
      />

      {/* Load Saved Project Modal */}
      {loadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="glass-panel relative max-h-[82vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6">
            <button
              type="button"
              onClick={() => setLoadModalOpen(false)}
              className="absolute right-4 top-4 rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="text-lg font-bold text-white">Load Saved Show</h2>
            <p className="mt-1 text-xs text-slate-400">
              Select a locally saved project or start from a template
            </p>

            <div className="mt-4 space-y-2">
              {savedList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
                  No saved shows in browser local storage yet. Click Save first!
                </div>
              ) : (
                savedList.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProject(p);
                      setActiveIndex(0);
                      setIsPlaying(false);
                      setLoadModalOpen(false);
                      showToast(`Loaded "${p.name}"`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition hover:border-cyan-400/50 hover:bg-cyan-500/10"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-tech">
                        {p.settings.droneCount} drones • {p.keyframes.length}{" "}
                        scenes
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-cyan-300">
                      Open
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-32 left-1/2 z-50 -translate-x-1/2 rounded-full border border-cyan-400/40 bg-slate-950/90 px-4 py-2 text-xs font-semibold text-cyan-200 shadow-[0_0_24px_rgba(0,240,255,0.3)] backdrop-blur-xl flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-cyan-400" />
          {toast}
        </div>
      )}

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={project.settings}
        onUpdateSettings={handleUpdateSettings}
      />
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<EditorLoadingScreen />}>
      <EditorWorkspace />
    </Suspense>
  );
}
