import type { JSX } from "@solidjs/web";
import {
  afterTransitions,
  carrierOf,
  createBehaviour,
  createHeldValue,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  focusAfter,
  type OpenRow,
  stableClass,
  swipeRows,
  useTheme,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import * as stylex from "@stylexjs/stylex";
import { createEffect, flush, untrack } from "solid-js";
import {
  findsAgain,
  inDocumentOrder,
  type JoinedRow,
  type SwipeActionsCarriedPart,
  SwipeActionsContext,
} from "#/src/internal-swipe-context.ts";
import { SwipeActionsAction } from "#/src/SwipeActionsAction.tsx";
import { SwipeActionsActions } from "#/src/SwipeActionsActions.tsx";
import { SwipeActionsContent } from "#/src/SwipeActionsContent.tsx";
import { SwipeActionsRow } from "#/src/SwipeActionsRow.tsx";
import type { SwipeActionsOpened } from "#/src/types.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SwipeActions: SwipeActionsProps;
  }
}

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    listStyleType: "none",
    margin: 0,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
  },
});

export type SwipeActionsProps = ElementProps<
  "ul",
  typeof styles,
  {
    /** `SwipeActions.Row` components. */
    children?: JSX.Element;
    /** What a screen reader says after the text of each row, such as `"Press the left or the right arrow for actions"`. It is not shown. */
    rowDescription: string;
    /** The row whose actions show and their side, or `null` for none. Give it with `onChange` to hold it yourself. */
    opened?: SwipeActionsOpened | null;
    /** The row that is open at first, when `opened` is not given. */
    defaultOpened?: SwipeActionsOpened | null;
    /** Called when a swipe, a key or a press asks for another open row, or for none. */
    onChange?: (opened: SwipeActionsOpened | null) => void;
  },
  SwipeActionsCarriedPart
>;

const defaults = defaultsOf<SwipeActionsProps>("SwipeActions")({});

const keyed = (opened: SwipeActionsOpened | null): OpenRow | null =>
  opened && { key: opened.value, side: opened.side };

const named = (open: OpenRow | null): SwipeActionsOpened | null =>
  open && { value: open.key, side: open.side };

function takeFocus(elements: readonly (HTMLElement | undefined)[]): void {
  elements.some((element) => {
    if (!element?.isConnected) return false;
    element.focus();
    return document.activeElement === element;
  });
}

export function SwipeActions(rawProps: SwipeActionsProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const rows = new Set<JoinedRow>();
  const unfinished = new Map<string, (row: JoinedRow) => void>();
  let list: HTMLUListElement | undefined;
  const rowOf = (key: string) => [...rows].find((row) => row.key() === key);
  const [opened, setOpened] = createHeldValue<SwipeActionsOpened | null>({
    value: () => props.opened,
    defaultValue: () => props.defaultOpened,
    finalValue: null,
    onChange: (next) => props.onChange?.(next),
  });
  const ask = (next: OpenRow | null) => {
    setOpened(named(next));
    flush();
  };
  const runsOnceGone = (key: string, run: (row: JoinedRow) => void) => {
    unfinished.set(key, run);
    flush();
    finishes(key);
  };
  const behaviour = createBehaviour(swipeRows, () => ({
    ask,
    isOff: (key) => rowOf(key)?.isOff() ?? true,
    takesFullSwipe: (key) => rowOf(key)?.takesFullSwipe() ?? false,
    onLeave: (key, side) => runsOnceGone(key, (row) => row.runFullSwipe(side)),
    regainFocus: (key) => {
      const row = rowOf(key);
      if (row) takeFocus([row.element(), ...othersAfter(row)]);
    },
    onResize: (key) => {
      if (held()?.key === key) settle();
    },
  }));
  const close = () => {
    const open = behaviour.api.swipe.open();
    if (open !== null) ask(null);
  };
  const held = () => untrack(() => keyed(opened()));
  const settle = () => untrack(() => behaviour.api.place(held()));
  createEffect(opened, settle);
  const othersAfter = (row: JoinedRow) => [
    ...focusAfter(inDocumentOrder(rows), row).map((other) => other.element()),
    list,
  ];
  const comesBack = (key: string) => {
    behaviour.api.comesBack(key);
    settle();
  };
  const finishes = (key: string) => {
    const row = rowOf(key);
    afterTransitions(row?.element(), () => {
      const run = unfinished.get(key);
      if (run === undefined) return;
      const now = rowOf(key);
      const isMadeAgain = now !== undefined && row !== undefined && !rows.has(row);
      if (isMadeAgain) {
        finishes(key);
        return;
      }
      unfinished.delete(key);
      if (now !== undefined && now === row) run(now);
      flush();
      comesBack(key);
    });
  };
  const join = (row: JoinedRow) => {
    rows.add(row);
    if (held()?.key === row.key()) settle();
    return () => {
      const element = row.element();
      const hadFocus = element?.contains(document.activeElement) ?? false;
      const next = hadFocus ? othersAfter(row) : [];
      const key = row.key();
      rows.delete(row);
      queueMicrotask(() => {
        if (rowOf(key) === undefined) {
          unfinished.delete(key);
          comesBack(key);
          if (held()?.key === key) ask(null);
        }
        if (hadFocus && !element?.isConnected) takeFocus([rowOf(key)?.element(), ...next]);
      });
    };
  };
  const { root } = createParts("SwipeActions", styles, props, {
    keep: ["children", "rowDescription", "opened", "defaultOpened", "onChange"],
    own: { role: "list", tabindex: -1 },
  });
  return (
    <ul {...root} ref={(element) => (list = element)}>
      <SwipeActionsContext
        value={{
          behaviour,
          description: () => props.rowDescription,
          close,
          leave: (key, action, isMain) => {
            if (unfinished.has(key)) return;
            const side = action.side();
            const pressed = findsAgain(action, () => rowOf(key)?.actionsOn(side) ?? []);
            behaviour.api.leave(key, side, isMain);
            runsOnceGone(key, () => pressed()?.leaveEnd()?.());
          },
          settle,
          join,
          carried: carrierOf<SwipeActionsCarriedPart>("SwipeActions", props, theme, {
            passesUnstyled: true,
          }),
        }}
      >
        {props.children}
      </SwipeActionsContext>
    </ul>
  );
}

SwipeActions.Row = SwipeActionsRow;
SwipeActions.Content = SwipeActionsContent;
SwipeActions.Actions = SwipeActionsActions;
SwipeActions.Action = SwipeActionsAction;
SwipeActions.classes = {
  root: stableClass("SwipeActions", "root"),
  row: stableClass("SwipeActions", "row"),
  content: stableClass("SwipeActions", "content"),
  actions: stableClass("SwipeActions", "actions"),
  action: stableClass("SwipeActions", "action"),
};
SwipeActions.extend = extend<SwipeActionsProps>;
SwipeActions.withProps = withProps(SwipeActions);
