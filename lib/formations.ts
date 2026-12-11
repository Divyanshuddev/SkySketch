import {
  DroneTarget,
  FormationId,
  FormationMeta,
  LogoPresetId,
  ManualDrone,
  StrokePath,
} from "@/types/drone";

export const FORMATION_LIBRARY: FormationMeta[] = [
  {
    id: "heart",
    name: "Heart",
    category: "celebration",
    description: "Volumetric 3D pulsing heart with layered rose-pink contours",
    defaultColor: "#ff2e93",
    secondaryColor: "#ff7eb6",
  },
  {
    id: "star",
    name: "Star",
    category: "geometric",
    description: "Five-pointed celestial star with golden radial core",
    defaultColor: "#ffd166",
    secondaryColor: "#00f0ff",
  },
  {
    id: "circle",
    name: "Circle",
    category: "geometric",
    description: "Concentric luminous orbital rings in 3D space",
    defaultColor: "#00f0ff",
    secondaryColor: "#7c3aed",
  },
  {
    id: "butterfly",
    name: "Butterfly",
    category: "nature",
    description: "Angled 3D wings with iridescent violet & cyan patterns",
    defaultColor: "#c084fc",
    secondaryColor: "#22d3ee",
  },
  {
    id: "dragon",
    name: "Dragon",
    category: "celebration",
    description: "Imperial serpentine 3D sky dragon with horns & flowing spine",
    defaultColor: "#ff3b5c",
    secondaryColor: "#fbbf24",
    badge: "Signature",
  },
  {
    id: "rocket",
    name: "Rocket",
    category: "transport",
    description: "3D spacecraft with delta fins and glowing thruster plume",
    defaultColor: "#38bdf8",
    secondaryColor: "#fb7185",
  },
  {
    id: "smiley",
    name: "Smiley Face",
    category: "celebration",
    description: "Cheerful glowing emoji with sparkling eyes and rosy cheeks",
    defaultColor: "#facc15",
    secondaryColor: "#fb7185",
  },
  {
    id: "flower",
    name: "Flower",
    category: "nature",
    description: "Multi-layered blooming lotus petals with golden stamen",
    defaultColor: "#f472b6",
    secondaryColor: "#fde047",
  },
  {
    id: "moon",
    name: "Moon",
    category: "nature",
    description: "Luminous crescent moon surrounded by twinkling sky stars",
    defaultColor: "#93c5fd",
    secondaryColor: "#fef08a",
  },
  {
    id: "earth",
    name: "Earth",
    category: "nature",
    description: "3D rotating globe with oceans, continents, and polar caps",
    defaultColor: "#0ea5e9",
    secondaryColor: "#34d399",
    badge: "3D",
  },
  {
    id: "tree",
    name: "Tree",
    category: "nature",
    description: "Tiered 3D evergreen tree decorated with festive sky lights",
    defaultColor: "#10b981",
    secondaryColor: "#fbbf24",
  },
  {
    id: "house",
    name: "House",
    category: "geometric",
    description: "3D architectural home with pitched roof and warm windows",
    defaultColor: "#38bdf8",
    secondaryColor: "#fbbf24",
  },
  {
    id: "car",
    name: "Car",
    category: "transport",
    description: "Futuristic aerodynamic coupe with glowing wheels and lights",
    defaultColor: "#60a5fa",
    secondaryColor: "#22d3ee",
  },
  {
    id: "airplane",
    name: "Airplane",
    category: "transport",
    description: "Swept-wing 3D jetliner with wingtip navigation beacons",
    defaultColor: "#e2e8f0",
    secondaryColor: "#38bdf8",
  },
  {
    id: "text",
    name: "Custom Text",
    category: "custom",
    description: "Convert any words, names, or greetings into aerial LED letters",
    defaultColor: "#00f0ff",
    secondaryColor: "#a855f7",
    badge: "Dynamic",
  },
  {
    id: "logo",
    name: "Custom Logo",
    category: "custom",
    description: "Choose a brand emblem or upload your own logo image",
    defaultColor: "#a855f7",
    secondaryColor: "#00f0ff",
    badge: "Upload",
  },
  {
    id: "fireworks",
    name: "Fireworks",
    category: "celebration",
    description: "Multi-shell 3D celestial burst finale in full neon color",
    defaultColor: "#ff2e93",
    secondaryColor: "#00f0ff",
    badge: "Finale",
  },
  {
    id: "random",
    name: "Random Sculpture",
    category: "geometric",
    description: "Algorithmic 3D mathematical knot, spiral, or cosmic nebula",
    defaultColor: "#22d3ee",
    secondaryColor: "#f472b6",
  },
];

// Deterministic pseudo-random generator for reproducible formations
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function samplePolyline(
  points: { x: number; y: number; z?: number }[],
  sampleCount: number,
  color: string,
  closed = false
): DroneTarget[] {
  if (points.length === 0 || sampleCount <= 0) return [];
  if (points.length === 1) {
    return Array.from({ length: sampleCount }, (_, i) => ({
      x: points[0].x,
      y: points[0].y,
      z: points[0].z ?? 0,
      color,
      phase: i * 0.1,
    }));
  }

  const pts = closed ? [...points, points[0]] : points;
  const lengths: number[] = [0];
  let totalLength = 0;

  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dy = pts[i].y - pts[i - 1].y;
    const dz = (pts[i].z ?? 0) - (pts[i - 1].z ?? 0);
    totalLength += Math.hypot(dx, dy, dz);
    lengths.push(totalLength);
  }

  if (totalLength < 1e-6) {
    return Array.from({ length: sampleCount }, (_, i) => ({
      x: pts[0].x,
      y: pts[0].y,
      z: pts[0].z ?? 0,
      color,
      phase: i * 0.1,
    }));
  }

  const out: DroneTarget[] = [];
  let segIdx = 0;
  const denom = closed ? sampleCount : Math.max(1, sampleCount - 1);

  for (let i = 0; i < sampleCount; i++) {
    const targetDist = (i / denom) * totalLength;
    while (segIdx < lengths.length - 2 && lengths[segIdx + 1] < targetDist) {
      segIdx++;
    }
    const segStart = lengths[segIdx];
    const segEnd = lengths[segIdx + 1];
    const span = Math.max(1e-6, segEnd - segStart);
    const t = Math.min(1, Math.max(0, (targetDist - segStart) / span));
    const a = pts[segIdx];
    const b = pts[segIdx + 1];
    out.push({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * t,
      color,
      phase: (i / sampleCount) * Math.PI * 2,
    });
  }
  return out;
}

function allocateCounts(weights: number[], total: number): number[] {
  const sum = weights.reduce((acc, w) => acc + w, 0) || 1;
  const counts = weights.map((w) => Math.floor((w / sum) * total));
  let assigned = counts.reduce((acc, c) => acc + c, 0);
  let idx = 0;
  while (assigned < total) {
    counts[idx % counts.length]++;
    assigned++;
    idx++;
  }
  return counts;
}

function padOrTrimTargets(targets: DroneTarget[], count: number): DroneTarget[] {
  if (targets.length === 0) {
    return Array.from({ length: count }, (_, i) => ({
      x: 0,
      y: 0,
      z: 0,
      color: "#00f0ff",
      phase: i * 0.1,
    }));
  }
  if (targets.length === count) return targets;
  const result: DroneTarget[] = [];
  for (let i = 0; i < count; i++) {
    const src = targets[Math.floor((i / count) * targets.length)];
    result.push({ ...src });
  }
  return result;
}

// 1. HEART
function generateHeart(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const out: DroneTarget[] = [];
  const outlineCount = Math.floor(count * 0.45);
  const innerCount = count - outlineCount;

  for (let i = 0; i < outlineCount; i++) {
    const t = (i / outlineCount) * Math.PI * 2;
    const x = (16 * Math.pow(Math.sin(t), 3)) / 18;
    const y =
      (13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)) /
        18 +
      0.08;
    const z = Math.sin(t * 2) * 0.1;
    out.push({
      x,
      y,
      z,
      color: i % 3 === 0 ? "#ff7eb6" : "#ff2e93",
      phase: t,
    });
  }

  for (let i = 0; i < innerCount; i++) {
    const t = rand() * Math.PI * 2;
    const r = Math.sqrt(0.15 + rand() * 0.8);
    const x = ((16 * Math.pow(Math.sin(t), 3)) / 18) * r;
    const y =
      ((13 * Math.cos(t) -
        5 * Math.cos(2 * t) -
        2 * Math.cos(3 * t) -
        Math.cos(4 * t)) /
        18) *
        r +
      0.08;
    const z = (rand() - 0.5) * 0.34 * (1 - r * 0.3);
    out.push({
      x,
      y,
      z,
      color: r < 0.55 ? "#fda4af" : "#fb2576",
      phase: t,
    });
  }
  return padOrTrimTargets(out, count);
}

// 2. STAR
function generateStar(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const vertices: { x: number; y: number; z: number }[] = [];
  const outerR = 0.92;
  const innerR = 0.38;
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    vertices.push({
      x: Math.cos(angle) * r,
      y: -Math.sin(angle) * r,
      z: i % 2 === 0 ? 0 : 0.14,
    });
  }

  const [edgeC, coreC, haloC] = allocateCounts([0.5, 0.35, 0.15], count);
  const out: DroneTarget[] = [];
  out.push(...samplePolyline(vertices, edgeC, "#ffd166", true));

  // Radial struts from center to tips
  for (let i = 0; i < coreC; i++) {
    const arm = i % 5;
    const angle = (arm * 2 * Math.PI) / 5 - Math.PI / 2;
    const r = rand() * outerR * 0.9;
    out.push({
      x: Math.cos(angle) * r,
      y: -Math.sin(angle) * r,
      z: (1 - r / outerR) * 0.22 * (rand() > 0.5 ? 1 : -1),
      color: r < 0.3 ? "#ffffff" : "#fbbf24",
      phase: r * 4,
    });
  }

  // Sparkling outer halo ring
  for (let i = 0; i < haloC; i++) {
    const angle = (i / Math.max(1, haloC)) * Math.PI * 2;
    const r = 0.96 + Math.sin(angle * 5) * 0.08;
    out.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
      z: Math.cos(angle * 5) * 0.12,
      color: "#00f0ff",
      phase: angle,
    });
  }

  return padOrTrimTargets(out, count);
}

// 3. CIRCLE
function generateCircle(count: number): DroneTarget[] {
  const rings = [
    { r: 0.9, z: 0, tiltX: 0.15, tiltY: 0, color: "#00f0ff", weight: 0.38 },
    { r: 0.66, z: 0, tiltX: -0.35, tiltY: 0.25, color: "#38bdf8", weight: 0.28 },
    { r: 0.42, z: 0, tiltX: 0.5, tiltY: -0.3, color: "#a855f7", weight: 0.2 },
    { r: 0.18, z: 0, tiltX: 0, tiltY: 0, color: "#f472b6", weight: 0.14 },
  ];
  const counts = allocateCounts(
    rings.map((r) => r.weight),
    count
  );
  const out: DroneTarget[] = [];

  rings.forEach((ring, ri) => {
    const c = counts[ri];
    for (let i = 0; i < c; i++) {
      const a = (i / Math.max(1, c)) * Math.PI * 2;
      const x0 = Math.cos(a) * ring.r;
      const y0 = Math.sin(a) * ring.r;
      // Rotate around X & Y for dynamic 3D orbital rings
      const y1 = y0 * Math.cos(ring.tiltX);
      const z1 = y0 * Math.sin(ring.tiltX);
      const x2 = x0 * Math.cos(ring.tiltY) + z1 * Math.sin(ring.tiltY);
      const z2 = -x0 * Math.sin(ring.tiltY) + z1 * Math.cos(ring.tiltY);
      out.push({
        x: x2,
        y: y1,
        z: z2,
        color: ring.color,
        phase: a + ri,
      });
    }
  });
  return padOrTrimTargets(out, count);
}

// 4. BUTTERFLY
function generateButterfly(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [wingC, fillC, bodyC] = allocateCounts([0.52, 0.36, 0.12], count);
  const out: DroneTarget[] = [];

  const butterflyPoint = (t: number, scale = 1) => {
    const r =
      Math.exp(Math.cos(t)) -
      2 * Math.cos(4 * t) +
      Math.pow(Math.sin(t / 12), 5);
    const x = (Math.sin(t) * r * 0.24) * scale;
    const y = (Math.cos(t) * r * 0.24) * scale - 0.05;
    const z = Math.abs(x) * 0.38; // 3D dihedral wing angle
    return { x, y, z };
  };

  for (let i = 0; i < wingC; i++) {
    const t = (i / Math.max(1, wingC)) * Math.PI * 12;
    const p = butterflyPoint(t, 1);
    const dist = Math.hypot(p.x, p.y);
    out.push({
      ...p,
      color: dist > 0.65 ? "#22d3ee" : dist > 0.38 ? "#c084fc" : "#f472b6",
      phase: t,
    });
  }

  for (let i = 0; i < fillC; i++) {
    const t = rand() * Math.PI * 12;
    const s = 0.3 + rand() * 0.65;
    const p = butterflyPoint(t, s);
    out.push({
      ...p,
      color: s > 0.65 ? "#a855f7" : "#ec4899",
      phase: t,
    });
  }

  // Body + antennae
  const segBody = Math.floor(bodyC * 0.7);
  const segAnt = bodyC - segBody;
  for (let i = 0; i < segBody; i++) {
    const u = (i / Math.max(1, segBody - 1)) * 2 - 1;
    out.push({
      x: 0,
      y: u * 0.35 - 0.05,
      z: 0.04,
      color: "#fde047",
      phase: u,
    });
  }
  for (let i = 0; i < segAnt; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const u = (i / Math.max(1, segAnt)) * 1;
    out.push({
      x: side * (0.04 + u * 0.16),
      y: 0.3 + u * 0.22,
      z: 0.06 + u * 0.08,
      color: "#00f0ff",
      phase: u,
    });
  }

  return padOrTrimTargets(out, count);
}

// 5. DRAGON (Imperial 3D Serpentine Sky Dragon)
function generateDragon(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [spineC, bodyC, crestC, headC] = allocateCounts(
    [0.28, 0.42, 0.14, 0.16],
    count
  );
  const out: DroneTarget[] = [];

  const spineAt = (u: number) => {
    // u from 0 (head at right-top) to 1 (tail at left)
    const x = 0.72 - u * 1.55;
    const y = Math.sin(u * Math.PI * 2.6 + 0.4) * 0.32 + (1 - u) * 0.12 - 0.05;
    const z = Math.cos(u * Math.PI * 2.6) * 0.28;
    const radius = 0.13 * (1 - u * 0.78) + 0.02;
    return { x, y, z, radius };
  };

  for (let i = 0; i < spineC; i++) {
    const u = i / Math.max(1, spineC - 1);
    const p = spineAt(u);
    out.push({
      x: p.x,
      y: p.y,
      z: p.z,
      color: "#fbbf24",
      phase: u * 8,
    });
  }

  // Tubular 3D dragon scales
  for (let i = 0; i < bodyC; i++) {
    const u = (i / Math.max(1, bodyC)) * 0.96 + 0.02;
    const p = spineAt(u);
    const angle = i * 2.39996;
    const r = p.radius * (0.7 + 0.3 * rand());
    out.push({
      x: p.x + Math.cos(angle) * r * 0.35,
      y: p.y + Math.sin(angle) * r,
      z: p.z + Math.cos(angle) * r,
      color: i % 5 === 0 ? "#fbbf24" : "#ff3b5c",
      phase: u * 10,
    });
  }

  // Dorsal flame spikes & claws
  for (let i = 0; i < crestC; i++) {
    const u = (i / Math.max(1, crestC)) * 0.9;
    const p = spineAt(u);
    const spikeH = 0.08 + Math.sin(u * 20) * 0.05;
    out.push({
      x: p.x - 0.02,
      y: p.y + p.radius + spikeH,
      z: p.z,
      color: i % 2 === 0 ? "#fde047" : "#fb7185",
      phase: u * 12,
    });
  }

  // Dragon Head (snout, jaws, horns, whiskers, glowing eye)
  const head = spineAt(0);
  for (let i = 0; i < headC; i++) {
    const u = i / Math.max(1, headC);
    if (u < 0.35) {
      // Upper & lower jaw
      const t = u / 0.35;
      const jaw = i % 2 === 0 ? 1 : -1;
      out.push({
        x: head.x + 0.04 + t * 0.24,
        y: head.y + jaw * (0.07 - t * 0.04) + (jaw > 0 ? 0.03 : -0.02),
        z: head.z + (rand() - 0.5) * 0.08,
        color: "#ff3b5c",
        phase: t,
      });
    } else if (u < 0.65) {
      // Swept antlers/horns
      const t = (u - 0.35) / 0.3;
      const side = i % 2 === 0 ? 1 : -1;
      out.push({
        x: head.x - t * 0.18,
        y: head.y + 0.1 + t * 0.24,
        z: head.z + side * (0.06 + t * 0.1),
        color: "#fbbf24",
        phase: t,
      });
    } else if (u < 0.85) {
      // Flowing whiskers
      const t = (u - 0.65) / 0.2;
      const side = i % 2 === 0 ? 1 : -1;
      out.push({
        x: head.x + 0.22 + Math.sin(t * 4) * 0.06,
        y: head.y + 0.02 + Math.cos(t * 3) * 0.12 * side,
        z: head.z + side * (0.08 + t * 0.14),
        color: "#fde047",
        phase: t,
      });
    } else {
      // Glowing cyan/emerald eyes
      const side = i % 2 === 0 ? 1 : -1;
      out.push({
        x: head.x + 0.1,
        y: head.y + 0.08,
        z: head.z + side * 0.08,
        color: "#00f0ff",
        phase: 0,
      });
    }
  }

  return padOrTrimTargets(out, count);
}

// 6. ROCKET
function generateRocket(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [bodyC, noseC, finC, windowC, plumeC] = allocateCounts(
    [0.36, 0.16, 0.18, 0.08, 0.22],
    count
  );
  const out: DroneTarget[] = [];

  // Fuselage cylinder
  for (let i = 0; i < bodyC; i++) {
    const h = (i / Math.max(1, bodyC)) * 0.72 - 0.28;
    const angle = i * 2.39996;
    const r = 0.17 * (1 - Math.pow(Math.max(0, (h - 0.1) / 0.5), 2) * 0.15);
    out.push({
      x: Math.cos(angle) * r,
      y: h,
      z: Math.sin(angle) * r,
      color: h > 0.25 ? "#38bdf8" : "#e2e8f0",
      phase: h * 5,
    });
  }

  // Nose cone
  for (let i = 0; i < noseC; i++) {
    const t = i / Math.max(1, noseC);
    const angle = i * 2.39996;
    const r = 0.17 * (1 - t);
    out.push({
      x: Math.cos(angle) * r,
      y: 0.44 + t * 0.42,
      z: Math.sin(angle) * r,
      color: "#ff2e93",
      phase: t * 4,
    });
  }

  // 3 Delta fins
  for (let i = 0; i < finC; i++) {
    const fin = i % 3;
    const angle = (fin * Math.PI * 2) / 3;
    const u = rand();
    const v = rand() * (1 - u);
    const r = 0.16 + u * 0.24;
    const y = -0.34 + v * 0.32;
    out.push({
      x: Math.cos(angle) * r,
      y,
      z: Math.sin(angle) * r,
      color: "#fb7185",
      phase: fin,
    });
  }

  // Porthole window
  for (let i = 0; i < windowC; i++) {
    const a = (i / Math.max(1, windowC)) * Math.PI * 2;
    out.push({
      x: Math.cos(a) * 0.08,
      y: 0.14 + Math.sin(a) * 0.08,
      z: 0.175,
      color: "#00f0ff",
      phase: a,
    });
  }

  // Exhaust flame plume
  for (let i = 0; i < plumeC; i++) {
    const t = rand();
    const angle = rand() * Math.PI * 2;
    const spread = 0.04 + t * 0.16;
    out.push({
      x: Math.cos(angle) * spread * rand(),
      y: -0.32 - t * 0.56,
      z: Math.sin(angle) * spread * rand(),
      color: t < 0.35 ? "#fef08a" : t < 0.7 ? "#fb923c" : "#f43f5e",
      phase: t * 12,
    });
  }

  return padOrTrimTargets(out, count);
}

// 7. SMILEY FACE
function generateSmiley(count: number): DroneTarget[] {
  const [ringC, eyeC, smileC, cheekC] = allocateCounts(
    [0.48, 0.16, 0.24, 0.12],
    count
  );
  const out: DroneTarget[] = [];

  // Face ring
  for (let i = 0; i < ringC; i++) {
    const a = (i / Math.max(1, ringC)) * Math.PI * 2;
    const r = i % 3 === 0 ? 0.82 : 0.88;
    out.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      z: Math.sin(a * 2) * 0.04,
      color: "#facc15",
      phase: a,
    });
  }

  // Eyes
  const halfEye = Math.floor(eyeC / 2);
  for (let i = 0; i < eyeC; i++) {
    const isLeft = i < halfEye;
    const idx = isLeft ? i : i - halfEye;
    const total = isLeft ? halfEye : eyeC - halfEye;
    const a = (idx / Math.max(1, total)) * Math.PI * 2;
    const r = idx % 2 === 0 ? 0.11 : 0.06;
    out.push({
      x: (isLeft ? -0.3 : 0.3) + Math.cos(a) * r,
      y: 0.24 + Math.sin(a) * r * 1.25,
      z: 0.08,
      color: "#00f0ff",
      phase: a,
    });
  }

  // Smile arc
  for (let i = 0; i < smileC; i++) {
    const t = i / Math.max(1, smileC - 1);
    const a = Math.PI * 1.18 + t * (Math.PI * 0.64);
    const r = 0.48 + (i % 2 === 0 ? 0 : 0.04);
    out.push({
      x: Math.cos(a) * r,
      y: 0.04 + Math.sin(a) * r,
      z: 0.06,
      color: "#fde047",
      phase: t * 4,
    });
  }

  // Rosy cheeks
  for (let i = 0; i < cheekC; i++) {
    const isLeft = i % 2 === 0;
    const a = (i / Math.max(1, cheekC)) * Math.PI * 2;
    const r = 0.09 * ((i % 3) / 2);
    out.push({
      x: (isLeft ? -0.5 : 0.5) + Math.cos(a) * r,
      y: -0.06 + Math.sin(a) * r,
      z: 0.05,
      color: "#fb7185",
      phase: a,
    });
  }

  return padOrTrimTargets(out, count);
}

// 8. FLOWER
function generateFlower(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [petalC, innerC, centerC, stemC] = allocateCounts(
    [0.52, 0.22, 0.14, 0.12],
    count
  );
  const out: DroneTarget[] = [];

  for (let i = 0; i < petalC; i++) {
    const t = (i / Math.max(1, petalC)) * Math.PI * 2;
    const r = 0.68 * Math.abs(Math.cos(4 * t)) + 0.14;
    out.push({
      x: Math.cos(t) * r,
      y: Math.sin(t) * r + 0.12,
      z: Math.sin(8 * t) * 0.08 + r * 0.12,
      color: i % 2 === 0 ? "#f472b6" : "#c084fc",
      phase: t,
    });
  }

  for (let i = 0; i < innerC; i++) {
    const t = rand() * Math.PI * 2;
    const scale = 0.35 + rand() * 0.55;
    const r = (0.64 * Math.abs(Math.cos(4 * t)) + 0.12) * scale;
    out.push({
      x: Math.cos(t) * r,
      y: Math.sin(t) * r + 0.12,
      z: r * 0.15,
      color: "#ec4899",
      phase: t,
    });
  }

  for (let i = 0; i < centerC; i++) {
    const a = i * 2.39996;
    const r = Math.sqrt(i / Math.max(1, centerC)) * 0.16;
    out.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r + 0.12,
      z: 0.12,
      color: "#fde047",
      phase: a,
    });
  }

  // Stem & two leaves
  for (let i = 0; i < stemC; i++) {
    const u = i / Math.max(1, stemC);
    if (u < 0.55) {
      const t = u / 0.55;
      out.push({
        x: Math.sin(t * 2.2) * 0.06,
        y: -0.05 - t * 0.78,
        z: -0.04,
        color: "#34d399",
        phase: t,
      });
    } else {
      const t = (u - 0.55) / 0.45;
      const side = i % 2 === 0 ? 1 : -1;
      const lt = t * Math.PI;
      out.push({
        x: side * Math.sin(lt) * 0.24,
        y: -0.45 + (t - 0.5) * 0.16,
        z: 0.04,
        color: "#10b981",
        phase: t,
      });
    }
  }

  return padOrTrimTargets(out, count);
}

// 9. MOON
function generateMoon(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [crescentC, glowC, starsC] = allocateCounts([0.62, 0.22, 0.16], count);
  const out: DroneTarget[] = [];

  // Crescent via rejection sampling between outer circle and shifted inner cutout
  let placed = 0;
  let guard = 0;
  while (placed < crescentC && guard < crescentC * 25) {
    guard++;
    const x = (rand() * 2 - 1) * 0.85;
    const y = (rand() * 2 - 1) * 0.85;
    const dOuter = Math.hypot(x + 0.1, y);
    const dInner = Math.hypot(x - 0.24, y - 0.14);
    if (dOuter <= 0.76 && dInner >= 0.58) {
      out.push({
        x,
        y,
        z: (0.76 - dOuter) * 0.3 * (rand() > 0.5 ? 1 : -1),
        color: dOuter > 0.65 ? "#e0f2fe" : "#93c5fd",
        phase: placed * 0.1,
      });
      placed++;
    }
  }

  // Crisp outer crescent arc
  for (let i = 0; i < glowC; i++) {
    const a = (i / Math.max(1, glowC)) * Math.PI * 1.45 + Math.PI * 0.45;
    out.push({
      x: -0.1 + Math.cos(a) * 0.76,
      y: Math.sin(a) * 0.76,
      z: 0,
      color: "#fef08a",
      phase: a,
    });
  }

  // Twinkling companion stars
  const starPositions = [
    { x: 0.45, y: 0.45, s: 0.11 },
    { x: 0.62, y: -0.1, s: 0.08 },
    { x: 0.25, y: -0.52, s: 0.07 },
    { x: -0.65, y: 0.55, s: 0.07 },
  ];
  for (let i = 0; i < starsC; i++) {
    const sp = starPositions[i % starPositions.length];
    const arm = i % 4;
    const r = rand() * sp.s;
    const a = (arm * Math.PI) / 2;
    out.push({
      x: sp.x + Math.cos(a) * r,
      y: sp.y + Math.sin(a) * r,
      z: 0.15,
      color: "#fef08a",
      phase: i,
    });
  }

  return padOrTrimTargets(out, count);
}

// 10. EARTH (3D Fibonacci Sphere with continents & orbital ring)
function generateEarth(count: number): DroneTarget[] {
  const [sphereC, ringC] = allocateCounts([0.85, 0.15], count);
  const out: DroneTarget[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < sphereC; i++) {
    const y = 1 - (i / Math.max(1, sphereC - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;

    // Procedural continent pattern
    const landScore =
      Math.sin(x * 3.8 + z * 2.1) * Math.cos(y * 3.4 - x * 1.6) +
      0.45 * Math.sin(z * 5.2 - y * 2.7);
    let color = "#0284c7"; // Deep ocean
    if (Math.abs(y) > 0.84) {
      color = "#f8fafc"; // Polar ice cap
    } else if (landScore > 0.18) {
      color = landScore > 0.48 ? "#22c55e" : "#34d399"; // Continents
    } else if (landScore > 0.08) {
      color = "#38bdf8"; // Shallow coastal water
    }

    out.push({
      x: x * 0.72,
      y: y * 0.72,
      z: z * 0.72,
      color,
      phase: theta,
    });
  }

  // Atmospheric satellite orbital ring
  for (let i = 0; i < ringC; i++) {
    const a = (i / Math.max(1, ringC)) * Math.PI * 2;
    const rx = Math.cos(a) * 0.96;
    const rz = Math.sin(a) * 0.96;
    out.push({
      x: rx,
      y: Math.sin(a) * 0.25,
      z: rz,
      color: "#00f0ff",
      phase: a,
    });
  }

  return padOrTrimTargets(out, count);
}

// 11. TREE
function generateTree(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [canopyC, trunkC, ornamentC, starTopC] = allocateCounts(
    [0.64, 0.14, 0.16, 0.06],
    count
  );
  const out: DroneTarget[] = [];

  // 3D Conical Pine Tiers
  for (let i = 0; i < canopyC; i++) {
    const tier = i % 3; // 0 bottom, 1 mid, 2 top
    const t = rand();
    const baseY = -0.45 + tier * 0.34;
    const tierH = 0.48 - tier * 0.05;
    const maxR = (0.62 - tier * 0.15) * (1 - t * 0.85);
    const angle = rand() * Math.PI * 2;
    const r = maxR * (0.55 + rand() * 0.45);
    out.push({
      x: Math.cos(angle) * r,
      y: baseY + t * tierH,
      z: Math.sin(angle) * r,
      color: t > 0.7 ? "#34d399" : "#10b981",
      phase: angle,
    });
  }

  // Trunk
  for (let i = 0; i < trunkC; i++) {
    const t = i / Math.max(1, trunkC);
    const angle = i * 2.39996;
    const r = 0.085;
    out.push({
      x: Math.cos(angle) * r,
      y: -0.82 + t * 0.38,
      z: Math.sin(angle) * r,
      color: "#d97706",
      phase: t,
    });
  }

  // Spiral glowing garland/ornaments
  for (let i = 0; i < ornamentC; i++) {
    const t = i / Math.max(1, ornamentC);
    const angle = t * Math.PI * 10;
    const r = (1 - t) * 0.56 + 0.06;
    out.push({
      x: Math.cos(angle) * r,
      y: -0.42 + t * 1.12,
      z: Math.sin(angle) * r,
      color: i % 3 === 0 ? "#ff2e93" : i % 3 === 1 ? "#fde047" : "#00f0ff",
      phase: angle,
    });
  }

  // Topper star
  for (let i = 0; i < starTopC; i++) {
    const a = (i / Math.max(1, starTopC)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.1 : 0.04;
    out.push({
      x: Math.cos(a) * r,
      y: 0.82 + Math.sin(a) * r,
      z: 0,
      color: "#fef08a",
      phase: a,
    });
  }

  return padOrTrimTargets(out, count);
}

// 12. HOUSE
function generateHouse(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [wallsC, roofC, windowC, doorC] = allocateCounts(
    [0.36, 0.36, 0.16, 0.12],
    count
  );
  const out: DroneTarget[] = [];

  // 3D Box edges + faces for walls
  const w = 0.55;
  const hTop = 0.1;
  const hBot = -0.58;
  const d = 0.42;

  for (let i = 0; i < wallsC; i++) {
    const face = i % 4;
    const u = (rand() * 2 - 1);
    const v = rand();
    const y = hBot + v * (hTop - hBot);
    if (face === 0) out.push({ x: u * w, y, z: d, color: "#38bdf8" });
    else if (face === 1) out.push({ x: u * w, y, z: -d, color: "#0284c7" });
    else if (face === 2) out.push({ x: w, y, z: u * d, color: "#0ea5e9" });
    else out.push({ x: -w, y, z: u * d, color: "#0ea5e9" });
  }

  // Pitched roof (triangular prism)
  for (let i = 0; i < roofC; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const t = rand(); // 0 ridge to 1 eave
    const z = (rand() * 2 - 1) * (d + 0.06);
    out.push({
      x: side * t * (w + 0.12),
      y: 0.65 - t * (0.65 - hTop),
      z,
      color: t < 0.25 ? "#f472b6" : "#ec4899",
      phase: t,
    });
  }

  // Warm glowing front windows
  for (let i = 0; i < windowC; i++) {
    const isLeft = i % 2 === 0;
    const wx = (isLeft ? -0.32 : 0.32) + (rand() - 0.5) * 0.18;
    const wy = -0.15 + (rand() - 0.5) * 0.2;
    out.push({
      x: wx,
      y: wy,
      z: d + 0.02,
      color: "#fde047",
      phase: i,
    });
  }

  // Front door + chimney
  for (let i = 0; i < doorC; i++) {
    if (i < doorC * 0.65) {
      out.push({
        x: (rand() - 0.5) * 0.18,
        y: hBot + rand() * 0.36,
        z: d + 0.02,
        color: "#fb923c",
        phase: i,
      });
    } else {
      // Chimney & rising star smoke
      const t = rand();
      out.push({
        x: 0.32 + Math.sin(t * 5) * 0.04,
        y: 0.42 + t * 0.4,
        z: -0.15,
        color: t > 0.45 ? "#e2e8f0" : "#f472b6",
        phase: t,
      });
    }
  }

  return padOrTrimTargets(out, count);
}

// 13. CAR
function generateCar(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [bodyC, cabinC, wheelC, lightC] = allocateCounts(
    [0.44, 0.26, 0.2, 0.1],
    count
  );
  const out: DroneTarget[] = [];

  // Sleek cyber-coupe silhouette extruded in Z
  const profile: { x: number; y: number }[] = [
    { x: -0.88, y: -0.18 },
    { x: -0.84, y: 0.04 },
    { x: -0.46, y: 0.1 },
    { x: -0.18, y: 0.34 },
    { x: 0.24, y: 0.34 },
    { x: 0.55, y: 0.1 },
    { x: 0.88, y: 0.0 },
    { x: 0.88, y: -0.18 },
  ];

  const halfBody = Math.floor(bodyC / 2);
  out.push(
    ...samplePolyline(
      profile.map((p) => ({ ...p, z: 0.26 })),
      halfBody,
      "#38bdf8",
      true
    )
  );
  out.push(
    ...samplePolyline(
      profile.map((p) => ({ ...p, z: -0.26 })),
      bodyC - halfBody,
      "#38bdf8",
      true
    )
  );

  // Roof & crossbars
  for (let i = 0; i < cabinC; i++) {
    const p = profile[Math.floor((i / Math.max(1, cabinC)) * profile.length)];
    const z = (rand() * 2 - 1) * 0.26;
    out.push({
      x: p.x + (rand() - 0.5) * 0.1,
      y: p.y,
      z,
      color: p.y > 0.15 ? "#a855f7" : "#60a5fa",
      phase: i,
    });
  }

  // 4 glowing wheels
  const wheelPositions = [
    { x: -0.52, y: -0.22, z: 0.28 },
    { x: 0.52, y: -0.22, z: 0.28 },
    { x: -0.52, y: -0.22, z: -0.28 },
    { x: 0.52, y: -0.22, z: -0.28 },
  ];
  for (let i = 0; i < wheelC; i++) {
    const wp = wheelPositions[i % 4];
    const a = (i / Math.max(1, wheelC)) * Math.PI * 8;
    const r = i % 3 === 0 ? 0.08 : 0.16;
    out.push({
      x: wp.x + Math.cos(a) * r,
      y: wp.y + Math.sin(a) * r,
      z: wp.z,
      color: "#00f0ff",
      phase: a,
    });
  }

  // Headlights & taillights
  for (let i = 0; i < lightC; i++) {
    const front = i % 2 === 0;
    const side = i % 4 < 2 ? 0.2 : -0.2;
    out.push({
      x: front ? 0.89 : -0.89,
      y: -0.06 + (rand() - 0.5) * 0.05,
      z: side,
      color: front ? "#f8fafc" : "#ff2e93",
      phase: i,
    });
  }

  return padOrTrimTargets(out, count);
}

// 14. AIRPLANE
function generateAirplane(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const [fuseC, wingC, tailC, beaconC] = allocateCounts(
    [0.36, 0.4, 0.16, 0.08],
    count
  );
  const out: DroneTarget[] = [];

  // Fuselage along Z/X rotated diagonally so it looks sleek from default view
  for (let i = 0; i < fuseC; i++) {
    const t = i / Math.max(1, fuseC); // 0 tail to 1 nose
    const z = (t - 0.5) * 1.6;
    const taper = Math.sin(Math.pow(t, 0.7) * Math.PI);
    const r = 0.11 * taper + 0.01;
    const a = i * 2.39996;
    out.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      z,
      color: "#e2e8f0",
      phase: t * 6,
    });
  }

  // Swept wings
  for (let i = 0; i < wingC; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const span = rand(); // 0 root to 1 tip
    const chord = (rand() - 0.5) * (0.28 * (1 - span * 0.65));
    out.push({
      x: side * (0.08 + span * 0.82),
      y: -0.02 + span * 0.04,
      z: 0.15 - span * 0.38 + chord,
      color: span > 0.75 ? "#38bdf8" : "#60a5fa",
      phase: span * 4,
    });
  }

  // Tail fin & horizontal stabilizers
  for (let i = 0; i < tailC; i++) {
    if (i < tailC * 0.55) {
      // Vertical stabilizer
      const u = rand();
      const v = rand() * (1 - u * 0.6);
      out.push({
        x: 0,
        y: 0.06 + u * 0.34,
        z: -0.62 - u * 0.18 + v * 0.2,
        color: "#38bdf8",
        phase: u,
      });
    } else {
      const side = i % 2 === 0 ? 1 : -1;
      const span = rand();
      out.push({
        x: side * span * 0.34,
        y: 0.03,
        z: -0.65 - span * 0.12,
        color: "#818cf8",
        phase: span,
      });
    }
  }

  // Wingtip navigation beacons
  for (let i = 0; i < beaconC; i++) {
    const isRight = i % 2 === 0;
    out.push({
      x: isRight ? 0.91 : -0.91,
      y: 0.03,
      z: -0.23,
      color: isRight ? "#34d399" : "#ff2e93",
      phase: i,
    });
  }

  return padOrTrimTargets(out, count);
}

// 15. CUSTOM TEXT (Canvas pixel sampling)
function generateText(
  text: string,
  count: number,
  seed: number
): DroneTarget[] {
  const cleanText = (text || "SKYSKETCH").trim().slice(0, 28) || "SKYSKETCH";

  if (typeof document === "undefined") {
    // SSR safe deterministic placeholder grid
    return generateCircle(count);
  }

  const canvas = document.createElement("canvas");
  const w = 720;
  const h = 240;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return generateCircle(count);

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const lines = cleanText.split(/\n|\\n/).slice(0, 2);
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const fontSize = Math.min(
    lines.length > 1 ? 82 : 120,
    Math.floor((w * 0.86) / (longest * 0.62))
  );
  ctx.font = `900 ${Math.max(28, fontSize)}px Inter, system-ui, -apple-system, sans-serif`;

  if (lines.length === 1) {
    ctx.fillText(lines[0], w / 2, h / 2);
  } else {
    ctx.fillText(lines[0], w / 2, h * 0.34);
    ctx.fillText(lines[1], w / 2, h * 0.68);
  }

  const img = ctx.getImageData(0, 0, w, h).data;
  const coords: { x: number; y: number }[] = [];
  const step = 2;

  for (let py = 0; py < h; py += step) {
    for (let px = 0; px < w; px += step) {
      const alpha = img[(py * w + px) * 4 + 3];
      if (alpha > 110) {
        coords.push({
          x: (px / w - 0.5) * 2.0,
          y: -(py / h - 0.5) * (2.0 * (h / w)),
        });
      }
    }
  }

  if (coords.length === 0) return generateCircle(count);

  // Normalize bounds so text fills nicely
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const c of coords) {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const span = Math.max(maxX - minX, maxY - minY, 0.2);
  const scale = 1.75 / span;

  const rand = mulberry32(seed);
  // Shuffle deterministically so any drone count evenly covers all letters
  for (let i = coords.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = coords[i];
    coords[i] = coords[j];
    coords[j] = tmp;
  }

  const out: DroneTarget[] = [];
  for (let i = 0; i < count; i++) {
    const c = coords[i % coords.length];
    const nx = (c.x - cx) * scale;
    const ny = (c.y - cy) * scale;
    const tColor = (nx + 1) / 2;
    out.push({
      x: nx,
      y: ny,
      z: (rand() - 0.5) * 0.06,
      color: tColor < 0.35 ? "#00f0ff" : tColor < 0.7 ? "#818cf8" : "#f472b6",
      phase: nx * 3,
    });
  }
  return out;
}

// 16. CUSTOM LOGO (Presets + Uploaded Image Points)
function generateLogo(
  preset: LogoPresetId = "skysketch",
  count: number,
  seed: number,
  customLogoPoints?: { x: number; y: number; color: string }[]
): DroneTarget[] {
  const rand = mulberry32(seed);

  if (customLogoPoints && customLogoPoints.length > 0) {
    const pts = [...customLogoPoints];
    for (let i = pts.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = pts[i];
      pts[i] = pts[j];
      pts[j] = tmp;
    }
    return Array.from({ length: count }, (_, i) => {
      const p = pts[i % pts.length];
      return {
        x: p.x,
        y: p.y,
        z: (rand() - 0.5) * 0.05,
        color: p.color,
        phase: i * 0.05,
      };
    });
  }

  const out: DroneTarget[] = [];
  if (preset === "infinity") {
    for (let i = 0; i < count; i++) {
      const t = (i / Math.max(1, count)) * Math.PI * 2;
      const denom = 1 + Math.pow(Math.sin(t), 2);
      const x = (Math.cos(t) * 0.9) / denom;
      const y = (Math.sin(t) * Math.cos(t) * 0.9) / denom;
      const z = Math.sin(t) * 0.15;
      out.push({
        x,
        y,
        z,
        color: i % 2 === 0 ? "#00f0ff" : "#a855f7",
        phase: t,
      });
    }
    return out;
  }

  if (preset === "crown") {
    const crownPts = [
      { x: -0.75, y: -0.35, z: 0 },
      { x: -0.82, y: 0.35, z: 0.08 },
      { x: -0.4, y: -0.05, z: 0 },
      { x: 0, y: 0.52, z: 0.14 },
      { x: 0.4, y: -0.05, z: 0 },
      { x: 0.82, y: 0.35, z: 0.08 },
      { x: 0.75, y: -0.35, z: 0 },
    ];
    const [lineC, jewelC] = allocateCounts([0.82, 0.18], count);
    out.push(...samplePolyline(crownPts, lineC, "#fbbf24", true));
    const tips = [
      { x: -0.82, y: 0.42 },
      { x: 0, y: 0.6 },
      { x: 0.82, y: 0.42 },
    ];
    for (let i = 0; i < jewelC; i++) {
      const tp = tips[i % 3];
      const a = (i / Math.max(1, jewelC)) * Math.PI * 6;
      out.push({
        x: tp.x + Math.cos(a) * 0.05,
        y: tp.y + Math.sin(a) * 0.05,
        z: 0.14,
        color: i % 3 === 1 ? "#ff2e93" : "#00f0ff",
        phase: a,
      });
    }
    return padOrTrimTargets(out, count);
  }

  if (preset === "lotus") {
    for (let i = 0; i < count; i++) {
      const petal = i % 5;
      const baseAngle = ((petal - 2) * Math.PI) / 9 + Math.PI / 2;
      const t = (i / Math.max(1, count)) * Math.PI * 2;
      const lx = Math.sin(t) * 0.22;
      const ly = (1 - Math.cos(t)) * 0.42;
      const rx = lx * Math.cos(baseAngle - Math.PI / 2) - ly * Math.sin(baseAngle - Math.PI / 2);
      const ry = lx * Math.sin(baseAngle - Math.PI / 2) + ly * Math.cos(baseAngle - Math.PI / 2);
      out.push({
        x: rx,
        y: ry - 0.35,
        z: Math.abs(petal - 2) * 0.07,
        color: petal === 2 ? "#f472b6" : "#a855f7",
        phase: t,
      });
    }
    return out;
  }

  if (preset === "phoenix") {
    // Stylized symmetrical phoenix emblem
    const half = Math.floor(count / 2);
    for (let i = 0; i < count; i++) {
      const side = i < half ? 1 : -1;
      const u = (i % half) / Math.max(1, half);
      const wingY = Math.sin(u * Math.PI * 1.4) * 0.55 + u * 0.25 - 0.2;
      const wingX = side * (0.06 + u * 0.85);
      out.push({
        x: wingX,
        y: wingY + Math.sin(u * 18) * 0.06,
        z: u * 0.2,
        color: u > 0.65 ? "#fbbf24" : u > 0.3 ? "#fb7185" : "#ff2e93",
        phase: u * 8,
      });
    }
    return out;
  }

  // Default "skysketch" emblem: hexagon crest + glowing star wing
  const hex: { x: number; y: number; z: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    hex.push({ x: Math.cos(a) * 0.82, y: Math.sin(a) * 0.82, z: 0 });
  }
  const [hexC, wingC, coreC] = allocateCounts([0.45, 0.35, 0.2], count);
  out.push(...samplePolyline(hex, hexC, "#00f0ff", true));
  for (let i = 0; i < wingC; i++) {
    const t = (i / Math.max(1, wingC)) * Math.PI * 2;
    out.push({
      x: Math.cos(t) * 0.45,
      y: Math.sin(t) * 0.45,
      z: Math.sin(t * 3) * 0.16,
      color: "#a855f7",
      phase: t,
    });
  }
  for (let i = 0; i < coreC; i++) {
    const a = (i / Math.max(1, coreC)) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.24 : 0.09;
    out.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      z: 0.18,
      color: "#f472b6",
      phase: a,
    });
  }
  return padOrTrimTargets(out, count);
}

// 17. CUSTOM DRAWING
function generateCustomDraw(
  strokes: StrokePath[] | undefined,
  count: number
): DroneTarget[] {
  if (!strokes || strokes.length === 0) {
    return generateCircle(count);
  }

  const validStrokes = strokes.filter((s) => s.points.length > 0);
  if (validStrokes.length === 0) return generateCircle(count);

  const weights = validStrokes.map((s) => {
    if (s.points.length === 1) return 0.1;
    let len = 0;
    for (let i = 1; i < s.points.length; i++) {
      len += Math.hypot(
        s.points[i].x - s.points[i - 1].x,
        s.points[i].y - s.points[i - 1].y
      );
    }
    return Math.max(0.05, len);
  });

  const counts = allocateCounts(weights, count);
  const out: DroneTarget[] = [];

  validStrokes.forEach((stroke, idx) => {
    const sampled = samplePolyline(
      stroke.points.map((p, pi) => ({
        x: p.x,
        y: p.y,
        z: Math.sin(pi * 0.25) * 0.03,
      })),
      counts[idx],
      stroke.color || "#00f0ff",
      false
    );
    out.push(...sampled);
  });

  return padOrTrimTargets(out, count);
}

// 18. MANUAL DRONES
function generateManual(
  manualDrones: ManualDrone[] | undefined,
  count: number
): DroneTarget[] {
  if (!manualDrones || manualDrones.length === 0) {
    return generateCircle(count);
  }
  return Array.from({ length: count }, (_, i) => {
    const d = manualDrones[i % manualDrones.length];
    return {
      x: d.x,
      y: d.y,
      z: d.z,
      color: d.color,
      phase: i * 0.15,
    };
  });
}

// 19. FIREWORKS FINALE
function generateFireworks(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const centers = [
    { x: 0, y: 0.25, z: 0, r: 0.72, c1: "#ff2e93", c2: "#fde047" },
    { x: -0.58, y: 0.05, z: 0.2, r: 0.48, c1: "#00f0ff", c2: "#818cf8" },
    { x: 0.58, y: 0.08, z: -0.2, r: 0.48, c1: "#a855f7", c2: "#34d399" },
  ];

  const counts = allocateCounts([0.46, 0.27, 0.27], count);
  const out: DroneTarget[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  centers.forEach((burst, bi) => {
    const c = counts[bi];
    const rays = 26;
    for (let i = 0; i < c; i++) {
      const rayIdx = i % rays;
      const yDir = 1 - (rayIdx / Math.max(1, rays - 1)) * 2;
      const rPlane = Math.sqrt(Math.max(0, 1 - yDir * yDir));
      const theta = goldenAngle * rayIdx + bi;
      const dx = Math.cos(theta) * rPlane;
      const dz = Math.sin(theta) * rPlane;
      const dist = (0.2 + rand() * 0.85) * burst.r;
      // Slight willow gravity droop on outer sparks
      const droop = Math.pow(dist / burst.r, 2) * 0.16;

      out.push({
        x: burst.x + dx * dist,
        y: burst.y + yDir * dist - droop,
        z: burst.z + dz * dist,
        color: dist > burst.r * 0.6 ? burst.c1 : burst.c2,
        phase: dist * 6,
      });
    }
  });

  return padOrTrimTargets(out, count);
}

// 20. RANDOM SCULPTURE (3D Torus Knots, Rose Spirals, Galaxies)
function generateRandomSculpture(count: number, seed: number): DroneTarget[] {
  const rand = mulberry32(seed);
  const variant = Math.floor(rand() * 4);
  const out: DroneTarget[] = [];
  const palettes = [
    ["#00f0ff", "#a855f7", "#ff2e93"],
    ["#fde047", "#fb7185", "#38bdf8"],
    ["#34d399", "#00f0ff", "#818cf8"],
    ["#f472b6", "#c084fc", "#22d3ee"],
  ];
  const pal = palettes[Math.floor(rand() * palettes.length)];

  if (variant === 0) {
    // 3D Torus Knot (p, q)
    const p = 2 + Math.floor(rand() * 3);
    const q = p + 1 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const t = (i / Math.max(1, count)) * Math.PI * 2;
      const r = 0.55 + 0.24 * Math.cos(q * t);
      out.push({
        x: r * Math.cos(p * t),
        y: r * Math.sin(p * t),
        z: 0.28 * Math.sin(q * t),
        color: pal[i % pal.length],
        phase: t * 2,
      });
    }
  } else if (variant === 1) {
    // Spiral Galaxy
    const arms = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const arm = i % arms;
      const t = Math.pow(rand(), 0.75);
      const angle = t * Math.PI * 3.5 + (arm * Math.PI * 2) / arms;
      const spread = (rand() - 0.5) * 0.14 * (1 - t * 0.4);
      out.push({
        x: Math.cos(angle) * t * 0.92 + spread,
        y: Math.sin(angle) * t * 0.92 + spread,
        z: (rand() - 0.5) * 0.18 * (1 - t * 0.7),
        color: t < 0.25 ? pal[0] : t < 0.65 ? pal[1] : pal[2],
        phase: angle,
      });
    }
  } else if (variant === 2) {
    // 3D Lissajous Ribbon
    const fx = 2 + Math.floor(rand() * 3);
    const fy = 3 + Math.floor(rand() * 3);
    const fz = 1 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i++) {
      const t = (i / Math.max(1, count)) * Math.PI * 2;
      out.push({
        x: Math.sin(fx * t) * 0.85,
        y: Math.sin(fy * t + 0.7) * 0.8,
        z: Math.sin(fz * t + 1.4) * 0.45,
        color: pal[Math.floor((i / count) * 3) % pal.length],
        phase: t,
      });
    }
  } else {
    // Blooming 3D Lotus Mandalas
    const petals = 5 + Math.floor(rand() * 5);
    for (let i = 0; i < count; i++) {
      const t = (i / Math.max(1, count)) * Math.PI * 2;
      const r = 0.35 + 0.52 * Math.sin(petals * t);
      out.push({
        x: Math.cos(t) * r,
        y: Math.sin(t) * r,
        z: Math.cos(petals * t) * 0.26,
        color: pal[i % pal.length],
        phase: t,
      });
    }
  }
  return out;
}

export interface FormationGenerationOptions {
  formationId: FormationId;
  droneCount: number;
  customText?: string;
  logoPreset?: LogoPresetId;
  customLogoPoints?: { x: number; y: number; color: string }[];
  drawnStrokes?: StrokePath[];
  manualDrones?: ManualDrone[];
  seed?: number;
}

export function generateFormation(
  options: FormationGenerationOptions
): DroneTarget[] {
  const {
    formationId,
    droneCount,
    customText,
    logoPreset = "skysketch",
    customLogoPoints,
    drawnStrokes,
    manualDrones,
    seed = 42,
  } = options;
  const count = Math.max(10, Math.min(5000, Math.round(droneCount)));

  switch (formationId) {
    case "heart":
      return generateHeart(count, seed);
    case "star":
      return generateStar(count, seed);
    case "circle":
      return generateCircle(count);
    case "butterfly":
      return generateButterfly(count, seed);
    case "dragon":
      return generateDragon(count, seed);
    case "rocket":
      return generateRocket(count, seed);
    case "smiley":
      return generateSmiley(count);
    case "flower":
      return generateFlower(count, seed);
    case "moon":
      return generateMoon(count, seed);
    case "earth":
      return generateEarth(count);
    case "tree":
      return generateTree(count, seed);
    case "house":
      return generateHouse(count, seed);
    case "car":
      return generateCar(count, seed);
    case "airplane":
      return generateAirplane(count, seed);
    case "text":
      return generateText(customText || "SKYSKETCH", count, seed);
    case "logo":
      return generateLogo(logoPreset, count, seed, customLogoPoints);
    case "custom-draw":
      return generateCustomDraw(drawnStrokes, count);
    case "manual":
      return generateManual(manualDrones, count);
    case "fireworks":
      return generateFireworks(count, seed);
    case "random":
      return generateRandomSculpture(count, seed);
    default:
      return generateCircle(count);
  }
}

export async function sampleImageFileToDronePoints(
  file: File
): Promise<{ x: number; y: number; color: string }[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 120;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        ctx.clearRect(0, 0, size, size);
        const scale = Math.min(size / img.width, size / img.height) * 0.88;
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);

        const data = ctx.getImageData(0, 0, size, size).data;
        const pts: { x: number; y: number; color: string }[] = [];

        for (let py = 0; py < size; py += 2) {
          for (let px = 0; px < size; px += 2) {
            const idx = (py * size + px) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const a = data[idx + 3];
            const lum = r * 0.299 + g * 0.587 + b * 0.114;
            // Ignore transparent or near-white/near-black solid backdrop if opaque
            if (a > 90 && (lum > 35 || a < 250)) {
              const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b)
                .toString(16)
                .slice(1)}`;
              pts.push({
                x: (px / size - 0.5) * 1.75,
                y: -(py / size - 0.5) * 1.75,
                color: lum < 45 ? "#00f0ff" : hex,
              });
            }
          }
        }
        resolve(pts);
      };
      img.onerror = () => reject(new Error("Could not decode image"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}
