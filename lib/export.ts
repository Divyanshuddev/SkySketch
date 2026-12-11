import { DroneTarget } from "@/types/drone";
import { SkySketchProject } from "@/types/project";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "skysketch-show"
  );
}

export function exportCanvasAsPng(
  canvas: HTMLCanvasElement | null,
  projectName: string
): boolean {
  if (!canvas) return false;
  try {
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `${sanitizeFilename(projectName)}-preview.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

export function exportCoordinatesAsJson(
  projectName: string,
  formationName: string,
  drones: DroneTarget[]
): void {
  const payload = {
    generator: "SkySketch 3D Drone Light Show Creator",
    exportedAt: new Date().toISOString(),
    projectName,
    formationName,
    droneCount: drones.length,
    coordinateSystem: "Normalized 3D (-1..1), Y-up",
    drones: drones.map((d, index) => ({
      id: index + 1,
      x: Number(d.x.toFixed(4)),
      y: Number(d.y.toFixed(4)),
      z: Number(d.z.toFixed(4)),
      color: d.color,
    })),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  triggerDownload(blob, `${sanitizeFilename(projectName)}-coordinates.json`);
}

export function exportProjectFile(project: SkySketchProject): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: "application/json",
  });
  triggerDownload(blob, `${sanitizeFilename(project.name)}.skysketch.json`);
}

export interface VideoRecorderHandle {
  stop: () => void;
}

export function startCanvasVideoRecording(
  canvas: HTMLCanvasElement,
  projectName: string,
  onComplete: (mimeType: string) => void,
  onError: (message: string) => void
): VideoRecorderHandle | null {
  if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
    onError("Video recording is not supported in this browser.");
    return null;
  }

  const stream = canvas.captureStream(30);
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4",
  ];
  const mimeType =
    candidates.find((c) => MediaRecorder.isTypeSupported(c)) || "";

  let recorder: MediaRecorder;
  try {
    recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 5_000_000 })
      : new MediaRecorder(stream);
  } catch {
    onError("Unable to initialize MediaRecorder on this device.");
    return null;
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };
  recorder.onstop = () => {
    const type = recorder.mimeType || mimeType || "video/webm";
    const ext = type.includes("mp4") ? "mp4" : "webm";
    const blob = new Blob(chunks, { type });
    triggerDownload(blob, `${sanitizeFilename(projectName)}-show.${ext}`);
    stream.getTracks().forEach((t) => t.stop());
    onComplete(type);
  };
  recorder.onerror = () => {
    onError("Recording failed while capturing canvas frames.");
  };

  recorder.start(200);
  return {
    stop: () => {
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
    },
  };
}
