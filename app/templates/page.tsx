"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Sparkles } from "lucide-react";
import Navbar from "@/components/Navbar";
import TemplateCard from "@/components/TemplateCard";
import { HelpModal, SettingsModal } from "@/components/StudioModals";
import { SHOW_TEMPLATES } from "@/lib/templates";
import { ShowTemplate } from "@/types/project";

export default function TemplatesPage() {
  const router = useRouter();
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(SHOW_TEMPLATES.map((t) => t.category)))],
    []
  );

  const filtered = useMemo(() => {
    return SHOW_TEMPLATES.filter((t) => {
      const catMatch = category === "All" || t.category === category;
      const q = query.trim().toLowerCase();
      const qMatch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q));
      return catMatch && qMatch;
    });
  }, [category, query]);

  const handleUseTemplate = (template: ShowTemplate) => {
    router.push(`/editor?template=${encodeURIComponent(template.id)}`);
  };

  return (
    <div className="min-h-screen bg-[#04060e] text-slate-100 flex flex-col">
      <Navbar
        onOpenHelp={() => setHelpOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-12 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-300 mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Show Choreography
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Drone Show Templates
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Explore ready-made multi-formation aerial shows. Launch any
              template in the 3D Studio to customize drone counts, colors,
              custom text, and timing.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dragon, space, heart..."
              className="w-full rounded-xl border border-white/15 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-cyan-400/60 focus:bg-white/10"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 py-6">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? "bg-cyan-500 text-slate-950 shadow-[0_0_16px_rgba(0,240,255,0.4)]"
                  : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center">
            <p className="text-sm text-slate-400">
              No templates matched &ldquo;{query}&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((tpl, idx) => (
              <TemplateCard
                key={tpl.id}
                template={tpl}
                index={idx}
                onUseTemplate={handleUseTemplate}
              />
            ))}
          </div>
        )}
      </main>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
