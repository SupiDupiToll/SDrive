import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            borderRadius: 18,
            overflow: "hidden",
            display: "flex",
            boxShadow: "0 10px 24px rgba(21, 38, 68, 0.12)",
          }}
        >
          <div
            style={{ flex: 1, background: "#1a73e8", transform: "skewX(-16deg)" }}
          />
          <div
            style={{ flex: 1, background: "#34a853", transform: "skewX(-16deg)" }}
          />
          <div
            style={{ flex: 1, background: "#fbbc04", transform: "skewX(-16deg)" }}
          />
          <div
            style={{ flex: 1, background: "#ea4335", transform: "skewX(-16deg)" }}
          />
        </div>
      </div>
    ),
    size,
  );
}
