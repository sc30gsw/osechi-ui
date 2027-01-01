import type { JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import { BreadcrumbsDots } from "#/src/breadcrumbs-dots.tsx";
import { attributesOf, isOff, linksOf, pressInstead } from "#/src/breadcrumbs-links.ts";
import type { Row } from "#/src/breadcrumbs-rows.ts";
import { createOverflowFit } from "#/src/create-overflow-fit.ts";
import { IconButton, type IconButtonProps } from "#/src/IconButton.tsx";
import { useMenu } from "#/src/menu-context.ts";
import { Menu, type MenuProps } from "#/src/menu.tsx";
import { wholeItems } from "#/src/overflow-list-fit.ts";

export type CollapseProps = {
  readonly collapseFrom: "start" | "end";
  readonly minVisibleItems?: number;
  readonly overflowButtonProps?: IconButtonProps;
  readonly menuProps?: Omit<MenuProps, "children">;
};

function HiddenLink(props: {
  readonly link: HTMLElement | undefined;
  readonly children: JSX.Element;
}): JSX.Element {
  return (
    <Show
      when={props.link}
      keyed
      fallback={
        <Menu.Item component="div" disabled>
          {props.children}
        </Menu.Item>
      }
    >
      {(link) => (
        <Menu.Item
          {...attributesOf(link)}
          component={link.localName === "a" ? "a" : "button"}
          disabled={isOff(link)}
          onClick={(event: MouseEvent) => pressInstead(link, event)}
        >
          {props.children}
        </Menu.Item>
      )}
    </Show>
  );
}

function HiddenLinks(props: { readonly rows: readonly Row[] }) {
  const menu = useMenu("Breadcrumbs");
  const entries = createMemo(() => {
    menu.opened();
    return props.rows.flatMap(({ content }) => linksOf(content));
  });
  return (
    <For each={entries()}>{({ link, label }) => <HiddenLink link={link}>{label}</HiddenLink>}</For>
  );
}

export function CollapsedPath(props: {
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
  const { listRef, measuring, overflowRef, shown } = createOverflowFit({
    changes: () => [rows(), fewest(), fromStart(), ...props.looks()],
    fewest,
    most: total,
    rules: () => ({ collapseFrom: props.settings.collapseFrom, maxRows: 1, total: total() }),
  });
  const isHidden = (index: number) => (fromStart() ? index < total() - shown() : index >= shown());
  const hidden = () => {
    const left = rows().filter((_, index) => isHidden(index));
    return fromStart() ? left.reverse() : left;
  };
  const rest = () => (
    <Show when={shown() < total()}>
      <div
        ref={overflowRef}
        data-breadcrumbs-rest=""
        style={{ display: "flex", flex: "none", "margin-block": "-2px" }}
      >
        <Menu position={fromStart() ? "bottom-start" : "bottom-end"} {...props.settings.menuProps}>
          <Menu.Target>
            <IconButton
              variant="default"
              size={24}
              aria-label="Show collapsed breadcrumbs"
              {...props.settings.overflowButtonProps}
            >
              {props.settings.overflowButtonProps?.children ?? <BreadcrumbsDots />}
            </IconButton>
          </Menu.Target>
          <Menu.Dropdown>
            <HiddenLinks rows={hidden()} />
          </Menu.Dropdown>
        </Menu>
      </div>
    </Show>
  );
  return (
    <div
      ref={listRef}
      data-breadcrumbs-row=""
      style={{ "align-items": "center", display: "flex", "min-width": "0", width: "100%" }}
    >
      <Show when={fromStart()}>{rest()}</Show>
      <For each={rows()} keyed={(row) => row.key}>
        {(row, index) => (
          <div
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
    </div>
  );
}
