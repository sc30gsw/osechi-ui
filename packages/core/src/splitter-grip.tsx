type SplitterGripProps = {
  readonly orientation: "horizontal" | "vertical";
  readonly variant: "bar" | "dots";
};

const marks = {
  bar: { path: "M12 2v20", strokeWidth: 4, box: "10 0 4 24", turnedBox: "0 10 24 4" },
  dots: {
    path: "M9 5h0M15 5h0M9 12h0M15 12h0M9 19h0M15 19h0",
    strokeWidth: 3,
    box: "0 0 24 24",
    turnedBox: "0 0 24 24",
  },
} as const;

export function SplitterGrip(props: SplitterGripProps) {
  const mark = () => marks[props.variant];
  const isTurned = () => props.orientation === "vertical";
  return (
    <svg
      aria-hidden="true"
      viewBox={isTurned() ? mark().turnedBox : mark().box}
      width="100%"
      height="100%"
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
