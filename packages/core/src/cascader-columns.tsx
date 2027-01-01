import * as stylex from "@stylexjs/stylex";
import { createWindowEvent } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, For, onCleanup, Show, untrack } from "solid-js";
import { AccordionChevron } from "#/src/AccordionChevron.tsx";
import { type CascaderNode, type CascaderOption } from "#/src/cascader-data.ts";
import { type CascaderSafeAreaPolygonOptions, createCascaderHover } from "#/src/cascader-hover.ts";
import { labelOf } from "#/src/cascader-label.ts";
import { pathInto } from "#/src/cascader-states.ts";
import { ComboboxOption } from "#/src/ComboboxOption.tsx";
import type { CascaderStore } from "#/src/create-cascader.ts";
import { compiledClass } from "#/src/part-sources.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { OptionsScrollArea } from "#/src/options-scroll-area.tsx";
import type { ScrollAreaAutosizeProps } from "#/src/ScrollAreaAutosize.tsx";
import { scrollSideways } from "#/src/scroll-sideways.ts";
import type { Style } from "#/src/styles-api.ts";
import { stableClass } from "#/src/stable-class.ts";
import { UnstyledButton } from "#/src/UnstyledButton.tsx";

const columnParts = [
  "columnsList",
  "columnsOverflow",
  "column",
  "columnScroll",
  "columnOption",
  "columnOptionLabel",
  "columnOptionIcon",
  "columnOptionCheck",
  "columnEmpty",
  "flatOption",
] as const;

export type CascaderColumnPart = (typeof columnParts)[number];

export const cascaderColumnClasses = Object.fromEntries(
  columnParts.map((part) => [part, stableClass("Cascader", part)]),
) as { readonly [Part in CascaderColumnPart]: string };

type CascaderPartOf = (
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

  const hover = createCascaderHover<CascaderNode>({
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
  const bringIntoView = (level: number) => {
    const column = columns.get(level);
    if (around !== undefined && column !== undefined) scrollSideways(around, column);
  };
  const bringTheNewest = () => bringIntoView(untrack(store.window).end - 1);
  const firstShown = createMemo(() => store.window().start);
  createEffect(firstShown, (start, before) => {
    if (before !== undefined && start < before) bringIntoView(start);
    else bringTheNewest();
  });
  const columnsThere = createMemo(() => JSON.stringify([store.columns().length, store.path()]));
  createEffect(columnsThere, (there, before) => {
    if (there === before) return;
    if (!opensOnHover() || untrack(store.isByKeys)) bringTheNewest();
  });
  createEffect(store.field.dropdownOpened, (opened) => {
    if (opened) bringTheNewest();
  });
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
  const isOnThePath = ({ level, value }: CascaderNode) => store.path()[level] === value;
  const isCurrent = (node: CascaderNode) => store.isByKeys() && store.current()?.key === node.key;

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
        <AccordionChevron
          style={{ transform: "rotate(var(--cascader-control-turn))" }}
          unstyled={props.unstyled}
        />
      </UnstyledButton>
    );
  };

  const option = (node: () => CascaderNode) => (
    <ComboboxOption
      {...props.part("columnOption")}
      id={store.idOf(node())}
      value={node().key}
      active={props.isChosen(node())}
      disabled={node().disabled}
      selected={isCurrent(node())}
      unstyled={props.unstyled}
      mod={{ inPath: isOnThePath(node()) && node().level < store.path().length - 1 }}
      onMouseEnter={(event) => {
        if (!node().disabled) hover.entered(node(), event);
      }}
      onMouseLeave={(event) => {
        const next = isOnThePath(node()) ? columns.get(node().level + 1) : undefined;
        hover.left(node(), event, next);
      }}
    >
      {props.check(node(), "left")}
      <span {...props.part("columnOptionLabel")}>
        {props.renderOption?.(node().option, node().level) ?? labelOf(node())}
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
      <Show when={store.window().start > 0}>{control("start")}</Show>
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
              <OptionsScrollArea
                maxDropdownHeight={props.maxDropdownHeight}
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
                  aria-label={level === 0 ? props.label : store.along()[level - 1]?.text}
                >
                  <For
                    each={nodes()}
                    keyed={(node) => node.key}
                    fallback={<div {...props.part("columnEmpty")}>{props.nothingFoundMessage}</div>}
                  >
                    {option}
                  </For>
                </div>
              </OptionsScrollArea>
            </div>
          );
        }}
      </For>
      <Show when={store.window().after > 0}>{control("end")}</Show>
    </div>
  );
}
