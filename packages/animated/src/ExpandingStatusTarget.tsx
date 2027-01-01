import {
  answerEscape,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  textId,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useExpandingStatus } from "#/src/internal-expanding-status-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    ExpandingStatusTarget: ExpandingStatusTargetProps;
  }
}

const filling = ":is([data-measured], [data-opened])";
const finger = "@media (pointer: coarse)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: "inherit",
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: "inherit",
    cursor: { default: tokens["--osechi-cursor-type"], ":disabled": "not-allowed" },
    display: "flex",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: tokens["--osechi-font-weight-medium"],
    inset: { default: null, [filling]: 0 },
    justifyContent: "center",
    lineHeight: "inherit",
    margin: 0,
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    outlineStyle: "none",
    padding: 0,
    position: { default: "relative", [filling]: "absolute" },
    touchAction: "manipulation",
    userSelect: "none",
    "::after": {
      content: { default: null, [finger]: '""' },
      insetBlock: "min(0px, (100% - 2.75rem) / 2)",
      insetInline: "min(0px, (100% - 2.75rem) / 2)",
      position: "absolute",
    },
  },
  summary: {
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    flexShrink: 0,
    gap: tokens["--osechi-spacing-xs"],
    minHeight: "var(--expanding-status-height)",
    opacity: { default: 1, "[data-opened]": 0 },
    paddingInline: {
      default: tokens["--osechi-control-padding-sm"],
      '[data-size="xs"]': tokens["--osechi-control-padding-xs"],
      '[data-size="md"]': tokens["--osechi-control-padding-md"],
      '[data-size="lg"]': tokens["--osechi-control-padding-lg"],
      '[data-size="xl"]': tokens["--osechi-control-padding-xl"],
    },
    transitionDuration: {
      default: "var(--expanding-status-duration)",
      "[data-opened]": "calc(var(--expanding-status-duration) * 0.4)",
      [reducedMotion]: tokens["--osechi-duration-fast"],
    },
    transitionProperty: "opacity",
    transitionTimingFunction: tokens["--osechi-ease-out"],
    whiteSpace: "nowrap",
    width: "max-content",
  },
});

/** The button. Its children are the short content, which also names it while the card is open. */
export type ExpandingStatusTargetProps = ElementProps<"button", typeof styles>;

const defaults = defaultsOf<ExpandingStatusTargetProps>("ExpandingStatusTarget")({});

export function ExpandingStatusTarget(rawProps: ExpandingStatusTargetProps) {
  const props = withDefaults(defaults, rawProps);
  const status = useExpandingStatus("ExpandingStatus.Target");
  status.nameTarget(() => textId(props.id));
  const shownOpened = () => (status.opened() ? "" : undefined);
  const { root, part } = status.behaviour.bind(
    createParts("ExpandingStatusTarget", styles, props, {
      keep: ["children"],
      own: {
        get id() {
          return status.targetId();
        },
      },
      mod: () => ({ ...status.state(), opened: status.opened() }),
      attributesOf: {
        summary: () => ({ "data-opened": shownOpened(), "data-size": status.size() }),
      },
      carried: status.carried({ root: "target", summary: "summary" }),
    }),
    {
      root: {
        slot: "trigger",
        own: {
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key !== "Escape" || event.isComposing) return;
            if (status.ask("escape-inside")) answerEscape(event);
          },
        },
      },
    },
  );
  return (
    <button {...root}>
      <span {...part("summary")} ref={status.setSummary}>
        {props.children}
      </span>
    </button>
  );
}

ExpandingStatusTarget.classes = {
  root: stableClass("ExpandingStatusTarget", "root"),
  summary: stableClass("ExpandingStatusTarget", "summary"),
};
ExpandingStatusTarget.extend = extend<ExpandingStatusTargetProps>;
ExpandingStatusTarget.withProps = withProps(ExpandingStatusTarget);
