// The link preview images. ImageResponse turns this JSX into a PNG. It is not a browser:
// only flexbox works, styles must be inline, and the font has to be loaded by hand.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { formatMoney } from "./format";
import type { Report } from "./report";
import { APP_NAME, SITE_URL, TAGLINE } from "./site";

export const OG_SIZE = { width: 1200, height: 630 };

// Same values as globals.css, which ImageResponse cannot read.
const DEEP = "#0b2a21";
const DEEP_MUTED = "#b4cbc1";
const LIME = "#c5f36b";

async function render(...children: ReactNode[]) {
  const font = await readFile(join(process.cwd(), "assets/Geist-SemiBold.ttf"));
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 72px",
        background: DEEP,
        color: "white",
        fontFamily: "Geist",
      }}
    >
      <div style={{ display: "flex", fontSize: 40 }}>{APP_NAME}</div>
      {/* A real <div>, because ImageResponse does not lay out <>fragments</> properly. */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          justifyContent: "space-between",
          paddingTop: 36,
        }}
      >
        {children}
      </div>
    </div>,
    { ...OG_SIZE, fonts: [{ name: "Geist", data: font, weight: 600, style: "normal" }] },
  );
}

function Footnote({ children }: { children: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28 }}>
      <span style={{ color: DEEP_MUTED }}>{children}</span>
      <span>{new URL(SITE_URL).host}</span>
    </div>
  );
}

export function defaultImage() {
  return render(
    <div
      key="title"
      style={{ display: "flex", fontSize: 124, lineHeight: 1.05, letterSpacing: -5 }}
    >
      {TAGLINE}
    </div>,
    <Footnote key="note">Free. No login. Official prices.</Footnote>,
  );
}

function Amount({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: 30, color: DEEP_MUTED }}>{label}</span>
      <div style={{ display: "flex", alignItems: "baseline", fontSize: 60 }}>
        <span>{formatMoney(value)}</span>
        <span style={{ fontSize: 30, color: DEEP_MUTED }}>/month</span>
      </div>
    </div>
  );
}

export function reportImage(report: Report) {
  const savings = formatMoney(report.annualSavings);
  return render(
    <div key="savings" style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontSize: 36, color: DEEP_MUTED }}>Annual savings</span>
      <span
        style={{
          // Very large amounts need a smaller size to stay on one line.
          fontSize: savings.length > 11 ? 110 : 176,
          lineHeight: 1.05,
          letterSpacing: -6,
          color: LIME,
        }}
      >
        {savings}
      </span>
    </div>,
    <div key="monthly" style={{ display: "flex", gap: 96 }}>
      <Amount label="Spend today" value={report.currentMonthlyCost} />
      <Amount label="Could spend" value={report.optimizedMonthlyCost} />
    </div>,
    <Footnote key="note">LLM cost report, at list prices</Footnote>,
  );
}
