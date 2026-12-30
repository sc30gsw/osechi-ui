type SplitterGripProps = { readonly orientation: "horizontal" | "vertical" };

const across = [9, 15] as const;
const along = [5, 12, 19] as const;

export function SplitterGrip(props: SplitterGripProps) {
  const dots = () =>
    along
      .flatMap((far) => across.map((near) => [near, far] as const))
      .map(([near, far]) => (props.orientation === "vertical" ? [far, near] : [near, far]))
      .map(([x, y]) => `M${x} ${y}h0`)
      .join("");
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="100%"
      height="100%"
      fill="none"
      stroke="currentColor"
    >
      <path d={dots()} stroke-width="3" stroke-linecap="round" />
    </svg>
  );
}
