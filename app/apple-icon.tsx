import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 38,
          background: "linear-gradient(135deg, #0b1433 0%, #04060e 100%)",
          border: "4px solid rgba(0, 240, 255, 0.35)",
          position: "relative",
        }}
      >
        <div
          style={{
            width: 82,
            height: 82,
            borderRadius: 24,
            transform: "rotate(45deg)",
            background:
              "linear-gradient(135deg, #00f0ff 0%, #a855f7 55%, #ff2e93 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 0 36px rgba(0, 240, 255, 0.7)",
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 999,
              background: "#ffffff",
            }}
          />
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
