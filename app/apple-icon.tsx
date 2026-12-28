import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          background: "#0B0D10",
          borderRadius: 34,
        }}
      >
        <svg width="145" height="145" viewBox="0 0 64 64">
          <path
            d="M11 50 27 14H38L22 50H11ZM30 50 46 14H57L41 50H30Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
    ),
    size
  );
}
