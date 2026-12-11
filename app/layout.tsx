import type { Metadata, Viewport } from "next";
import "./globals.css";

function resolveMetadataBase(): URL {
  const prodUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prodUrl) return new URL(`https://${prodUrl}`);
  const previewUrl = process.env.VERCEL_URL;
  if (previewUrl) return new URL(`https://${previewUrl}`);
  return new URL("http://localhost:3000");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: "SkySketch – 3D Drone Light Show Creator",
    template: "%s | SkySketch",
  },
  description:
    "Turn Your Imagination Into a Sky Full of Lights. Design, choreograph, and simulate breathtaking 3D drone light shows in your browser.",
  applicationName: "SkySketch",
  keywords: [
    "drone light show",
    "3D drone simulator",
    "SkySketch",
    "drone choreography",
    "Three.js",
  ],
  openGraph: {
    title: "SkySketch – 3D Drone Light Show Creator",
    description:
      "Turn Your Imagination Into a Sky Full of Lights. Design formations, animate thousands of drones, and preview in 3D.",
    type: "website",
    siteName: "SkySketch",
  },
  twitter: {
    card: "summary_large_image",
    title: "SkySketch – 3D Drone Light Show Creator",
    description:
      "Design breathtaking drone formations and simulate thousands of glowing LED drones in 3D.",
  },
};

export const viewport: Viewport = {
  themeColor: "#04060e",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#04060e] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        {children}
      </body>
    </html>
  );
}
