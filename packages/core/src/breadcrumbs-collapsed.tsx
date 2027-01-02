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
import { leastTarget } from "#/src/breadcrumbs-target.ts";
import { breadcrumbsVariables } from "#/src/Breadcrumbs.variables.ts";
import type { OsechiColor } from "#/src/colors.ts";
import { createOverflowFit } from "#/src/create-overflow-fit.ts";
import { IconButton, type IconButtonProps } from "#/src/IconButton.tsx";
import { Menu, type MenuProps } from "#/src/menu.tsx";
import { wholeItems } from "#/src/overflow-list-fit.ts";
import { resolveVariables } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { useTheme } from "#/src/theme-context.ts";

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

function isHiddenContent(line: HTMLElement, { target }: MutationRecord): boolean {
  const element = target instanceof Element ? target : target.parentElement;
  const item = element?.closest<HTMLElement>("[data-breadcrumbs-item]");
  return (
    element !== item &&
    element?.closest("[data-breadcrumbs-line]") === line &&
    item?.parentElement === line &&
    item.style.display === "none"
  );
}

function createHiddenChanges(line: () => HTMLElement | undefined) {
  const [changes, setChanges] = createSignal(0);
  onSettled(() => {
    const element = line();
    if (element === undefined) return undefined;
    const observer = new MutationObserver((records) => {
      if (records.some((record) => isHiddenContent(element, record)))
        setChanges((last) => last + 1);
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
  readonly path: () => readonly Row[];
  readonly settings: CollapseProps;
  readonly looks: () => readonly unknown[];
  readonly breadcrumb: (row: () => Row) => JSX.Element;
  readonly separator: () => JSX.Element;
}) {
  let line: HTMLElement | undefined;
  const theme = useTheme();
  const target = createMemo(() =>
    resolveVariables(
      breadcrumbsVariables,
      { "bc-target": leastTarget },
      undefined,
      () => props.settings.unstyled === true,
      theme(),
    ),
  );
  const rows = createMemo(() => props.path());
  const total = () => rows().length;
  const fromStart = () => props.settings.collapseFrom === "start";
  const fewest = () => Math.min(total(), wholeItems(props.settings.minVisibleItems));
  const hiddenChanges = createHiddenChanges(() => line);
  const { measuring, overflowRef, settled, shown } = createOverflowFit({
    changes: () => [rows(), hiddenChanges(), fewest(), fromStart(), ...props.looks()],
    list: () => line,
    fewest,
    most: total,
    rules: () => ({ collapseFrom: props.settings.collapseFrom, maxRows: 1, total: total() }),
  });
  const isHidden = (index: number, count: number) =>
    fromStart() ? index < total() - count : index >= count;
  const hidden = () => {
    const left = rows().filter((_, index) => isHidden(index, settled()));
    return fromStart() ? left.reverse() : left;
  };
  const entries = () => {
    hiddenChanges();
    return hidden().flatMap(({ content, key }) =>
      linksOf(content).map((entry) => ({ ...entry, key: entry.link ?? key })),
    );
  };
  const isButtonUnstyled = () =>
    Boolean(props.settings.overflowButtonProps?.unstyled ?? props.settings.unstyled);
  const buttonVariant = () => props.settings.overflowButtonProps?.variant ?? "subtle";
  const buttonColor = (): OsechiColor | undefined => {
    const given = props.settings.overflowButtonProps?.color;
    if (given !== undefined) return given;
    return buttonVariant() === "subtle" ? "currentColor" : undefined;
  };
  const buttonShape = (): Pick<IconButtonProps, "bd" | "h" | "mih"> => {
    if (isButtonUnstyled()) return {};
    return {
      ...(buttonVariant() === "subtle" && { bd: `1px solid ${tokens["--osechi-color-border"]}` }),
      ...(props.settings.overflowButtonProps?.size === undefined && { h: "1rem", mih: 0 }),
    };
  };
  const rest = () => (
    <Show when={shown() < total()}>
      <div
        ref={overflowRef}
        class={[...target().classes]}
        style={{ ...target().properties, display: "contents" }}
      >
        <Menu
          position={fromStart() ? "bottom-start" : "bottom-end"}
          unstyled={props.settings.unstyled}
          {...props.settings.menuProps}
        >
          <div
            data-breadcrumbs-rest={props.settings.collapseFrom}
            data-styled={isButtonUnstyled() ? undefined : ""}
            style={{ display: "flex", flex: "none", "margin-block": "-2px" }}
          >
            <Menu.Target>
              <IconButton
                {...buttonShape()}
                size={24}
                unstyled={props.settings.unstyled}
                aria-label="Show collapsed breadcrumbs"
                {...props.settings.overflowButtonProps}
                variant={buttonVariant()}
                color={buttonColor()}
              >
                {props.settings.overflowButtonProps?.children ?? <BreadcrumbsDots />}
              </IconButton>
            </Menu.Target>
          </div>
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
    <div
      ref={(element) => (line = element)}
      data-breadcrumbs-line=""
      style={{ "align-items": "center", display: "flex", "min-width": "0", width: "100%" }}
    >
      <Show when={fromStart()}>{rest()}</Show>
      <For each={rows()} keyed={(row) => row.key}>
        {(row, index) => (
          <div
            data-breadcrumbs-item=""
            class={[...target().classes]}
            style={{
              ...target().properties,
              "align-items": "center",
              display: isHidden(index(), shown()) && !measuring() ? "none" : "flex",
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
