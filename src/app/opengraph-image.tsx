import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
export const alt = "Quant Club DAU · Dhirubhai Ambani University";
export const size = { width: 1200, height: 630 };
export default async function Image() {
  const logo = await readFile(
    path.join(process.cwd(), "public/quant-q-dark.png"),
  );
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#080f17",
        color: "#fffcf6",
        padding: 75,
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{ fontSize: 42, display: "flex", alignItems: "center", gap: 26 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          width="100"
          height="100"
          src={"data:image/png;base64," + logo.toString("base64")}
        />
        Quant Club DAU
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 118,
          letterSpacing: -6,
          flexDirection: "column",
        }}
      >
        Prove. Model.<span style={{ color: "#53e2cc" }}>Compute.</span>
      </div>
      <div style={{ fontSize: 30, color: "#a9b7c4" }}>
        Dhirubhai Ambani University · Gandhinagar
      </div>
    </div>,
    size,
  );
}
