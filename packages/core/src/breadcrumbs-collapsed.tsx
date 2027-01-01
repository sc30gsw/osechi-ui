import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { BreadcrumbsDots } from "#/src/breadcrumbs-dots.tsx";
import {
  attributesOf,
  type CrumbLink,
  isOff,
  linksOf,
  pressTheLink,
} from "#/src/breadcrumbs-links.ts";
import type { Row } from "#/src/breadcrumbs-rows.ts";
import { createOverflowFit } from "#/src/create-overflow-fit.ts";
import { IconButton, type IconButtonProps } from "#/src/IconButton.tsx";
import { Menu, type MenuProps } from "#/src/menu.tsx";
import { wholeItems } from "#/src/overflow-list-fit.ts";

export type CollapseProps = {
  readonly collapseFrom: "start" | "end";
  readonly minVisibleItems?: number;
  readonly overflowButtonProps?: IconButtonProps;
  readonly unstyled?: boolean;
  readonly menuProps?: Omit<MenuProps, "children">;
};

function HiddenLink(props: { readonly entry: CrumbLink }): JSX.Element {
  const label = () => props.entry.label as JSX.Element;
  return (
    <Show
      when={props.entry.link}
      fallback={
        <Menu.Item component="div" disabled>
          {label()}
        </Menu.Item>
      }
    >
      {(link) => (
        <Menu.Item
          {...attributesOf(props.entry)}
          component={link().localName === "a" ? "a" : "button"}
          disabled={isOff(props.entry)}
          onClick={(event: MouseEvent) => pressTheLink(link(), event)}
        >
          {label()}
        </Menu.Item>
      )}
    </Show>
  );
}

const isHiddenContent = ({ target }: MutationRecord) => {
  const element = target instanceof Element ? target : target.parentElement;
  return element?.closest("[data-breadcrumb]")?.getClientRects().length === 0;
};

function createHiddenChanges(list: () => HTMLElement | undefined) {
  const [changes, setChanges] = createSignal(0);
  onSettled(() => {
    const element = list();
    if (element === undefined) return undefined;
    const observer = new MutationObserver((records) => {
      if (records.some(isHiddenContent)) setChanges((last) => last + 1);
    });
    observer.observe(element, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  });
  return changes;
}

export function CollapsedPath(props: {
  readonly list: () => HTMLElement | undefined;
  readonly path: () => readonly Row[];
  readonly settings: CollapseProps;
  readonly looks: () => readonly unknown[];
  readonly breadcrumb: (row: () => Row) => JSX.Element;
  readonly separator: () => JSX.Element;
}) {
  const rows = createMemo(() => props.path());
  const total = () => rows().length;
  const fromStart = () => props.settings.collapseFrom === "start";
  const fewest = () => Math.min(total(), wholeItems(props.settings.minVisibleItems));
  const hiddenChanges = createHiddenChanges(() => props.list());
  const { measuring, overflowRef, shown } = createOverflowFit({
    changes: () => [rows(), hiddenChanges(), fewest(), fromStart(), ...props.looks()],
    list: () => props.list(),
    fewest,
    most: total,
    rules: () => ({ collapseFrom: props.settings.collapseFrom, maxRows: 1, total: total() }),
  });
  const isHidden = (index: number) => (fromStart() ? index < total() - shown() : index >= shown());
  const hidden = () => {
    const left = rows().filter((_, index) => isHidden(index));
    return fromStart() ? left.reverse() : left;
  };
  const entries = () => {
    hiddenChanges();
    return hidden().flatMap(({ content, key }) =>
      linksOf(content).map((entry) => ({ ...entry, key: entry.link ?? key })),
    );
  };
  const rest = () => (
    <Show when={shown() < total()}>
      <div
        ref={overflowRef}
        data-breadcrumbs-rest=""
        style={{ display: "flex", flex: "none", "margin-block": "-2px" }}
      >
        <Menu
          position={fromStart() ? "bottom-start" : "bottom-end"}
          unstyled={props.settings.unstyled}
          {...props.settings.menuProps}
        >
          <Menu.Target>
            <IconButton
              variant="default"
              size={24}
              unstyled={props.settings.unstyled}
              aria-label="Show collapsed breadcrumbs"
              {...props.settings.overflowButtonProps}
            >
              {props.settings.overflowButtonProps?.children ?? <BreadcrumbsDots />}
            </IconButton>
          </Menu.Target>
          <Menu.Dropdown>
            <For each={entries()} keyed={({ key }) => key}>
              {(entry) => <HiddenLink entry={entry()} />}
            </For>
          </Menu.Dropdown>
        </Menu>
      </div>
    </Show>
  );
  return (
    <>
      <Show when={fromStart()}>{rest()}</Show>
      <For each={rows()} keyed={(row) => row.key}>
        {(row, index) => (
          <div
            data-breadcrumbs-item=""
            style={{
              "align-items": "center",
              display: isHidden(index()) && !measuring() ? "none" : "flex",
              flex: "none",
            }}
          >
            <Show when={fromStart() && index() > 0}>{props.separator()}</Show>
            {props.breadcrumb(row)}
            <Show when={!fromStart() && index() < total() - 1}>{props.separator()}</Show>
          </div>
        )}
      </For>
      <Show when={!fromStart()}>{rest()}</Show>
    </>
  );
}
