import { createPagination } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import { untrack } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { isNamedSize } from "#/src/named-size.ts";
import { PaginationContext, type PaginationPart } from "#/src/pagination-context.ts";
import { createPressedEdge } from "#/src/pagination-pressed.ts";
import type { PaginationRootOwnProps } from "#/src/pagination-props.ts";
import { lastPage, type PaginationEdge } from "#/src/pagination-states.ts";
import { paginationRootVariables } from "#/src/PaginationRoot.variables.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { landUserPress } from "#/src/shown-value.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--pagination-control-fz": {
      default: tokens["--osechi-font-size-sm"],
      ':is([data-size$="xs"], [data-size$="sm"])': tokens["--osechi-font-size-xs"],
      '[data-size$="xl"]': tokens["--osechi-font-size-lg"],
      '[data-size$="lg"]': tokens["--osechi-font-size-md"],
    },
    "--pagination-control-size": {
      default: "2rem",
      '[data-size="xs"]': "1.375rem",
      '[data-size="sm"]': "1.625rem",
      '[data-size="lg"]': "2.375rem",
      '[data-size="xl"]': "2.75rem",
    },
    color: tokens["--osechi-color-text"],
    container: { default: null, '[data-layout="responsive"]': "osechi-pagination / inline-size" },
  },
});

const sizeBeyondTheStylesheet = (size: PaginationRootOwnProps["size"]) => {
  if (isNamedSize(size)) return undefined;
  const input = typeof size === "string" && size.startsWith("input-") ? size.slice(6) : undefined;
  return isNamedSize(input) ? `var(--osechi-control-height-${input})` : size;
};

export type PaginationRootProps = ElementProps<
  "nav",
  typeof styles,
  PaginationRootOwnProps,
  PaginationPart
>;

const defaults = defaultsOf<PaginationRootProps>(paginationRootVariables)({
  boundaries: 1,
  siblings: 1,
  startValue: 1,
  total: 0,
});

const rootVariables = rootVariablesOf(paginationRootVariables, defaults, {
  color: { filled: { color: "--pagination-active-bg", text: "--pagination-active-color" } },
  variables: {
    "pagination-control-radius": "radius",
    "pagination-control-size": (props) => sizeBeyondTheStylesheet(props.size),
  },
});

export function PaginationRoot(rawProps: PaginationRootProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  let element: HTMLElement | undefined;
  const own = createPagination({
    boundaries: () => props.boundaries,
    initialPage: () => props.defaultValue,
    onChange: (page) => {
      if (untrack(() => props.value) === undefined) landUserPress();
      props.onChange?.(page);
    },
    page: () => props.value,
    siblings: () => props.siblings,
    startValue: () => props.startValue,
    total: () => props.total,
  });
  const pressed = createPressedEdge();
  const pages = () => props.controller ?? own;
  const position = () => {
    const { active, startValue, total } = pages();
    return { active: active(), first: startValue(), last: lastPage(total(), startValue()) };
  };
  const tellAgent = agentRef("entry", {
    component: "pagination",
    value: () => String(position().active),
    limits: () => {
      const { startValue, total } = pages();
      return { min: startValue(), max: lastPage(total(), startValue()) };
    },
    isOff: () => Boolean(props.disabled),
  });
  const goToEdge: Record<PaginationEdge, () => void> = {
    first: () => {
      props.onFirstPage?.();
      pages().first();
    },
    previous: () => {
      props.onPreviousPage?.();
      pages().previous();
    },
    next: () => {
      props.onNextPage?.();
      pages().next();
    },
    last: () => {
      props.onLastPage?.();
      pages().last();
    },
  };
  const { root } = createParts(paginationRootVariables, styles, props, {
    ...rootVariables,
    keep: [
      "autoContrast",
      "boundaries",
      "children",
      "color",
      "controller",
      "defaultValue",
      "disabled",
      "getItemProps",
      "layout",
      "onChange",
      "onFirstPage",
      "onLastPage",
      "onNextPage",
      "onPreviousPage",
      "siblings",
      "size",
      "startValue",
      "total",
      "value",
    ],
    mod: () => [sizeMod(props.size), { layout: props.layout }],
  });
  return (
    <nav
      {...root}
      ref={[
        (nav: HTMLElement) => {
          element = nav;
        },
        tellAgent,
      ]}
    >
      <PaginationContext
        value={{
          carried: carrierOf("PaginationRoot", props, theme, { passesUnstyled: true }),
          disabled: () => Boolean(props.disabled),
          element: () => element,
          goTo: (page) => pages().setPage(page),
          goToEdge,
          itemProps: (page) => props.getItemProps?.(page),
          position,
          pressed,
          range: () => pages().range(),
        }}
      >
        {props.children}
      </PaginationContext>
    </nav>
  );
}

PaginationRoot.classes = {
  root: stableClass("PaginationRoot", "root"),
  control: stableClass("PaginationRoot", "control"),
  dots: stableClass("PaginationRoot", "dots"),
  items: stableClass("PaginationRoot", "items"),
  label: stableClass("PaginationRoot", "label"),
};
PaginationRoot.varsResolver = varsResolverOf(paginationRootVariables, defaults, rootVariables);
PaginationRoot.extend = extend<PaginationRootProps>;
PaginationRoot.withProps = withProps(PaginationRoot);
