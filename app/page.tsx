"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  FolderOpen,
  PlusCircle,
  Trash2,
  ExternalLink,
  Upload,
  Sparkles,
  Layers,
  PenTool,
  Film,
  ArrowRight,
  Clock,
  Users,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import TemplateCard from "@/components/TemplateCard";
import { HelpModal, SettingsModal } from "@/components/StudioModals";
import { SkySketchProject, ShowTemplate } from "@/types/project";
import { SHOW_TEMPLATES } from "@/lib/templates";
import {
  deleteProjectFromStorage,
  loadSavedProjects,
  saveProjectToStorage,
  setActiveProjectId,
} from "@/lib/storage";

export default function HomePage() {
  const router = useRouter();
  const [savedProjects, setSavedProjects] = useState<SkySketchProject[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setSavedProjects(loadSavedProjects());
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const handleUseTemplate = (template: ShowTemplate) => {
    router.push(`/editor?template=${encodeURIComponent(template.id)}`);
  };

  const handleOpenProject = (id: string) => {
    setActiveProjectId(id);
    router.push(`/editor?project=${encodeURIComponent(id)}`);
  };

  const handleDeleteProject = (id: string) => {
    setSavedProjects(deleteProjectFromStorage(id));
  };

  const handleClearStorage = () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("skysketch_projects_v1");
      window.localStorage.removeItem("skysketch_active_project_v1");
      setSavedProjects([]);
    }
    setSettingsOpen(false);
  };

  const handleImportProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as SkySketchProject;
        if (parsed && parsed.keyframes && parsed.settings) {
          const imported: SkySketchProject = {
            ...parsed,
            id: `proj-${Date.now()}`,
            updatedAt: new Date().toISOString(),
          };
          const next = saveProjectToStorage(imported);
          setSavedProjects(next);
          router.push(`/editor?project=${encodeURIComponent(imported.id)}`);
        }
      } catch {
        // Ignore malformed files
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="min-h-screen bg-[#04060e] text-slate-100 flex flex-col">
      <Navbar
        onOpenHelp={() => setHelpOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1">
        <Hero />

        {/* My Designs Section */}
        <section
          id="my-designs"
          className="mx-auto max-w-[1600px] px-4 py-14 sm:px-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-400">
                <FolderOpen className="h-4 w-4" />
                Local Studio Vault
              </div>
              <h2 className="mt-1 text-2xl font-bold text-white">My Designs</h2>
              <p className="text-sm text-slate-400">
                Shows saved directly in your browser&apos;s local storage
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.skysketch.json"
                onChange={handleImportProject}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10"
              >
                <Upload className="h-3.5 w-3.5 text-cyan-400" />
                Import Project
              </button>
              <Link
                href="/editor?new=1"
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 px-3.5 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500 hover:text-slate-950"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                New Design
              </Link>
            </div>
          </div>

          {savedProjects.length === 0 ? (
            <div className="glass-panel flex flex-col items-center justify-center rounded-2xl border-dashed border-white/15 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-400/25 mb-3">
                <Sparkles className="h-6 w-6 text-cyan-400" />
              </div>
              <h3 className="text-base font-semibold text-white">
                No saved drone shows yet
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Launch the 3D Drone Show Editor or pick a ready-made template
                below. Click <strong>Save</strong> inside the editor and your
                creations will appear right here.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  href="/editor?new=1"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(0,240,255,0.25)] hover:brightness-110"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Open Drone Studio
                </Link>
                <Link
                  href="/templates"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  Browse Templates
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {savedProjects.map((proj, idx) => (
                <motion.div
                  key={proj.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="glass-panel glass-panel-hover flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-white truncate">
                        {proj.name}
                      </h3>
                      <span className="shrink-0 rounded-md bg-cyan-500/15 border border-cyan-400/25 px-2 py-0.5 font-mono-tech text-[10px] text-cyan-300">
                        {proj.keyframes.length} scenes
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                      {proj.description || "Custom drone choreography"}
                    </p>
                    <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400 font-mono-tech">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-cyan-400" />
                        {proj.settings.droneCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-purple-400" />
                        {new Date(proj.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => handleOpenProject(proj.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-500/15 border border-cyan-400/35 py-1.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500 hover:text-slate-950"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(proj.id)}
                      title="Delete saved show"
                      className="rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* Ready-Made Templates Showcase */}
        <section className="mx-auto max-w-[1600px] px-4 py-10 sm:px-6 border-t border-white/10">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-purple-400">
                <Sparkles className="h-4 w-4" />
                Choreography Presets
              </div>
              <h2 className="mt-1 text-2xl font-bold text-white">
                Ready-Made Show Templates
              </h2>
              <p className="text-sm text-slate-400">
                Start instantly with multi-scene sequences inspired by grand
                aerial light festivals
              </p>
            </div>
            <Link
              href="/templates"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              View all templates
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SHOW_TEMPLATES.slice(0, 3).map((tpl, i) => (
              <TemplateCard
                key={tpl.id}
                template={tpl}
                index={i}
                onUseTemplate={handleUseTemplate}
              />
            ))}
          </div>
        </section>

        {/* Studio Capabilities */}
        <section className="mx-auto max-w-[1600px] px-4 py-14 sm:px-6 border-t border-white/10">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="glass-panel rounded-2xl p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-400/30 mb-4">
                <Layers className="h-5 w-5 text-cyan-300" />
              </div>
              <h3 className="text-base font-bold text-white">
                3D Instanced Swarm Engine
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Simulate up to 5,000 glowing LED drones in real time using
                hardware-accelerated Three.js instanced rendering or switch to
                crisp 2D orthographic view.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 border border-purple-400/30 mb-4">
                <PenTool className="h-5 w-5 text-purple-300" />
              </div>
              <h3 className="text-base font-bold text-white">
                Draw, Type & Upload Logos
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Sketch freehand paths on desktop or touch devices, place
                individual manual drones, type custom greetings, or convert any
                uploaded logo into aerial coordinates.
              </p>
            </div>

            <div className="glass-panel rounded-2xl p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/15 border border-pink-400/30 mb-4">
                <Film className="h-5 w-5 text-pink-300" />
              </div>
              <h3 className="text-base font-bold text-white">
                Timeline & Instant Export
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Chain unlimited scenes with custom hold and morphing durations.
                Export PNG previews, record live WebM video, or download full
                JSON coordinate arrays.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#03050b] py-8">
        <div className="mx-auto flex max-w-[1600px] flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-300">SkySketch</span> —
            Turn Your Imagination Into a Sky Full of Lights.
          </div>
          <div>
            Virtual 3D Drone Light Show Simulator • 100% Client-Side Creative
            Studio
          </div>
        </div>
      </footer>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onClearStorage={handleClearStorage}
      />
    </div>
  );
}
