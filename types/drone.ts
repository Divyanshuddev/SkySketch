export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface DroneTarget {
  x: number;
  y: number;
  z: number;
  color: string;
  phase?: number;
}

export type FormationId =
  | "heart"
  | "star"
  | "circle"
  | "butterfly"
  | "dragon"
  | "rocket"
  | "smiley"
  | "flower"
  | "moon"
  | "earth"
  | "tree"
  | "house"
  | "car"
  | "airplane"
  | "text"
  | "logo"
  | "custom-draw"
  | "manual"
  | "fireworks"
  | "random";

export type FormationCategory =
  | "all"
  | "celebration"
  | "nature"
  | "geometric"
  | "transport"
  | "custom";

export interface FormationMeta {
  id: FormationId;
  name: string;
  category: Exclude<FormationCategory, "all">;
  description: string;
  defaultColor: string;
  secondaryColor: string;
  badge?: string;
}

export type ColorMode =
  | "formation"
  | "solid"
  | "gradient"
  | "rainbow"
  | "neon-pulse";

export type BackgroundMode =
  | "night-stars"
  | "deep-cosmos"
  | "city-skyline"
  | "twilight-day";

export type ViewMode = "3d" | "2d";

export type EditorTool = "orbit" | "draw" | "place" | "erase";

export interface StrokePoint {
  x: number;
  y: number;
}

export interface StrokePath {
  id: string;
  points: StrokePoint[];
  color: string;
}

export interface ManualDrone {
  id: string;
  x: number;
  y: number;
  z: number;
  color: string;
}

export type LogoPresetId =
  | "skysketch"
  | "crown"
  | "infinity"
  | "lotus"
  | "phoenix";
