type SplitterGripProps = { readonly orientation: "horizontal" | "vertical" };

export function SplitterGrip(props: SplitterGripProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="100%"
      height="100%"
      fill="none"
      stroke="currentColor"
    >
      <path
        d="M9 5h0M15 5h0M9 12h0M15 12h0M9 19h0M15 19h0"
        transform={props.orientation === "vertical" ? "rotate(90 12 12)" : undefined}
        stroke-width="3"
        stroke-linecap="round"
      />
    </svg>
  );
}
