import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";
import { agentField } from "#/src/agent-fields.ts";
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

type Sizing = Rows & {
  readonly control: AnyProps;
  readonly followsText: boolean;
  readonly resize?: JSX.CSSProperties["resize"];
};

export function createTextareaSize(props: Sizing) {
  const fit = createTextFit(
    () => props.followsText,
    () => props.control.value,
    () => props.control.placeholder,
  );
  const leastRows = () => (props.followsText ? Math.max(1, props.minRows ?? 1) : undefined);
  return {
    fit,
    size: {
      get rows() {
        return (props.control.rows as number | undefined) ?? leastRows();
      },
      get style() {
        return withConsumerStyle(
          inOrder([
            props.followsText ? sizedByText(props, props.control.cols) : {},
            { "--input-resize": props.resize },
          ]),
          props.control.style as Style | undefined,
        );
      },
    },
  };
}

export function TextareaControl(props: Sizing & { readonly autosize: boolean }) {
  const given = omit(props.control, "children", "ref", "rows", "style") as Control;
  const { fit, size } = createTextareaSize(props);
  return agentField(
    "textarea",
    <textarea
      {...given}
      {...size}
      ref={[props.control.ref as JSX.Ref<HTMLTextAreaElement>, fit]}
      data-no-overflow={props.autosize && props.maxRows === undefined ? "" : undefined}
      data-resizable={(props.resize ?? "none") === "none" ? undefined : ""}
    >
      {props.control.children as JSX.Element}
    </textarea>,
  );
}
