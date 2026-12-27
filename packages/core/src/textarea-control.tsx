import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, untrack } from "solid-js";
import { createAgentText } from "#/src/create-agent-text.ts";
import { createTextFit } from "#/src/create-text-fit.ts";
import type { AnyProps } from "#/src/headless.ts";
import { inOrder, type Style, withConsumerStyle } from "#/src/styles-api.ts";

type Control = Omit<ComponentProps<"textarea">, "children" | "ref" | "rows" | "style">;

type Rows = { readonly minRows?: number; readonly maxRows?: number };

const aroundTheRows =
  "2 * (var(--input-padding-y, 0px) + var(--input-border-width, 0px)) + var(--input-bottom-section-height, 0px)";

const heightOf = (rows: string | number) => `calc(${rows} * 1lh + ${aroundTheRows})`;

function sizedByText({ minRows, maxRows = Infinity }: Rows, cols: unknown): JSX.CSSProperties {
  return {
    "field-sizing": "content",
    "min-height":
      minRows === undefined
        ? undefined
        : `max(var(--input-height, 0px), ${heightOf(Math.min(minRows, maxRows))})`,
    "max-height": maxRows === Infinity ? undefined : heightOf(maxRows),
    contain: "inline-size",
    "contain-intrinsic-inline-size": `${Number(cols) || 20}ch`,
  } as JSX.CSSProperties;
}

export function TextareaControl(
  props: Rows & {
    readonly control: AnyProps;
    readonly autosize: boolean;
    readonly followsText: boolean;
    readonly resize?: JSX.CSSProperties["resize"];
  },
) {
  const given = omit(props.control, "children", "ref", "rows", "style") as Control;
  const fit = createTextFit(
    () => props.followsText,
    () => props.control.value,
    () => props.control.placeholder,
  );
  const told = createAgentText(
    "textarea",
    untrack(() => props.control.ref),
  );
  const rows = () => {
    const leastRows = props.followsText ? Math.max(1, props.minRows ?? 1) : undefined;
    return (props.control.rows as number | undefined) ?? leastRows;
  };
  const style = () =>
    withConsumerStyle(
      inOrder([
        props.followsText ? sizedByText(props, props.control.cols) : {},
        { "--input-resize": props.resize },
      ]),
      props.control.style as Style | undefined,
    );
  return (
    <textarea
      {...given}
      ref={[told, fit]}
      rows={rows()}
      style={style()}
      data-no-overflow={props.autosize && props.maxRows === undefined ? "" : undefined}
      data-resizable={(props.resize ?? "none") === "none" ? undefined : ""}
    >
      {props.control.children as JSX.Element}
    </textarea>
  );
}
