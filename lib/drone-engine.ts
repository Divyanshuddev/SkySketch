import { ColorMode, DroneTarget } from "@/types/drone";
import { ShowSettings, TimelineKeyframe } from "@/types/project";
import { generateFormation } from "./formations";

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [r || 0, g || 240, b || 255];
  }
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return [0, 240, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b))
    .toString(16)
    .slice(1)}`;
}

export function lerpColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export function resolveDroneRgb(
  target: DroneTarget,
  index: number,
  total: number,
  settings: ShowSettings,
  time: number,
  colorModeOverride?: ColorMode,
  colorOverride?: string
): [number, number, number] {
  const mode = colorModeOverride || settings.colorMode;
  const primary = colorOverride || settings.primaryColor;
  const secondary = settings.secondaryColor;

  if (mode === "solid") {
    return hexToRgb(primary);
  }
  if (mode === "gradient") {
    const t = Math.max(0, Math.min(1, (target.x + 1) * 0.5));
    const [r1, g1, b1] = hexToRgb(primary);
    const [r2, g2, b2] = hexToRgb(secondary);
    return [r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t];
  }
  if (mode === "rainbow") {
    const hue = ((index / Math.max(1, total)) * 360 + time * 45) % 360;
    return hslToRgb(hue, 0.95, 0.62);
  }
  if (mode === "neon-pulse") {
    const wave = 0.5 + 0.5 * Math.sin(time * 2.5 + (target.phase ?? index * 0.05));
    const [r1, g1, b1] = hexToRgb(primary);
    const [r2, g2, b2] = hexToRgb(secondary);
    return [r1 + (r2 - r1) * wave, g1 + (g2 - g1) * wave, b1 + (b2 - b1) * wave];
  }
  // "formation" mode uses the formation's own rich multi-part colors
  return hexToRgb(target.color || primary);
}

export interface TimelineSegment {
  keyframeIndex: number;
  startTime: number;
  transitionEndTime: number;
  endTime: number;
}

export function buildTimelineSchedule(
  keyframes: TimelineKeyframe[]
): { segments: TimelineSegment[]; totalDuration: number } {
  const segments: TimelineSegment[] = [];
  let cursor = 0;

  keyframes.forEach((kf, i) => {
    const trans = i === 0 ? 0 : Math.max(0.4, kf.transitionDuration);
    const hold = Math.max(0.5, kf.duration);
    const startTime = cursor;
    const transitionEndTime = cursor + trans;
    const endTime = transitionEndTime + hold;
    segments.push({
      keyframeIndex: i,
      startTime,
      transitionEndTime,
      endTime,
    });
    cursor = endTime;
  });

  return { segments, totalDuration: Math.max(0.5, cursor) };
}

export interface EvaluatedTimelineFrame {
  activeIndex: number;
  fromIndex: number;
  toIndex: number;
  transitionProgress: number; // 0 = fromIndex, 1 = toIndex
  isTransitioning: boolean;
}

export function evaluateTimelineFrame(
  keyframes: TimelineKeyframe[],
  timeSeconds: number
): EvaluatedTimelineFrame {
  if (keyframes.length === 0) {
    return {
      activeIndex: 0,
      fromIndex: 0,
      toIndex: 0,
      transitionProgress: 1,
      isTransitioning: false,
    };
  }
  const { segments, totalDuration } = buildTimelineSchedule(keyframes);
  const t = ((timeSeconds % totalDuration) + totalDuration) % totalDuration;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (t <= seg.endTime || i === segments.length - 1) {
      if (i > 0 && t < seg.transitionEndTime) {
        const raw =
          (t - seg.startTime) /
          Math.max(0.001, seg.transitionEndTime - seg.startTime);
        return {
          activeIndex: i,
          fromIndex: i - 1,
          toIndex: i,
          transitionProgress: easeInOutCubic(raw),
          isTransitioning: true,
        };
      }
      return {
        activeIndex: i,
        fromIndex: i,
        toIndex: i,
        transitionProgress: 1,
        isTransitioning: false,
      };
    }
  }

  return {
    activeIndex: 0,
    fromIndex: 0,
    toIndex: 0,
    transitionProgress: 1,
    isTransitioning: false,
  };
}

export function computeKeyframeTargets(
  kf: TimelineKeyframe,
  droneCount: number
): DroneTarget[] {
  return generateFormation({
    formationId: kf.formationId,
    droneCount,
    customText: kf.customText,
    logoPreset: kf.logoPreset,
    customLogoPoints: kf.customLogoPoints,
    drawnStrokes: kf.drawnStrokes,
    manualDrones: kf.manualDrones,
    seed: kf.seed ?? 42,
  });
}
