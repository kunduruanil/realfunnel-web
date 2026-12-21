import { ImageResponse } from "next/og";

export const alt = "RealFunnel, real estate CRM software for builders";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 90px", background: "#0b2b5b", color: "#fff" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 640 }}>
          <div style={{ fontSize: 82, fontWeight: 700, letterSpacing: -3 }}>RealFunnel</div>
          <div style={{ fontSize: 42, marginTop: 18, lineHeight: 1.25, color: "#c9dbf2" }}>Real estate CRM software for builders and developers</div>
        </div>
        <svg width="322" height="260" viewBox="0 0 268 216"><path d="M0 0h268l-28 61H28z" fill="#2563eb" /><path d="M37 78h194l-28 61H65z" fill="#e0f2fe" /><path d="M73 155h122l-16 61H89z" fill="#10b981" /></svg>
      </div>
    ),
    size,
  );
}
