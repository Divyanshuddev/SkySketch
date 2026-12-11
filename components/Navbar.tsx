"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  Home,
  PlusCircle,
  FolderOpen,
  LayoutGrid,
  Settings,
  HelpCircle,
  Menu,
  X,
} from "lucide-react";

interface NavbarProps {
  onOpenSettings?: () => void;
  onOpenHelp?: () => void;
  onCreateNew?: () => void;
  compact?: boolean;
  rightSlot?: React.ReactNode;
}

export function SkySketchLogo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`relative flex items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 shadow-[0_0_20px_rgba(0,240,255,0.4)] ${
          size === "sm" ? "h-8 w-8" : "h-9 w-9"
        }`}
      >
        <Sparkles className="h-4.5 w-4.5 text-white drop-shadow" />
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-pink-400 shadow-[0_0_8px_#ff2e93]" />
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight text-white">
          Sky<span className="text-cyan-400">Sketch</span>
        </span>
        {size === "md" && (
          <span className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
            3D Drone Studio
          </span>
        )}
      </div>
    </div>
  );
}

export default function Navbar({
  onOpenSettings,
  onOpenHelp,
  onCreateNew,
  compact = false,
  rightSlot,
}: NavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/#my-designs", label: "My Designs", icon: FolderOpen },
    { href: "/templates", label: "Templates", icon: LayoutGrid },
  ];

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b border-white/10 bg-[#04060e]/80 backdrop-blur-xl ${
        compact ? "h-14" : "h-16"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="transition-opacity hover:opacity-90">
            <SkySketchLogo size={compact ? "sm" : "md"} />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                      : "text-slate-300 hover:bg-white/5 hover:text-white border border-transparent"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {rightSlot}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              title="Studio Settings"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
            >
              <Settings className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden lg:inline">Settings</span>
            </button>
          )}

          {onOpenHelp && (
            <button
              type="button"
              onClick={onOpenHelp}
              title="Help & Shortcuts"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-purple-400/40 hover:bg-white/10 hover:text-white"
            >
              <HelpCircle className="h-3.5 w-3.5 text-purple-400" />
              <span className="hidden lg:inline">Help</span>
            </button>
          )}

          {onCreateNew ? (
            <button
              type="button"
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,240,255,0.3)] transition hover:brightness-110 active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create New Show</span>
            </button>
          ) : (
            <Link
              href="/editor?new=1"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_0_24px_rgba(0,240,255,0.3)] transition hover:brightness-110 active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create New Show</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:text-white"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-b border-white/10 bg-[#060a17]/95 backdrop-blur-xl px-4 py-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
              >
                <Icon className="h-4 w-4 text-cyan-400" />
                {item.label}
              </Link>
            );
          })}
          <div className="flex gap-2 pt-2 border-t border-white/10">
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSettings();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 py-2 text-xs font-medium text-slate-200"
              >
                <Settings className="h-3.5 w-3.5 text-cyan-400" />
                Settings
              </button>
            )}
            {onOpenHelp && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenHelp();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 py-2 text-xs font-medium text-slate-200"
              >
                <HelpCircle className="h-3.5 w-3.5 text-purple-400" />
                Help
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
