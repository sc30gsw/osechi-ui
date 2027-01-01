import { scaled } from "#/src/scale.ts";

type SplitterGripProps = {
  readonly orientation: "horizontal" | "vertical";
  readonly variant: "bar" | "dots";
};

const barSize = { across: scaled("0.25rem"), along: scaled("1.5rem") };

const fillsTheThumb = { viewBox: "0 0 24 24", width: "100%", height: "100%" } as const;

const marks = {
  bar: {
    path: "M12 2v20",
    strokeWidth: 4,
    upright: {
      viewBox: "10 0 4 24",
      style: { width: barSize.across, height: barSize.along },
    },
    turned: {
      viewBox: "0 10 24 4",
      style: { width: barSize.along, height: barSize.across },
    },
  },
  dots: {
    path: "M9 5h0M15 5h0M9 12h0M15 12h0M9 19h0M15 19h0",
    strokeWidth: 3,
    upright: fillsTheThumb,
    turned: fillsTheThumb,
  },
} as const;

export function SplitterGrip(props: SplitterGripProps) {
  const mark = () => marks[props.variant];
  const isTurned = () => props.orientation === "vertical";
  return (
    <svg
      aria-hidden="true"
      {...(isTurned() ? mark().turned : mark().upright)}
      fill="none"
      stroke="currentColor"
    >
      <path
        d={mark().path}
        transform={isTurned() ? "rotate(90 12 12)" : undefined}
        stroke-width={mark().strokeWidth}
        stroke-linecap="round"
      />
    </svg>
  );
}
