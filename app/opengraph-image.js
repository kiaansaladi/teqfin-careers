import { ImageResponse } from "next/og";

// The preview card shown when a TEQFIN Careers link is shared on WhatsApp, LinkedIn, X, etc.
export const alt = "TEQFIN Careers: IT, Cybersecurity & FinTech jobs in the UAE";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg, #141a3a 0%, #2a1d6b 100%)", color: "#fff", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 96, height: 96, borderRadius: 24, background: "linear-gradient(135deg, #7c4dff, #3d7bff)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 60, fontWeight: 800 }}>T</div>
          <div style={{ fontSize: 56, fontWeight: 800 }}>TEQFIN Careers</div>
        </div>
        <div style={{ fontSize: 64, fontWeight: 800, marginTop: 56, lineHeight: 1.15 }}>IT, Cybersecurity &amp; FinTech Jobs in the UAE</div>
        <div style={{ fontSize: 32, color: "#c9cdee", marginTop: 24 }}>Hand-picked roles, AI job matching and career tools.</div>
      </div>
    ),
    size
  );
}
