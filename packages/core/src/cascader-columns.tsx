import * as stylex from "@stylexjs/stylex";
import { createWindowEvent } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createEffect, For, onCleanup, Show, untrack } from "solid-js";
import { AccordionChevron } from "#/src/AccordionChevron.tsx";
import { type CascaderNode, type CascaderOption } from "#/src/cascader-data.ts";
import { type CascaderSafeAreaPolygonOptions, createCascaderHover } from "#/src/cascader-hover.ts";
import { pathInto } from "#/src/cascader-states.ts";
import { ComboboxOption } from "#/src/ComboboxOption.tsx";
import type { CascaderStore } from "#/src/create-cascader.ts";
import { compiledClass } from "#/src/part-sources.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { ScrollArea } from "#/src/ScrollArea.tsx";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";
import type { Style } from "#/src/styles-api.ts";
import { UnstyledButton } from "#/src/UnstyledButton.tsx";

export type CascaderColumnPart =
  | "columnsList"
  | "columnsOverflow"
  | "column"
  | "columnScroll"
  | "columnOption"
  | "columnOptionLabel"
  | "columnOptionIcon"
  | "columnOptionCheck"
  | "columnEmpty"
  | "flatOption";

export type CascaderPartOf = (
  name: CascaderColumnPart,
  given?: GivenToPart,
) => { readonly class: JSX.ClassValue; readonly style: Style | undefined };

type CascaderColumnsProps = {
  readonly store: CascaderStore;
  readonly part: CascaderPartOf;
  readonly check: (node: CascaderNode, side: "left" | "right") => JSX.Element;
  readonly isChosen: (node: CascaderNode) => boolean;
  readonly expandTrigger: "click" | "hover";
  readonly safeAreaPolygon: boolean | CascaderSafeAreaPolygonOptions;
  readonly renderOption: ((option: CascaderOption, level: number) => JSX.Element) | undefined;
  readonly columnWidth: string | undefined;
  readonly previousLevelsControlLabel: string;
  readonly nextLevelsControlLabel: string;
  readonly maxDropdownHeight: string | number;
  readonly scrollAreaProps: Omit<ScrollAreaAutosizeProps, "children"> | undefined;
  readonly nothingFoundMessage: JSX.Element;
  readonly labelledBy: string | undefined;
  readonly label: string | undefined;
  readonly unstyled: boolean | undefined;
};

const styles = stylex.create({
  list: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    rowGap: "0.25rem",
  },
});

export function CascaderColumns(props: CascaderColumnsProps): JSX.Element {
  const store = untrack(() => props.store);
  const columns = new Map<number, HTMLElement>();
  let around: HTMLDivElement | undefined;
  const opensOnHover = () => untrack(() => props.expandTrigger) === "hover";

  const hover = createCascaderHover<CascaderNode & { readonly level: number }>({
    onHover: (node) => {
      if (opensOnHover()) store.hoverOver(pathInto(node));
      else store.usePointer();
    },
    safeArea: () => opensOnHover() && untrack(() => props.safeAreaPolygon),
  });
  onCleanup(hover.stop);
  createEffect(
    () => [store.path(), store.isByKeys()] as const,
    ([, byKeys]) => hover.columnsChanged(byKeys),
  );
  createWindowEvent("mousemove", (event) => {
    const isInside = event.target instanceof Node && around?.contains(event.target) === true;
    if (hover.moved(event) && isInside) store.usePointer();
  });
  createEffect(store.field.selectedOptionId, (id) => {
    if (id === null) return;
    around?.querySelector(`[id="${id}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  });

  const levels = () => {
    const { start, end } = store.window();
    return Array.from({ length: end - start }, (_, index) => start + index);
  };
  const hovered = (node: CascaderNode, level: number) => Object.assign({ level }, node);
  const isOnThePath = (node: CascaderNode, level: number) => store.path()[level] === node.value;
  const isCurrent = (node: CascaderNode) => store.isByKeys() && store.current()?.key === node.key;
  const parentOf = (level: number) =>
    store.columns()[level - 1]?.find((node) => isOnThePath(node, level - 1));

  const control = (side: "start" | "end") => {
    const label = () =>
      side === "start" ? props.previousLevelsControlLabel : props.nextLevelsControlLabel;
    return (
      <UnstyledButton
        {...props.part("columnsOverflow")}
        data-position={side}
        tabindex={-1}
        unstyled={props.unstyled}
        aria-label={label()}
        title={label()}
        onMouseDown={(event) => event.preventDefault()}
        onClick={side === "start" ? store.showEarlier : store.showLater}
      >
        <AccordionChevron unstyled={props.unstyled} />
      </UnstyledButton>
    );
  };

  const option = (node: () => CascaderNode, level: number) => (
    <ComboboxOption
      {...props.part("columnOption")}
      id={store.idOf(node())}
      value={node().key}
      active={props.isChosen(node())}
      disabled={node().disabled}
      selected={isCurrent(node())}
      unstyled={props.unstyled}
      mod={{ inPath: isOnThePath(node(), level) && level < store.path().length - 1 }}
      onMouseEnter={(event) => {
        if (!node().disabled) hover.entered(hovered(node(), level), event);
      }}
      onMouseLeave={(event) => {
        const next = isOnThePath(node(), level) ? columns.get(level + 1) : undefined;
        hover.left(hovered(node(), level), event, next);
      }}
    >
      {props.check(node(), "left")}
      <span {...props.part("columnOptionLabel")}>
        {props.renderOption?.(node().option, level) ?? node().option.label ?? node().value}
      </span>
      {props.check(node(), "right")}
      <Show when={node().children.length > 0}>
        <span {...props.part("columnOptionIcon")}>
          <AccordionChevron unstyled={props.unstyled} />
        </span>
      </Show>
    </ComboboxOption>
  );

  return (
    <div
      {...props.part("columnsList")}
      ref={(element) => {
        around = element;
      }}
      role="presentation"
      onMouseLeave={() => {
        hover.stop();
        if (opensOnHover() && !hover.isHeldByTheKeys()) store.followTheValue();
      }}
    >
      <Show when={store.window().before > 0}>{control("start")}</Show>
      <For each={levels()} keyed={(level) => level}>
        {(shownLevel) => {
          const level = untrack(shownLevel);
          const nodes = () => store.columns()[level] ?? [];
          onCleanup(() => columns.delete(level));
          return (
            <div
              {...props.part("column", () => ({
                style: { "--cascader-column-width": props.columnWidth },
              }))}
              ref={(element) => columns.set(level, element)}
              data-last={level === store.columns().length - 1 ? "true" : undefined}
            >
              <ScrollArea.Autosize
                mah={props.maxDropdownHeight}
                type="scroll"
                scrollbarSize="var(--combobox-padding)"
                offsetScrollbars="y"
                unstyled={props.unstyled}
                {...props.scrollAreaProps}
                {...props.part("columnScroll")}
              >
                <div
                  id={store.columnId(level)}
                  role="listbox"
                  tabindex={-1}
                  class={props.unstyled ? undefined : compiledClass(styles.list)}
                  aria-labelledby={level === 0 ? props.labelledBy : undefined}
                  aria-label={level === 0 ? props.label : parentOf(level)?.text}
                >
                  <For
                    each={nodes()}
                    keyed={(node) => node.key}
                    fallback={<div {...props.part("columnEmpty")}>{props.nothingFoundMessage}</div>}
                  >
                    {(node) => option(node, level)}
                  </For>
                </div>
              </ScrollArea.Autosize>
            </div>
          );
        }}
      </For>
      <Show when={store.window().after > 0}>{control("end")}</Show>
    </div>
  );
}
