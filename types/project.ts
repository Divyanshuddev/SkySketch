import {
  BackgroundMode,
  ColorMode,
  FormationId,
  LogoPresetId,
  ManualDrone,
  StrokePath,
} from "./drone";

export interface ShowSettings {
  droneCount: number;
  primaryColor: string;
  secondaryColor: string;
  colorMode: ColorMode;
  droneSize: number;
  formationScale: number;
  animationSpeed: number;
  glowIntensity: number;
  backgroundMode: BackgroundMode;
  defaultDuration: number;
  showTrails: boolean;
  showGrid: boolean;
  autoRotate: boolean;
}

export interface TimelineKeyframe {
  id: string;
  name: string;
  formationId: FormationId;
  customText?: string;
  logoPreset?: LogoPresetId;
  customLogoPoints?: { x: number; y: number; color: string }[];
  drawnStrokes?: StrokePath[];
  manualDrones?: ManualDrone[];
  duration: number;
  transitionDuration: number;
  colorOverride?: string;
  colorModeOverride?: ColorMode;
  seed?: number;
}

export interface SkySketchProject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  settings: ShowSettings;
  keyframes: TimelineKeyframe[];
}

export interface ShowTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  recommendedDrones: number;
  durationLabel: string;
  accentGradient: string;
  previewFormation: FormationId;
  tags: string[];
  project: Omit<SkySketchProject, "id" | "createdAt" | "updatedAt">;
}
