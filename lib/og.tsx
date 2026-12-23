import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** The picture shown when a Join Me link is shared: activity, title, a line of detail and the logo. */
export function ogCard({ kicker, title, line }: { kicker: string; title: string; line: string }) {
  const short = title.length > 70 ? `${title.slice(0, 67)}…` : title;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#ffffff", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignSelf: "flex-start", padding: "10px 24px", borderRadius: 999, background: "#eef4ff", color: "#2e64d9", fontSize: 34 }}>
            {kicker}
          </div>
          <div style={{ display: "flex", marginTop: 36, fontSize: short.length > 40 ? 64 : 80, lineHeight: 1.1, color: "#0f172a", fontWeight: 700 }}>
            {short}
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 36, color: "#5b6577" }}>{line}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", position: "relative", width: 88, height: 56 }}>
              <div style={{ position: "absolute", left: 0, top: 0, width: 56, height: 56, borderRadius: 999, background: "#2e64d9" }} />
              <div style={{ position: "absolute", left: 32, top: 0, width: 56, height: 56, borderRadius: 999, background: "rgba(46,100,217,0.45)" }} />
            </div>
            <div style={{ display: "flex", marginLeft: 20, fontSize: 48, fontWeight: 700, color: "#0f172a" }}>
              Join&nbsp;<span style={{ color: "#2e64d9" }}>Me</span>
            </div>
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#5b6577" }}>Tap Join, chat, meet in public</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
