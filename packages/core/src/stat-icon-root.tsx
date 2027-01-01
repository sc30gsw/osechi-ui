import type { ComponentProps, JSX } from "@solidjs/web";

export function StatIconRoot(props: {
  root: ComponentProps<"div">;
  mark: (icon: JSX.Element) => JSX.Element;
}) {
  return <>{props.mark(<div {...props.root} />)}</>;
}
