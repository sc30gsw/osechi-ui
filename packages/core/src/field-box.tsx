import type { JSX } from "@solidjs/web";

export function FieldBox(props: JSX.HTMLAttributes<HTMLDivElement>): JSX.Element {
  return <div {...props} data-field-box="" />;
}
