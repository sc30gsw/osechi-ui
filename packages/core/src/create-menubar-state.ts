import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import {
  type MenubarAnswer,
  type MenubarFocus,
  type MenubarLayout,
  type MenubarState,
  menubarStop,
} from "#/src/menubar-states.ts";
import { createShownValue } from "#/src/shown-value.ts";

export type MenubarStateOptions = {
  readonly openIndex?: number | null;
  readonly defaultOpenIndex?: number | null;
  readonly onOpenChange?: (index: number | null) => void;
  readonly loop?: boolean;
};

export type MenubarEntry = {
  readonly target: HTMLElement;
  readonly dropdown: () => HTMLElement | undefined;
  readonly isDisabled: () => boolean;
  readonly id: () => string | undefined;
};

export type MenubarBar = {
  readonly loop: Accessor<boolean>;
  readonly open: Accessor<number | null>;
  readonly active: Accessor<number>;
  readonly switches: Accessor<boolean>;
  readonly wanted: Accessor<MenubarFocus | undefined>;
  readonly isMet: (focus: MenubarFocus) => boolean;
  readonly meet: (focus: MenubarFocus) => void;
  readonly entries: Accessor<readonly MenubarEntry[]>;
  readonly add: (entry: MenubarEntry) => () => void;
  readonly sort: () => void;
  readonly now: () => MenubarState;
  readonly layout: (rightToLeft: boolean) => MenubarLayout;
  readonly follow: (answer: MenubarAnswer) => void;
};

function inPageOrder(entries: readonly MenubarEntry[]): readonly MenubarEntry[] {
  const sorted = entries.toSorted((one, other) =>
    one.target.compareDocumentPosition(other.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  return sorted.every((entry, index) => entry === entries[index]) ? entries : sorted;
}

export function createMenubarState(options: MenubarStateOptions): MenubarBar {
  const loop = () => options.loop ?? true;
  const [open, setOpen] = createShownValue<number | null>({
    value: () => options.openIndex,
    defaultValue: () => options.defaultOpenIndex,
    finalValue: null,
    onChange: (index) => options.onOpenChange?.(index),
  });
  const asked = createAskedValue(open, setOpen);
  const [entries, setEntries] = createSignal<readonly MenubarEntry[]>([]);
  const disabled = () => entries().map(({ isDisabled }) => isDisabled());
  const [active, setActive] = createSignal<number>((before = 0) => {
    asked.answered();
    return menubarStop(disabled(), { open: open(), active: before });
  });
  const { now: activeNow, ask: askActive } = createAskedValue(active, setActive);
  const [hovered, setHovered] = createSignal<number | null>((before: number | null = null) => {
    asked.answered();
    return before === open() ? before : null;
  });
  const { now: hoveredNow, ask: askHovered } = createAskedValue(hovered, setHovered);
  const [wanted, setWanted] = createSignal<MenubarFocus | undefined>((before?: MenubarFocus) => {
    asked.answered();
    return before?.menu === open() ? before : undefined;
  });
  let met: MenubarFocus | undefined;
  const change = createMemo<{ readonly from: number | null; readonly to: number | null }>(
    (before) => ({ from: before === undefined ? open() : before.to, to: open() }),
  );
  return {
    loop,
    open,
    active,
    switches: () => change().from !== null && change().to !== null,
    wanted,
    isMet: (focus) => focus === met,
    meet: (focus) => {
      met = focus;
    },
    entries,
    add: (entry) => {
      setEntries((before) => inPageOrder([...before, entry]));
      return () => setEntries((before) => before.filter((each) => each !== entry));
    },
    sort: () => setEntries(inPageOrder),
    now: () => {
      const opened = asked.now();
      const source = opened === hoveredNow() ? "hover" : "click";
      return {
        open: opened,
        source: opened === null ? null : source,
        active: activeNow(),
      };
    },
    layout: (rightToLeft) => untrack(() => ({ disabled: disabled(), loop: loop(), rightToLeft })),
    follow: (answer) => {
      const { focus } = answer;
      if (focus?.on === "target") untrack(entries)[focus.menu]?.target.focus();
      askActive(untrack(() => menubarStop(disabled(), answer)));
      setWanted(focus?.on === "target" ? undefined : focus);
      askHovered(answer.source === "hover" ? answer.open : null);
      if (answer.open !== asked.now()) asked.ask(answer.open);
    },
  };
}
