"use client";

import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  DroneTarget,
  EditorTool,
  ManualDrone,
  StrokePath,
  StrokePoint,
  ViewMode,
} from "@/types/drone";
import { ShowSettings, TimelineKeyframe } from "@/types/project";
import {
  computeKeyframeTargets,
  evaluateTimelineFrame,
  resolveDroneRgb,
} from "@/lib/drone-engine";

const MAX_DRONES = 5000;

export interface DroneCanvasHandle {
  getCanvasElement: () => HTMLCanvasElement | null;
  resetCamera: () => void;
  zoomBy: (factor: number) => void;
  getCurrentSnapshot: () => DroneTarget[];
}

interface DroneCanvasProps {
  settings: ShowSettings;
  keyframes: TimelineKeyframe[];
  activeKeyframeIndex: number;
  isPlaying: boolean;
  playheadTime: number;
  viewMode: ViewMode;
  activeTool: EditorTool;
  drawColor: string;
  onAddStroke: (stroke: StrokePath) => void;
  onPlaceManualDrone: (drone: ManualDrone) => void;
  onEraseNearPoint: (x: number, y: number) => void;
}

function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.18, "rgba(255, 255, 255, 0.85)");
  grad.addColorStop(0.45, "rgba(255, 255, 255, 0.25)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const DroneCanvas = forwardRef<DroneCanvasHandle, DroneCanvasProps>(
  function DroneCanvas(
    {
      settings,
      keyframes,
      activeKeyframeIndex,
      isPlaying,
      playheadTime,
      viewMode,
      activeTool,
      drawColor,
      onAddStroke,
      onPlaceManualDrone,
      onEraseNearPoint,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const gridRef = useRef<THREE.GridHelper | null>(null);
    const skylineGroupRef = useRef<THREE.Group | null>(null);
    const starPointsRef = useRef<THREE.Points | null>(null);

    // Live simulation buffers
    const posX = useRef(new Float32Array(MAX_DRONES));
    const posY = useRef(new Float32Array(MAX_DRONES));
    const posZ = useRef(new Float32Array(MAX_DRONES));
    const colR = useRef(new Float32Array(MAX_DRONES));
    const colG = useRef(new Float32Array(MAX_DRONES));
    const colB = useRef(new Float32Array(MAX_DRONES));

    // Precompute targets for every keyframe so timeline scrubbing/playing is instant
    const keyframeTargets = useMemo(() => {
      return keyframes.map((kf) =>
        computeKeyframeTargets(kf, settings.droneCount)
      );
    }, [keyframes, settings.droneCount]);

    // Store latest reactive props in refs for the 60fps RAF loop
    const stateRef = useRef({
      settings,
      keyframes,
      keyframeTargets,
      activeKeyframeIndex,
      isPlaying,
      playheadTime,
      viewMode,
    });
    stateRef.current = {
      settings,
      keyframes,
      keyframeTargets,
      activeKeyframeIndex,
      isPlaying,
      playheadTime,
      viewMode,
    };

    // Interactive drawing state
    const [liveStroke, setLiveStroke] = useState<StrokePoint[]>([]);
    const isPointerDownRef = useRef(false);
    const activeStrokeRef = useRef<StrokePoint[]>([]);

    useImperativeHandle(ref, () => ({
      getCanvasElement: () => webglCanvasRef.current,
      resetCamera: () => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        if (stateRef.current.viewMode === "2d") {
          cam.position.set(0, 0, 4.1);
          ctrl.target.set(0, 0, 0);
        } else {
          cam.position.set(0.35, 0.45, 3.85);
          ctrl.target.set(0, 0, 0);
        }
        ctrl.update();
      },
      zoomBy: (factor: number) => {
        const cam = cameraRef.current;
        const ctrl = controlsRef.current;
        if (!cam || !ctrl) return;
        const dir = cam.position.clone().sub(ctrl.target);
        const newLen = Math.max(1.2, Math.min(12, dir.length() * factor));
        dir.setLength(newLen);
        cam.position.copy(ctrl.target).add(dir);
        ctrl.update();
      },
      getCurrentSnapshot: () => {
        const count = stateRef.current.settings.droneCount;
        const out: DroneTarget[] = [];
        for (let i = 0; i < count; i++) {
          const r = Math.round(Math.min(255, Math.max(0, colR.current[i])));
          const g = Math.round(Math.min(255, Math.max(0, colG.current[i])));
          const b = Math.round(Math.min(255, Math.max(0, colB.current[i])));
          const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b)
            .toString(16)
            .slice(1)}`;
          out.push({
            x: posX.current[i],
            y: posY.current[i],
            z: posZ.current[i],
            color: hex,
          });
        }
        return out;
      },
    }));

    // Initialize Three.js WebGL Engine once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#04060e");
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
      camera.position.set(0.35, 0.45, 3.85);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      container.appendChild(renderer.domElement);
      webglCanvasRef.current = renderer.domElement;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.07;
      controls.minDistance = 1.2;
      controls.maxDistance = 12;
      controls.autoRotateSpeed = 0.9;
      controlsRef.current = controls;

      // 1. Background 3D Starfield
      const STAR_COUNT = 1600;
      const starPos = new Float32Array(STAR_COUNT * 3);
      const starCols = new Float32Array(STAR_COUNT * 3);
      for (let i = 0; i < STAR_COUNT; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 24 + Math.random() * 28;
        starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) * 0.85 - 2;
        starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

        const tint = Math.random();
        if (tint < 0.7) {
          starCols[i * 3] = 0.82;
          starCols[i * 3 + 1] = 0.9;
          starCols[i * 3 + 2] = 1.0;
        } else if (tint < 0.85) {
          starCols[i * 3] = 0.5;
          starCols[i * 3 + 1] = 0.9;
          starCols[i * 3 + 2] = 1.0;
        } else {
          starCols[i * 3] = 0.95;
          starCols[i * 3 + 1] = 0.68;
          starCols[i * 3 + 2] = 1.0;
        }
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
      starGeo.setAttribute("color", new THREE.BufferAttribute(starCols, 3));
      const glowTex = createGlowTexture();
      const starMat = new THREE.PointsMaterial({
        size: 0.22,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const starPoints = new THREE.Points(starGeo, starMat);
      scene.add(starPoints);
      starPointsRef.current = starPoints;

      // 2. Reference Ground Grid
      const grid = new THREE.GridHelper(9, 24, 0x1e3a5f, 0x0f1d36);
      grid.position.y = -1.38;
      (grid.material as THREE.Material).transparent = true;
      (grid.material as THREE.Material).opacity = 0.45;
      scene.add(grid);
      gridRef.current = grid;

      // 3. Optional City Skyline Horizon Group
      const skyline = new THREE.Group();
      skyline.position.y = -1.38;
      const bldgMat = new THREE.MeshBasicMaterial({
        color: 0x070d1d,
        transparent: true,
        opacity: 0.92,
      });
      const winMat = new THREE.MeshBasicMaterial({
        color: 0x1d4ed8,
        transparent: true,
        opacity: 0.35,
      });
      for (let i = -14; i <= 14; i++) {
        const w = 0.22 + ((Math.abs(i * 7) % 5) * 0.05);
        const h = 0.18 + ((Math.abs(i * 13 + 3) % 7) * 0.09);
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.25), bldgMat);
        box.position.set(i * 0.36, h / 2, -4.5 - (Math.abs(i) % 3) * 0.3);
        skyline.add(box);
        if (i % 2 === 0) {
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(w * 0.7, 0.02, 0.26),
            winMat
          );
          strip.position.set(box.position.x, h * 0.85, box.position.z);
          skyline.add(strip);
        }
      }
      skyline.visible = false;
      scene.add(skyline);
      skylineGroupRef.current = skyline;

      // 4. Instanced Drone Core Spheres (up to 5,000)
      const coreGeo = new THREE.IcosahedronGeometry(0.015, 1);
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const coreInstanced = new THREE.InstancedMesh(
        coreGeo,
        coreMat,
        MAX_DRONES
      );
      coreInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      coreInstanced.frustumCulled = false;

      // Initialize instance colors
      const initColor = new THREE.Color(0x00f0ff);
      for (let i = 0; i < MAX_DRONES; i++) {
        coreInstanced.setColorAt(i, initColor);
      }
      scene.add(coreInstanced);

      // 5. Additive LED Halo Layer (Points)
      const haloPositions = new Float32Array(MAX_DRONES * 3);
      const haloColors = new Float32Array(MAX_DRONES * 3);
      const haloGeo = new THREE.BufferGeometry();
      const haloPosAttr = new THREE.BufferAttribute(haloPositions, 3);
      haloPosAttr.setUsage(THREE.DynamicDrawUsage);
      const haloColAttr = new THREE.BufferAttribute(haloColors, 3);
      haloColAttr.setUsage(THREE.DynamicDrawUsage);
      haloGeo.setAttribute("position", haloPosAttr);
      haloGeo.setAttribute("color", haloColAttr);

      const haloMat = new THREE.PointsMaterial({
        size: 0.16,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const haloPoints = new THREE.Points(haloGeo, haloMat);
      haloPoints.frustumCulled = false;
      scene.add(haloPoints);

      // Seed initial positions cleanly
      const initialTargets = stateRef.current.keyframeTargets[0] || [];
      for (let i = 0; i < MAX_DRONES; i++) {
        const src = initialTargets[i % Math.max(1, initialTargets.length)];
        if (src) {
          posX.current[i] = src.x;
          posY.current[i] = src.y;
          posZ.current[i] = src.z;
        }
        colR.current[i] = 0;
        colG.current[i] = 240;
        colB.current[i] = 255;
      }

      const dummy = new THREE.Object3D();
      const tmpColor = new THREE.Color();
      let lastNow = performance.now();
      let rafId = 0;

      const handleResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (overlayCanvasRef.current) {
          overlayCanvasRef.current.width = w;
          overlayCanvasRef.current.height = h;
        }
      };

      const ro = new ResizeObserver(handleResize);
      ro.observe(container);
      handleResize();

      const animate = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;
        const elapsed = now / 1000;

        const {
          settings: st,
          keyframes: kfs,
          keyframeTargets: kfTargets,
          activeKeyframeIndex: activeIdx,
          isPlaying: playing,
          playheadTime: playTime,
          viewMode: mode,
        } = stateRef.current;

        const count = Math.max(10, Math.min(MAX_DRONES, st.droneCount));
        const scale = st.formationScale;
        const speed = st.animationSpeed;

        // Update Environment Theme
        if (st.backgroundMode === "twilight-day") {
          scene.background = new THREE.Color("#1a3365");
          starMat.opacity = 0.14;
          if (skylineGroupRef.current) skylineGroupRef.current.visible = true;
        } else if (st.backgroundMode === "deep-cosmos") {
          scene.background = new THREE.Color("#070316");
          starMat.opacity = 0.95;
          if (skylineGroupRef.current) skylineGroupRef.current.visible = false;
        } else if (st.backgroundMode === "city-skyline") {
          scene.background = new THREE.Color("#050a18");
          starMat.opacity = 0.65;
          if (skylineGroupRef.current) skylineGroupRef.current.visible = true;
        } else {
          scene.background = new THREE.Color("#04060e");
          starMat.opacity = 0.82;
          if (skylineGroupRef.current) skylineGroupRef.current.visible = false;
        }

        if (gridRef.current) {
          gridRef.current.visible = st.showGrid && mode === "3d";
        }
        if (starPointsRef.current) {
          starPointsRef.current.rotation.y = elapsed * 0.008;
        }

        controls.autoRotate = st.autoRotate && mode === "3d";
        controls.enableRotate = mode === "3d";
        controls.update();

        // Update halo size & glow intensity
        haloMat.size = 0.13 * st.droneSize * (0.7 + st.glowIntensity * 0.4);
        haloMat.opacity = Math.min(1, 0.35 + st.glowIntensity * 0.35);

        // Determine target positions for this frame
        let fromSet = kfTargets[activeIdx] || kfTargets[0] || [];
        let toSet = fromSet;
        let transP = 1;
        let isTrans = false;
        let activeKf = kfs[activeIdx];

        if (playing && kfs.length > 0) {
          const evalFrame = evaluateTimelineFrame(kfs, playTime);
          fromSet = kfTargets[evalFrame.fromIndex] || fromSet;
          toSet = kfTargets[evalFrame.toIndex] || toSet;
          transP = evalFrame.transitionProgress;
          isTrans = evalFrame.isTransitioning;
          activeKf = kfs[evalFrame.toIndex];
        }

        const lerpAlpha = 1 - Math.exp(-speed * 6.5 * dt);
        const flatZ = mode === "2d" ? 0 : 1;

        for (let i = 0; i < count; i++) {
          const srcA = fromSet[i % Math.max(1, fromSet.length)];
          const srcB = toSet[i % Math.max(1, toSet.length)];

          if (!srcA || !srcB) continue;

          let tx: number;
          let ty: number;
          let tz: number;

          if (playing && isTrans) {
            // Smooth 3D aerial arc during transition between formations
            const arcLift = Math.sin(transP * Math.PI) * 0.22 * Math.sin(i * 0.37);
            const arcDepth = Math.sin(transP * Math.PI) * 0.18 * Math.cos(i * 0.53);
            tx = (srcA.x + (srcB.x - srcA.x) * transP) * scale;
            ty = (srcA.y + (srcB.y - srcA.y) * transP) * scale + arcLift;
            tz =
              ((srcA.z + (srcB.z - srcA.z) * transP) * scale + arcDepth) * flatZ;

            posX.current[i] += (tx - posX.current[i]) * Math.min(1, lerpAlpha * 2.2);
            posY.current[i] += (ty - posY.current[i]) * Math.min(1, lerpAlpha * 2.2);
            posZ.current[i] += (tz - posZ.current[i]) * Math.min(1, lerpAlpha * 2.2);
          } else {
            tx = srcB.x * scale;
            ty = srcB.y * scale;
            tz = srcB.z * scale * flatZ;

            posX.current[i] += (tx - posX.current[i]) * lerpAlpha;
            posY.current[i] += (ty - posY.current[i]) * lerpAlpha;
            posZ.current[i] += (tz - posZ.current[i]) * lerpAlpha;
          }

          // Subtle organic drone hover & twinkle
          const hover = st.showTrails
            ? Math.sin(elapsed * 2.4 * speed + i * 0.41) * 0.009
            : 0;
          const px = posX.current[i];
          const py = posY.current[i] + hover;
          const pz = posZ.current[i];

          // Color resolution
          const [tr, tg, tb] = resolveDroneRgb(
            srcB,
            i,
            count,
            st,
            elapsed * speed,
            activeKf?.colorModeOverride,
            activeKf?.colorOverride
          );
          colR.current[i] += (tr - colR.current[i]) * Math.min(1, lerpAlpha * 1.4);
          colG.current[i] += (tg - colG.current[i]) * Math.min(1, lerpAlpha * 1.4);
          colB.current[i] += (tb - colB.current[i]) * Math.min(1, lerpAlpha * 1.4);

          const nr = colR.current[i] / 255;
          const ng = colG.current[i] / 255;
          const nb = colB.current[i] / 255;

          dummy.position.set(px, py, pz);
          const s = st.droneSize * (0.85 + 0.15 * Math.sin(elapsed * 3 + i));
          dummy.scale.setScalar(s);
          dummy.updateMatrix();
          coreInstanced.setMatrixAt(i, dummy.matrix);

          // Slightly brighter core center
          tmpColor.setRGB(
            Math.min(1, nr * 1.15 + 0.12),
            Math.min(1, ng * 1.15 + 0.12),
            Math.min(1, nb * 1.15 + 0.12)
          );
          coreInstanced.setColorAt(i, tmpColor);

          haloPositions[i * 3] = px;
          haloPositions[i * 3 + 1] = py;
          haloPositions[i * 3 + 2] = pz;

          const glowBoost = 0.7 + st.glowIntensity * 0.35;
          haloColors[i * 3] = Math.min(1, nr * glowBoost);
          haloColors[i * 3 + 1] = Math.min(1, ng * glowBoost);
          haloColors[i * 3 + 2] = Math.min(1, nb * glowBoost);
        }

        coreInstanced.count = count;
        coreInstanced.instanceMatrix.needsUpdate = true;
        if (coreInstanced.instanceColor) {
          coreInstanced.instanceColor.needsUpdate = true;
        }

        haloGeo.setDrawRange(0, count);
        haloPosAttr.needsUpdate = true;
        haloColAttr.needsUpdate = true;

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(animate);
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        controls.dispose();
        coreGeo.dispose();
        coreMat.dispose();
        haloGeo.dispose();
        haloMat.dispose();
        starGeo.dispose();
        starMat.dispose();
        glowTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    // Snap camera straight-on when toggling into 2D mode
    useEffect(() => {
      const cam = cameraRef.current;
      const ctrl = controlsRef.current;
      if (!cam || !ctrl) return;
      if (viewMode === "2d") {
        cam.position.set(0, 0, 4.1);
        ctrl.target.set(0, 0, 0);
        ctrl.update();
      }
    }, [viewMode]);

    // Draw live freehand preview stroke onto 2D overlay canvas
    useEffect(() => {
      const overlay = overlayCanvasRef.current;
      if (!overlay) return;
      const ctx = overlay.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, overlay.width, overlay.height);
      if (liveStroke.length < 2) return;

      const cam = cameraRef.current;
      ctx.save();
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.shadowColor = drawColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();

      liveStroke.forEach((pt, idx) => {
        let sx = (pt.x * 0.4 + 0.5) * overlay.width;
        let sy = (-pt.y * 0.4 + 0.5) * overlay.height;
        if (cam) {
          const v = new THREE.Vector3(
            pt.x * settings.formationScale,
            pt.y * settings.formationScale,
            0
          );
          v.project(cam);
          sx = (v.x * 0.5 + 0.5) * overlay.width;
          sy = (-v.y * 0.5 + 0.5) * overlay.height;
        }
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.restore();
    }, [liveStroke, drawColor, settings.formationScale]);

    // Convert pointer clientX/Y into normalized world XY on Z=0 plane
    const pointerToWorldXY = (clientX: number, clientY: number): StrokePoint => {
      const overlay = overlayCanvasRef.current;
      const cam = cameraRef.current;
      if (!overlay || !cam) return { x: 0, y: 0 };

      const rect = overlay.getBoundingClientRect();
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), cam);
      const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      const hit = new THREE.Vector3();
      raycaster.ray.intersectPlane(planeZ, hit);

      const s = Math.max(0.25, settings.formationScale);
      return {
        x: Math.max(-1.6, Math.min(1.6, hit.x / s)),
        y: Math.max(-1.3, Math.min(1.3, hit.y / s)),
      };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (activeTool === "orbit") return;
      e.currentTarget.setPointerCapture(e.pointerId);
      isPointerDownRef.current = true;
      const pt = pointerToWorldXY(e.clientX, e.clientY);

      if (activeTool === "place") {
        onPlaceManualDrone({
          id: `md-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          x: pt.x,
          y: pt.y,
          z: 0,
          color: drawColor,
        });
      } else if (activeTool === "erase") {
        onEraseNearPoint(pt.x, pt.y);
      } else if (activeTool === "draw") {
        activeStrokeRef.current = [pt];
        setLiveStroke([pt]);
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isPointerDownRef.current || activeTool === "orbit") return;
      const pt = pointerToWorldXY(e.clientX, e.clientY);

      if (activeTool === "erase") {
        onEraseNearPoint(pt.x, pt.y);
      } else if (activeTool === "draw") {
        const last =
          activeStrokeRef.current[activeStrokeRef.current.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.022) {
          activeStrokeRef.current = [...activeStrokeRef.current, pt];
          setLiveStroke(activeStrokeRef.current);
        }
      }
    };

    const handlePointerUp = () => {
      if (!isPointerDownRef.current) return;
      isPointerDownRef.current = false;
      if (activeTool === "draw" && activeStrokeRef.current.length >= 2) {
        onAddStroke({
          id: `st-${Date.now()}`,
          points: activeStrokeRef.current,
          color: drawColor,
        });
      }
      activeStrokeRef.current = [];
      setLiveStroke([]);
    };

    const isInteractiveOverlay = activeTool !== "orbit";

    return (
      <div className="relative h-full w-full overflow-hidden select-none">
        <div ref={mountRef} className="h-full w-full" />

        <canvas
          ref={overlayCanvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: isInteractiveOverlay ? "none" : "auto" }}
          className={`absolute inset-0 h-full w-full ${
            isInteractiveOverlay
              ? activeTool === "erase"
                ? "cursor-cell pointer-events-auto"
                : "cursor-crosshair pointer-events-auto"
              : "pointer-events-none"
          }`}
        />
      </div>
    );
  }
);

export default DroneCanvas;
