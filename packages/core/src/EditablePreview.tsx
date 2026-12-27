import { children, createUniqueId, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { callHandler } from "#/src/call-handler.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { useEditable } from "#/src/editable-context.ts";
import { type PreviewPress, startsEdit, takesPresses } from "#/src/editable-focus-states.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-sm"]})`,
    boxSizing: "border-box",
    color: {
      default: "inherit",
      "[data-empty]": `color-mix(in oklab, ${tokens["--osechi-color-text"]} 75%, transparent)`,
    },
    cursor: {
      default: "text",
      "[data-read-only]": "default",
      "[data-disabled]": "not-allowed",
    },
    display: {
      default: null,
      "[data-multiline]": "block",
    },
    minHeight: {
      default: targetSize.minimum,
      "[data-empty]": `max(${targetSize.minimum}, 1lh + 0.25rem)`,
    },
    minWidth: "3.75rem",
    opacity: {
      default: null,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    overflowWrap: "anywhere",
    paddingBlock: "0.125rem",
    paddingInline: "0.375rem",
    whiteSpace: "pre-wrap",
    width: {
      default: null,
      "[data-multiline]": "100%",
    },
  },
});

export type EditablePreviewProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Shown in place of the text and of the placeholder. */
    children?: JSX.Element;
    "aria-disabled"?: never;
    role?: never;
    tabindex?: never;
  }
>;

const defaults = defaultsOf<EditablePreviewProps>("EditablePreview")({});

const named = (label: string, content: string | undefined) =>
  content === undefined ? label : `${label} ${content}`;

export function EditablePreview(rawProps: EditablePreviewProps) {
  const props = withDefaults(defaults, rawProps);
  const { controller, field, focus, carried } = useEditable("Editable.Preview");
  const preview = () => ({
    activationMode: controller().activationMode(),
    locked: controller().disabled() || controller().readOnly(),
  });
  const pressable = () => takesPresses(preview());
  const isButton = () => controller().activationMode() !== "none" && !controller().readOnly();
  const shown = children(() => props.children);
  const text = () => controller().value() || field.placeholder.preview;
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  const labelledBy = () => {
    const label = isButton() ? field.names["aria-labelledby"] : undefined;
    return typeof label === "string" ? label : undefined;
  };
  const { root } = createParts("EditablePreview", styles, props, {
    keep: ["aria-disabled", "children", "role", "tabindex"],
    mod: () => ({
      empty: !controller().value(),
      disabled: controller().disabled(),
      readOnly: controller().readOnly(),
      multiline: field.multiline,
    }),
    fallback: {
      "aria-label": () => {
        const label = isButton() ? field.names["aria-label"] : undefined;
        return typeof label === "string" && !rendersSomething(shown())
          ? named(label, text())
          : label;
      },
      "aria-labelledby": () => {
        const label = labelledBy();
        return label === undefined ? undefined : named(label, id());
      },
      "aria-describedby": () => (isButton() ? field.names["aria-describedby"] : undefined),
    },
    carried: carried({ root: "preview" }),
  });
  const pressed = (press: PreviewPress) => {
    if (startsEdit(press, preview())) controller().edit();
  };
  return (
    <Show when={!controller().editing()}>
      <div
        {...root}
        ref={[untrack(() => root.ref) ?? [], focus.setPreview]}
        id={labelledBy() ? id() : props.id}
        role={isButton() ? "button" : undefined}
        aria-disabled={isButton() && controller().disabled() ? "true" : undefined}
        tabindex={pressable() ? 0 : undefined}
        onClick={(event) => {
          pressed("click");
          callHandler(props.onClick, event);
        }}
        onDblClick={(event) => {
          pressed("dblclick");
          callHandler(props.onDblClick, event);
        }}
        onFocus={(event) => {
          if (!focus.consumeReturnedFocus()) pressed("focus");
          callHandler(props.onFocus, event);
        }}
        onBlur={(event) => {
          focus.previewBlurred(event);
          callHandler(props.onBlur, event);
        }}
        onKeyDown={(event) => {
          if (pressable() && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            pressed("key");
          }
          callHandler(props.onKeyDown, event);
        }}
      >
        <Show when={rendersSomething(shown())} fallback={text()}>
          {shown()}
        </Show>
      </div>
    </Show>
  );
}

EditablePreview.classes = { root: stableClass("EditablePreview", "root") };
EditablePreview.extend = extend<EditablePreviewProps>;
EditablePreview.withProps = withProps(EditablePreview);
