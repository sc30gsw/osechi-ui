import { type JSX, isServer } from "@solidjs/web";
import { children, createMemo, merge, omit, untrack } from "solid-js";
import { isNoTab } from "#/src/headless.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { attachProps, soleOf } from "#/src/sole-element.ts";

/** @public */
export type PopoverTargetChildProps = {
  readonly id: string | undefined;
  readonly class: JSX.ClassValue;
  readonly ref: ((element: HTMLElement) => void)[];
  readonly "aria-haspopup": JSX.AriaAttributes["aria-haspopup"];
  readonly "aria-expanded": "true" | "false" | undefined;
  readonly "aria-controls": string | undefined;
};

/** @public */
export type PopoverTargetProps = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "children" | "class" | "style" | "id" | "ref"
> & {
  /** The element that opens the Popover, or a function that is given its props and spreads them on the element it returns. The server's HTML of an element has no ARIA attributes: the browser adds them once the page runs. That of a function has them. */
  children: JSX.Element | ((props: PopoverTargetChildProps) => JSX.Element);
  /** Goes on the element next to its own classes. */
  class?: JSX.ClassValue;
  /** The `aria-haspopup` of the element, `dialog` unless given. */
  popupType?: "dialog" | "menu" | "listbox" | "tree" | "grid";
};

const defaults = defaultsOf<PopoverTargetProps>("PopoverTarget")({ popupType: "dialog" });

type TargetRender = (props: PopoverTargetChildProps) => JSX.Element;

function isRender(child: PopoverTargetProps["children"]): child is TargetRender {
  return typeof child === "function" && child.length > 0;
}

const refusal =
  "Popover.Target takes one element, a component that renders one, or a function that returns one. Text, a number, a fragment and several elements are not supported.";

const writtenBySdk: ReadonlySet<PropertyKey> = new Set([
  "type",
  "id",
  "aria-haspopup",
  "aria-expanded",
  "aria-controls",
]);

function bindTarget(
  popover: ReturnType<typeof usePopover>,
  given: Omit<PopoverTargetProps, "children" | "popupType">,
  popupType: () => PopoverTargetProps["popupType"],
): PopoverTargetChildProps {
  const { root } = popover.behaviour.bind(
    {
      root: merge(given, {
        get id() {
          return popover.targetId();
        },
      }),
      part: () => ({}),
    },
    {
      root: {
        slot: "trigger",
        own: { ref: popover.floating.setTarget },
        hears: isNoTab,
        bindsInThePage: { leaving: ["type", "id", "role", "tabindex"] },
      },
    },
  );
  const roles = () =>
    popover.look.withRoles
      ? {
          get id() {
            return popover.targetId();
          },
          get "aria-haspopup"() {
            return popupType();
          },
          get "aria-expanded"() {
            return popover.opened() ? "true" : "false";
          },
          get "aria-controls"() {
            return popover.opened() ? popover.dropdownId() : undefined;
          },
        }
      : {};
  return merge(
    given,
    omit(root, (name) => writtenBySdk.has(name)),
    roles,
  ) as unknown as PopoverTargetChildProps;
}

/** @public */
export function PopoverTarget(rawProps: PopoverTargetProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const popover = usePopover("Popover.Target");
  const bound = bindTarget(popover, omit(props, "children", "popupType"), () => props.popupType);
  const given = createMemo(() => props.children);
  const target = children(() => {
    const child = given();
    return isRender(child) ? child(bound) : child;
  });
  const prepared = createMemo(() => {
    const rendered = target();
    const element = soleOf(rendered, refusal);
    if (!isServer && !isRender(given()) && element instanceof Element) {
      untrack(() => attachProps(element, bound));
    }
    return rendered;
  });
  return <>{prepared()}</>;
}

PopoverTarget.extend = extend<PopoverTargetProps>;
PopoverTarget.withProps = withProps(PopoverTarget);
