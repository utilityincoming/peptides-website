import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";
import type { SiteRecord } from "@/lib/schema";
import { BrandMark } from "./brand-mark";

/** Use only build-time record fields. Long domains fall back to the register title. */
export function shareCard(record?: SiteRecord) {
  const domain = record && record.domain.length <= 40 ? record.domain : null;
  const title = domain ?? (record ? "Peptide website record" : "Peptide website records");
  const fontSize = domain ? Math.min(78, Math.floor(1010 / domain.length)) : 76;
  return new ImageResponse(
    <div style={{
      width: "100%", height: "100%", display: "flex", flexDirection: "column",
      justifyContent: "space-between", background: "#F8F9F7", color: "#142333",
      borderTop: "14px solid #164FA5", padding: "58px 72px", fontFamily: "sans-serif",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <BrandMark size={68} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 36, fontWeight: 700, letterSpacing: -1.5 }}>{SITE_NAME}</span>
          <span style={{ fontSize: 15, letterSpacing: 3, color: "#536070" }}>PEPTIDE DOMAIN REGISTER</span>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <span style={{ fontSize, fontWeight: 700, letterSpacing: -1.5, lineHeight: 1.1 }}>{title}</span>
        <span style={{ fontSize: 30, color: "#425468" }}>
          {record ? "A dated record of site status, domain history and disclosures." :
            "A public, sourced record of websites that sell peptides."}
        </span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #A3ADB8",
        paddingTop: 24, color: "#164FA5", fontSize: 23, fontWeight: 700 }}>
        <span>{record ? "Last checked " + record.last_checked : "Domain history"}</span>
        <span>{record ? "A listing is not an endorsement." : "Dated sources and public corrections"}</span>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
