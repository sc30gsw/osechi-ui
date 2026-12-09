import * as stylex from "@stylexjs/stylex";
import { disclosureState } from "#/src/disclosure-state.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    [disclosureState.summaryBackground]: {
      default: tokens["--osechi-color-surface"],
      "[open]": primaryColors["6"],
    },
    [disclosureState.summaryColor]: {
      default: tokens["--osechi-color-text"],
      "[open]": primaryColors.contrast,
    },
  },
  summary: {
    backgroundColor: disclosureState.summaryBackground,
    color: disclosureState.summaryColor,
    cursor: "pointer",
    paddingBlock: "0.5rem",
    paddingInline: "1rem",
  },
  content: {
    borderInlineStartColor: primaryColors["6"],
    borderInlineStartStyle: "solid",
    borderInlineStartWidth: "4px",
    padding: "0.5rem",
  },
});

export type DisclosureProps = ElementProps<"details", typeof styles, { label: string }>;

const defaults = defaultsOf<DisclosureProps>("Disclosure")({});

export function Disclosure(rawProps: DisclosureProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts("Disclosure", styles, props, { keep: ["label", "children"] });
  return (
    <details {...root}>
      <summary {...part("summary")}>{props.label}</summary>
      <div {...part("content")}>{props.children}</div>
    </details>
  );
}

Disclosure.extend = extend<DisclosureProps>;
Disclosure.withProps = withProps(Disclosure);
