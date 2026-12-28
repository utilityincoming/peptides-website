import { ImageResponse } from "next/og";

export const alt = "peptides.website — public records of websites that sell peptides";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "64px 74px",
          background: "#FAFAFA",
          color: "#0B0D10",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="58" height="58" viewBox="0 0 64 64">
            <path
              d="M11 50 27 14H38L22 50H11ZM30 50 46 14H57L41 50H30Z"
              fill="#0B0D10"
            />
          </svg>
          <span style={{ fontSize: 43, fontWeight: 700, letterSpacing: -1 }}>
            peptides.website
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              color: "#205CB3",
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: 3,
            }}
          >
            PEPTIDE DOMAIN REGISTER
          </div>
          <div style={{ fontSize: 67, fontWeight: 700, letterSpacing: -2, lineHeight: 1.12 }}>
            Peptide website records.
          </div>
          <div style={{ color: "#536070", fontSize: 29, lineHeight: 1.35, maxWidth: 1000 }}>
            A public, sourced record of websites that sell peptides.
          </div>
        </div>
        <div
          style={{
            display: "flex",
            width: "100%",
            borderTop: "2px solid #DDE1E6",
            paddingTop: 18,
            color: "#536070",
            fontSize: 20,
            letterSpacing: 1,
          }}
        >
          SOURCE / DOCUMENT / ARCHIVE
        </div>
      </div>
    ),
    size
  );
}
