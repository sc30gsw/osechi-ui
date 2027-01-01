import { Box, Text } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";
import nightSky from "#/night-sky.webp";

function Glyph(props: { readonly size: string; readonly children: JSX.Element }): JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      width={props.size}
      height={props.size}
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {props.children}
    </svg>
  );
}

const round = {
  "align-items": "center",
  background: "rgb(255 255 255 / 0.18)",
  "backdrop-filter": "blur(12px)",
  border: 0,
  "border-radius": "50%",
  color: "#fff",
  display: "flex",
  height: "11.5cqi",
  "justify-content": "center",
  padding: 0,
  width: "11.5cqi",
} as const;

function StatusBar(): JSX.Element {
  return (
    <div
      aria-hidden="true"
      style={{
        "align-items": "center",
        display: "flex",
        "font-size": "3.9cqi",
        "font-weight": 600,
        gap: "1.3cqi",
        inset: "6.4cqi 9cqi auto",
        "line-height": 1.3,
        position: "absolute",
      }}
    >
      <span style={{ "margin-inline-end": "auto" }}>Alps</span>
      <svg viewBox="0 0 20 16" width="4cqi" fill="currentColor">
        <rect x="0" y="11" width="3" height="4" rx="1" />
        <rect x="5.3" y="8" width="3" height="7" rx="1" />
        <rect x="10.6" y="4.5" width="3" height="10.5" rx="1" />
        <rect x="16" y="1" width="3" height="14" rx="1" />
      </svg>
      <svg
        viewBox="0 0 22 16"
        width="4.2cqi"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
      >
        <path d="M2 5.5a13 13 0 0 1 18 0M5.3 9a8.3 8.3 0 0 1 11.4 0" />
        <circle cx="11" cy="13" r="1" />
      </svg>
      <svg viewBox="0 0 28 16" width="5.4cqi" fill="none" stroke="currentColor" stroke-width="1.6">
        <rect x="1" y="1.5" width="22" height="13" rx="4" />
        <rect x="3.8" y="4.3" width="13" height="7.4" rx="1.8" fill="currentColor" stroke="none" />
        <path d="M26 6v4" stroke-linecap="round" />
      </svg>
    </div>
  );
}

export function LockScreen(): JSX.Element {
  const [lit, setLit] = createSignal(false);
  return (
    <Box h="100%" pos="relative" style={{ color: "#fff", "text-align": "center" }}>
      <img
        src={nightSky}
        alt="A snowy peak under the stars"
        style={{
          height: "100%",
          "object-fit": "cover",
          position: "absolute",
          inset: 0,
          width: "100%",
        }}
      />
      <StatusBar />
      <div style={{ position: "absolute", inset: "20cqi 0 auto" }}>
        <Glyph size="5.4cqi">
          <rect x="4" y="10.5" width="16" height="11" rx="3" />
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 15v2" />
        </Glyph>
        <Text fz="5cqi" fw={500} lh={1.4}>
          Friday, October 9
        </Text>
        <Text fz="24cqi" fw={600} lh={1} lts="-0.04em">
          10:24
        </Text>
      </div>
      <Box
        style={{
          "align-items": "center",
          "backdrop-filter": "blur(14px)",
          background: "rgb(120 130 150 / 0.35)",
          border: "1px solid rgb(255 255 255 / 0.22)",
          "border-radius": "5.5cqi",
          display: "flex",
          gap: "2.8cqi",
          inset: "auto 4cqi 31cqi",
          padding: "3cqi",
          position: "absolute",
          "text-align": "start",
        }}
      >
        <Box
          style={{
            background: "linear-gradient(#ffb35c, #f0623a)",
            "border-radius": "2.6cqi",
            display: "flex",
            padding: "1.7cqi",
          }}
        >
          <Glyph size="6cqi">
            <rect x="6" y="3" width="12" height="14" rx="3" />
            <path d="M6 10.5h12M9.5 14h.1M14.5 14h.1M8.5 17l-2 4M15.5 17l2 4" />
          </Glyph>
        </Box>
        <Box flex={1}>
          <Text fz="3.7cqi" fw={600} lh={1.3}>
            Night train
          </Text>
          <Text fz="3.3cqi" lh={1.4}>
            Platform 4, leaves in twelve minutes
          </Text>
        </Box>
        <Text fz="2.9cqi" style={{ "align-self": "start", opacity: 0.8 }}>
          now
        </Text>
      </Box>
      <Box
        style={{
          display: "flex",
          inset: "auto 11cqi 12cqi",
          "justify-content": "space-between",
          position: "absolute",
        }}
      >
        <button
          type="button"
          aria-label="Torch"
          aria-pressed={lit() ? "true" : "false"}
          onClick={() => setLit((on) => !on)}
          style={{ ...round, ...(lit() && { background: "#fff", color: "#111" }) }}
        >
          <Glyph size="5.5cqi">
            <path d="M7 2.5h10v4l-2.5 4v11h-5v-11L7 6.5ZM7 6.5h10M12 13v2" />
          </Glyph>
        </button>
        <button type="button" aria-label="Camera" style={round}>
          <Glyph size="5.5cqi">
            <path d="M8.5 5.5 10 3.5h4l1.5 2H19a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5H5A2.5 2.5 0 0 1 2.5 17V8A2.5 2.5 0 0 1 5 5.5Z" />
            <circle cx="12" cy="12.5" r="3.5" />
          </Glyph>
        </button>
      </Box>
      <div
        aria-hidden="true"
        style={{
          background: "#fff",
          "border-radius": "1cqi",
          height: "1.1cqi",
          inset: "auto 33cqi 2.4cqi",
          position: "absolute",
        }}
      />
    </Box>
  );
}
