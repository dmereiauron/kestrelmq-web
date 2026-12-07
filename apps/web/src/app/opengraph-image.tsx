import { ImageResponse } from "next/og";
import { KestrelMark } from "@kestrelmq/ui/components/mark";
export const alt = "KestrelMQ — Webhook delivery under your control";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<div
    style={{
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      width: "100%",
      height: "100%",
      background: "#09090B",
      color: "#FAFAFA",
      padding: "64px 72px",
      border: "2px solid #27272A",
    }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 22,
        fontSize: 36,
      }}>
      <KestrelMark width="72" height="72" />
      <span>KestrelMQ</span>
    </div>
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 24,
      }}>
      <div
        style={{
          display: "flex",
          fontSize: 70,
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: -3,
        }}>Webhook delivery. Under your control.</div>
      <div
        style={{
          display: "flex",
          fontSize: 28,
          color: "#A1A1AA",
        }}>Managed Cloud. Open-source engine. Your choice.</div>
    </div>
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        fontSize: 22,
        color: "#F59E0B",
      }}>
      <span>PostgreSQL outbox · BullMQ workers · Native MCP</span>
      <span>kestrelmq.dev</span>
    </div>
  </div>, size);
}
