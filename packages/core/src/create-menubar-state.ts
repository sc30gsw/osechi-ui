import { type Accessor, createMemo, createSignal, untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import {
  type MenubarAnswer,
  type MenubarItemFocus,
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
  readonly isShut: () => boolean;
  readonly id: () => string | undefined;
};

export type MenubarBar = {
  readonly loop: Accessor<boolean>;
  readonly open: Accessor<number | null>;
  readonly active: Accessor<number>;
  readonly switches: Accessor<boolean>;
  readonly wanted: Accessor<MenubarItemFocus | undefined>;
  readonly entries: Accessor<readonly MenubarEntry[]>;
  readonly add: (entry: MenubarEntry) => () => void;
  readonly sort: () => void;
  readonly now: () => MenubarState;
  readonly disabledNow: () => readonly boolean[];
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
  const [given, setGiven] = createShownValue<number | null>({
    value: () => options.openIndex,
    defaultValue: () => options.defaultOpenIndex,
    finalValue: null,
    onChange: (index) => options.onOpenChange?.(index),
  });
  const asked = createAskedValue(given, setGiven);
  const [entries, setEntries] = createSignal<readonly MenubarEntry[]>([]);
  const isShut = (menu: number | null) => menu !== null && entries()[menu]?.isShut() === true;
  const unlessShut = (menu: number | null) => (isShut(menu) ? null : menu);
  const open = () => unlessShut(given());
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
  const [wanted, setWanted] = createSignal<MenubarItemFocus | undefined>(
    (before?: MenubarItemFocus) => {
      asked.answered();
      return before?.menu === open() ? before : undefined;
    },
  );
  const change = createMemo<{ readonly from: number | null; readonly to: number | null }>(
    (before) => ({ from: before === undefined ? open() : before.to, to: open() }),
  );
  return {
    loop,
    open,
    active,
    switches: () => change().from !== null && change().to !== null,
    wanted,
    entries,
    add: (entry) => {
      setEntries((before) => inPageOrder([...before, entry]));
      return () => setEntries((before) => before.filter((each) => each !== entry));
    },
    sort: () => setEntries(inPageOrder),
    now: () => {
      const opened = untrack(() => unlessShut(asked.now()));
      const source = opened === hoveredNow() ? "hover" : "click";
      return {
        open: opened,
        source: opened === null ? null : source,
        active: activeNow(),
      };
    },
    disabledNow: () => untrack(disabled),
    layout: (rightToLeft) => untrack(() => ({ disabled: disabled(), loop: loop(), rightToLeft })),
    follow: (answer) => {
      if (untrack(() => isShut(answer.open))) return;
      const { focus } = answer;
      if (focus?.on === "target") untrack(entries)[focus.menu]?.target.focus();
      askActive(untrack(() => menubarStop(disabled(), answer)));
      setWanted(focus?.on === "target" ? undefined : focus);
      askHovered(answer.source === "hover" ? answer.open : null);
      if (answer.open !== asked.now()) asked.ask(answer.open);
    },
  };
}
