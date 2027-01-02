import type { Scheme } from "#/spec/format.ts";

export const visualReferenceRelease = "3.2.9";

export type Tokens = {
  readonly accent: string;
  readonly background: string;
  readonly border: string;
  readonly danger: string;
  readonly muted: string;
  readonly segment: string;
  readonly segmentForeground: string;
  readonly accentForeground: string;
  readonly foreground: string;
  readonly neutral: string;
  readonly neutralForeground: string;
  readonly surface: string;
  readonly overlay: string;
  readonly soft: number;
  readonly softHover: number;
  readonly softForeground: readonly [accent: number, foreground: number];
  readonly fill: number;
  readonly surfaceShadow: string;
  readonly overlayShadow: string;
};

const accent = "oklch(0.6204 0.195 253.83)";
const snow = "oklch(0.9911 0 0)";
const eclipse = "oklch(0.2103 0.0059 285.89)";

export const schemes: readonly Scheme[] = ["light", "dark"];

export const visualReference: Record<Scheme, Tokens> = {
  light: {
    accent,
    background: "oklch(0.9702 0 0)",
    border: "oklch(90% 0.004 286.32)",
    danger: "oklch(0.6532 0.2328 25.74)",
    muted: "oklch(0.5517 0.0138 285.94)",
    segment: "oklch(100% 0 0)",
    segmentForeground: eclipse,
    accentForeground: snow,
    foreground: eclipse,
    neutral: "oklch(94% 0.001 286.375)",
    neutralForeground: eclipse,
    surface: "oklch(100% 0 0)",
    overlay: "oklch(100% 0 0)",
    soft: 15,
    softHover: 20,
    softForeground: [70, 30],
    fill: 4.5,
    surfaceShadow: "0 0 0 1px oklch(0 0 0 / 0.04), 0 1px 2px 0 oklch(0 0 0 / 0.04)",
    overlayShadow:
      "0 2px 8px 0 oklch(0 0 0 / 0.06), 0 -6px 12px 0 oklch(0 0 0 / 0.03), 0 14px 28px 0 oklch(0 0 0 / 0.08)",
  },
  dark: {
    accent,
    background: "oklch(12% 0.005 285.823)",
    border: "oklch(28% 0.006 286.033)",
    danger: "oklch(0.594 0.1967 24.63)",
    muted: "oklch(70.5% 0.015 286.067)",
    segment: "oklch(0.3964 0.01 285.93)",
    segmentForeground: snow,
    accentForeground: snow,
    foreground: snow,
    neutral: "oklch(27.4% 0.006 286.033)",
    neutralForeground: snow,
    surface: eclipse,
    overlay: "oklch(0.2103 0.0059 285.89)",
    soft: 12,
    softHover: 16,
    softForeground: [80, 30],
    fill: 9,
    surfaceShadow: "0 0 0 1px oklch(1 0 0 / 0.14), 0 1px 2px 0 oklch(0 0 0 / 0.4)",
    overlayShadow: "inset 0 0 1px 0 oklch(1 0 0 / 0.3)",
  },
};

export const fieldReference = {
  light: { danger: "oklch(0.6532 0.2328 25.74)", softDanger: [70, 40] },
  dark: { danger: "oklch(0.594 0.1967 24.63)", softDanger: [80, 30] },
  radius: "12px",
  duration: "150ms",
} as const;

export const statuses = {
  disabledOpacity: "0.5",
  pressedScale: "scale(0.97)",
  focusRingWidth: "2px",
  focusRingOffset: "2px",
  hoveredOpacity: "0.7",
} as const;

export const breadcrumbsReference = {
  fontSize: "0.875rem",
  fontWeight: "500",
  lineHeight: "1.25rem",
} as const;

export const tabsReference = {
  height: "2rem",
  paddingInline: "1rem",
  fontSize: "0.875rem",
  fontWeight: "500",
  line: "2px",
  border: "1px",
  pillsPadding: "0.25rem",
  pillRadius: "1.5rem",
  radius: "0.5rem",
  cardRadius: "0.75rem",
  insetHeight: "2.5rem",
  insetLine: "3px",
  compact: { height: "1.625rem", paddingInline: "0.75rem" },
  transition: { property: "color, opacity", duration: "150ms" },
  outlineTransition: "color, opacity, background-color",
  slide: { duration: "250ms", ease: "cubic-bezier(0.32, 0.72, 0, 1)" },
} as const;

export const separatorReference = {
  color: { light: "oklch(92% 0.004 286.32)", dark: "oklch(25% 0.006 286.033)" },
  thickness: "1px",
} as const;

export const accordionReference = {
  surfaceSecondary: { light: "oklch(0.9524 0.0013 286.37)", dark: "oklch(0.257 0.0037 286.14)" },
  padding: "16px",
  fontSize: "14px",
  fontWeight: "500",
  indicator: "16px",
  indicatorDuration: "0.25s",
  panelDuration: "0.2s",
  panelProperty: "height, opacity",
  surfaceRadius: "24px",
} as const;

export const dayReference = {
  side: "2.25rem",
  fontSize: "0.875rem",
  fontWeight: "500",
  radius: "1.5rem",
} as const;

export const betweenTheEnds = {
  light: {
    fill: `color-mix(in oklab, ${accent} ${visualReference.light.soft}%, transparent)`,
    weekend: "oklch(0.444 0.177 26.9)",
  },
  dark: { fill: "oklch(0.32 0.08 253.83)", weekend: "oklch(0.808 0.1091 19.57)" },
} as const satisfies Record<Scheme, { fill: string; weekend: string }>;

export const pickerControlReference = {
  height: "2.25rem",
  fontSize: "0.875rem",
  fontWeight: "500",
  radius: "1.5rem",
  transitionProperty: "color, opacity, background-color",
} as const;

export const dateListReference = {
  cellPadding: "0.5px",
  width: "5.34375rem",
  quarterWidth: "4.0078125rem",
} as const;

export const weekdaysReference = {
  fontSize: "0.75rem",
  fontWeight: "500",
  lineHeight: "1rem",
  paddingBottom: "0.5rem",
} as const;

export const calendarHeaderReference = {
  controlSide: "2.25rem",
  controlRadius: "1rem",
  controlTransition: {
    property: "transform, background-color",
    duration: "0.25s, 0.1s",
  },
  pressedScale: "scale(0.95)",
  levelRadius: "0.5rem",
  fontSize: "0.875rem",
  fontWeight: "500",
  paddingBottom: "1rem",
} as const;

export const monthReference = {
  cellSpacing: "0.5px",
  weekNumberFontSize: "calc(36px / 2.8)",
  weekNumberFontWeight: "400",
} as const;

export const skeletonReference = {
  surfaceTertiary: { light: "oklch(0.9373 0.0013 286.37)", dark: "oklch(0.2721 0.0024 247.91)" },
  opacity: 70,
  radius: "0.25rem",
  duration: "2s",
} as const;

export const progressReference = {
  sizes: {
    sm: { height: "0.25rem", radius: "0.125rem" },
    md: { height: "0.5rem", radius: "0.25rem" },
    lg: { height: "0.75rem", radius: "0.375rem" },
  },
  duration: "300ms",
  labelWeight: "500",
} as const;

export const scrollbarReference = { thumb: 15 } as const;

export const functionalReference = {
  defaultGradient: { from: "#228be6", to: "#15aabf", deg: "45deg" },
  transition: { duration: "250ms" },
} as const;

export const motion = {
  smooth: "ease",
  out: "cubic-bezier(0, 0, 0.2, 1)",
  outFluid: "cubic-bezier(0.32, 0.72, 0, 1)",
  press: "250ms",
  colour: "100ms",
} as const;

export function mix(one: string, percent: number, other: string, otherPercent?: number): string {
  const second = otherPercent === undefined ? other : `${other} ${otherPercent}%`;
  return `color-mix(in oklab, ${one} ${percent}%, ${second})`;
}

export function fieldOnASurface(scheme: keyof typeof visualReference) {
  const { fill, foreground, neutral, surface } = visualReference[scheme];
  const raised = `color-mix(in oklch, ${neutral} 50%, ${surface})`;
  const lineOnGrey = `inset 0 0 0 1px ${mix(foreground, 14, "transparent")}`;
  return scheme === "light"
    ? {
        background: `color-mix(in srgb, ${foreground} ${fill}%, ${surface})`,
        onGrey: surface,
        line: `inset 0 0 0 1px ${mix(surface, 100, surface)}`,
        lineOnGrey,
      }
    : {
        background: raised,
        onGrey: raised,
        line: lineOnGrey,
        lineOnGrey,
      };
}

export const edgedThumbShadow = (scheme: (typeof schemes)[number]) =>
  `0 0 0 1px rgb(0 0 0 / 0.6), ${visualReference[scheme].overlayShadow}`;
