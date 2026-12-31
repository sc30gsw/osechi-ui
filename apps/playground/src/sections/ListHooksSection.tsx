import { createPagination, createRovingIndex, createSelection } from "@osechi/primitives";
import { createMemo, createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import { listHooksNames, pageCount, rowsOn, textStyles } from "#/src/sections/list-hooks-setups.ts";

function TextStyles() {
  const [disablesItalic, setDisablesItalic] = createSignal(false);
  const isDisabled = (index: number) => disablesItalic() && textStyles[index] === "Italic";
  const { focusedIndex, getItemProps } = createRovingIndex({
    total: textStyles.length,
    isItemDisabled: isDisabled,
  });
  return (
    <div role="group" aria-label="createRovingIndex">
      <label>
        <input
          type="checkbox"
          checked={disablesItalic()}
          onChange={(event) => setDisablesItalic(event.currentTarget.checked)}
        />
        {listHooksNames.disablesItalic}
      </label>
      <div role="toolbar" aria-label={listHooksNames.toolbar} class="region">
        <For each={textStyles}>
          {(name, index) => (
            <button
              type="button"
              aria-disabled={isDisabled(index()) ? "true" : undefined}
              {...getItemProps({ index: index() })}
            >
              {name}
            </button>
          )}
        </For>
      </div>
      <p>
        Tab enters at:{" "}
        <output data-testid={listHooksNames.tabStop}>{textStyles[focusedIndex()]}</output>
      </p>
    </div>
  );
}

function Invoices() {
  const { range, active, total, setPage, next, previous, first, last } = createPagination({
    total: pageCount,
  });
  const rows = createMemo(() => rowsOn(active()));
  const [selection, { toggle, setSelection, resetSelection, isAllSelected, isSomeSelected }] =
    createSelection({ data: rows });
  const toggleEveryRow = () => {
    const others = selection().filter((row) => !rows().includes(row));
    setSelection(isAllSelected() ? others : [...others, ...rows()]);
  };
  return (
    <>
      <div role="group" aria-label="createSelection">
        <label>
          <input
            type="checkbox"
            checked={isAllSelected()}
            prop:indeterminate={isSomeSelected() && !isAllSelected()}
            onChange={toggleEveryRow}
          />
          {listHooksNames.everyRow}
        </label>
        <ul class="region">
          <For each={rows()}>
            {(row) => (
              <li>
                <label>
                  <input
                    type="checkbox"
                    checked={selection().includes(row)}
                    onChange={() => toggle(row)}
                  />
                  {row}
                </label>
              </li>
            )}
          </For>
        </ul>
        <button type="button" onClick={resetSelection}>
          {listHooksNames.clear}
        </button>
        <p>
          Selected:{" "}
          <output data-testid={listHooksNames.selected}>{selection().join(", ") || "none"}</output>
        </p>
      </div>
      <div role="group" aria-label="createPagination">
        <nav aria-label={listHooksNames.pages}>
          <button type="button" onClick={first}>
            {listHooksNames.first}
          </button>
          <button type="button" onClick={previous}>
            {listHooksNames.previous}
          </button>
          <For each={range()}>
            {(item) =>
              item === "dots" ? (
                <span> … </span>
              ) : (
                <button
                  type="button"
                  aria-current={item === active() ? "page" : undefined}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              )
            }
          </For>
          <button type="button" onClick={next}>
            {listHooksNames.next}
          </button>
          <button type="button" onClick={last}>
            {listHooksNames.last}
          </button>
        </nav>
        <p>
          Page <output data-testid={listHooksNames.shownPage}>{active()}</output> of {total()}
        </p>
      </div>
    </>
  );
}

export function ListHooksSection() {
  return (
    <section id="list-hooks" aria-labelledby="list-hooks-heading">
      <h2 id="list-hooks-heading">List hooks</h2>
      <TextStyles />
      <Invoices />
    </section>
  );
}

placeOnPage(ListHooksSection, 410);
