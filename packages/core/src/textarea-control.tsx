import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";
import type { AnyProps } from "#/src/headless.ts";
import { inOrder, type Style, withConsumerStyle } from "#/src/styles-api.ts";

type Control = Omit<ComponentProps<"textarea">, "children" | "rows" | "style">;

type Rows = { readonly minRows?: number; readonly maxRows?: number };

const aroundTheRows =
  "2 * (var(--input-padding-y, 0px) + var(--input-border-width, 0px)) + var(--input-bottom-section-height, 0px)";

const heightOf = (rows: string | number) => `calc(${rows} * 1lh + ${aroundTheRows})`;

function sizedByText({ minRows, maxRows = Infinity }: Rows): JSX.CSSProperties {
  return {
    "field-sizing": "content",
    "min-height":
      minRows === undefined
        ? undefined
        : `max(var(--input-height, 0px), ${heightOf(Math.min(minRows, maxRows))})`,
    "max-height": maxRows === Infinity ? undefined : heightOf(maxRows),
  } as JSX.CSSProperties;
}

export function TextareaControl(
  props: Rows & {
    readonly control: AnyProps;
    readonly autosize: boolean;
    readonly followsText: boolean;
    readonly measured: boolean;
    readonly resize?: JSX.CSSProperties["resize"];
  },
) {
  const given = omit(props.control, "children", "rows", "style") as Control;
  const rows = () => {
    if (props.measured) return 1;
    const leastRows = props.followsText ? Math.max(1, props.minRows ?? 1) : undefined;
    return (props.control.rows as number | undefined) ?? leastRows;
  };
  const style = () =>
    withConsumerStyle(
      inOrder([props.followsText ? sizedByText(props) : {}, { "--input-resize": props.resize }]),
      props.control.style as Style | undefined,
    );
  return (
    <textarea
      {...given}
      rows={rows()}
      style={style()}
      data-no-overflow={props.autosize && props.maxRows === undefined ? "" : undefined}
      data-resizable={(props.resize ?? "none") === "none" ? undefined : ""}
    >
      {props.control.children as JSX.Element}
    </textarea>
  );
}
