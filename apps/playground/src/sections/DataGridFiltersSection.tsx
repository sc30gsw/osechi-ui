import {
  createDataGrid,
  createDataGridColumnHelper,
  createOperatorFilterFn,
  DataGrid,
  fuzzyFilter,
  numberOperators,
  type OperatorFilterValue,
  selectFilterFn,
} from "@osechi/data-grid";
import { createMemo, createSignal, For } from "solid-js";
import { Readout } from "#/src/Readout.tsx";
import { placeOnPage } from "#/src/section-order.ts";
import { peopleOf, type Person } from "#/src/sections/data-grid-component-setups.ts";
import {
  dataGridFiltersId,
  dataGridFiltersNames,
} from "#/src/sections/data-grid-filters-setups.ts";

const column = createDataGridColumnHelper<Person>();

const balanceFilterFn = createOperatorFilterFn([
  ...numberOperators,
  {
    label: "Even",
    value: "even",
    filterFn: (row, columnId) => row.getValue<number>(columnId) % 2 === 0,
    valueless: true,
  },
]);

const columns = column.columns([
  column.accessor("name", { header: "Name" }),
  column.accessor("city", { header: "City", filterFn: selectFilterFn }),
  column.accessor("balance", { header: "Balance", filterFn: balanceFilterFn }),
]);

export function DataGridFiltersSection() {
  const [search, setSearch] = createSignal("");
  const [fuzzy, setFuzzy] = createSignal(false);
  const store = createDataGrid<Person>({
    data: peopleOf(12),
    columns,
    getRowId: (person) => person.id,
    pageSize: 5,
    withFaceting: true,
    onGlobalFilterChange: setSearch,
    get globalFilter() {
      return search();
    },
    get globalFilterFn() {
      return fuzzy() ? fuzzyFilter : undefined;
    },
  });
  const city = () => store.getColumnFilterValue("city");
  const cities = createMemo(() => {
    const offered = store.getFacetedUniqueValues("city").map(({ value }) => value);
    return [...new Set([...offered, ...[city() ?? []].flat().map(String)])].toSorted();
  });
  const balance = () => store.getColumnFilterValue("balance") as OperatorFilterValue | undefined;
  const counts = () => store.getRowCounts();

  return (
    <section id={dataGridFiltersId} aria-label="Data grid filters">
      <h2>Data grid filters</h2>
      <p>
        Search every column, choose a city or give a least balance. The first page comes back when a
        filter changes.
      </p>
      <p>
        <label>
          {dataGridFiltersNames.search}{" "}
          <input value={search()} onInput={(event) => setSearch(event.currentTarget.value)} />
        </label>{" "}
        <label>
          <input type="checkbox" onChange={(event) => setFuzzy(event.currentTarget.checked)} />{" "}
          {dataGridFiltersNames.fuzzy}
        </label>{" "}
        <label>
          {dataGridFiltersNames.city}{" "}
          <select onChange={(event) => store.setColumnFilter("city", event.currentTarget.value)}>
            <option value="">{dataGridFiltersNames.everyCity}</option>
            <For each={cities()}>
              {(each) => (
                <option value={each} selected={each === city()}>
                  {each}
                </option>
              )}
            </For>
          </select>
        </label>{" "}
        <label>
          {dataGridFiltersNames.least}{" "}
          <input
            inputmode="numeric"
            value={balance()?.operator === "gte" ? String(balance()?.value) : ""}
            onInput={(event) =>
              store.setColumnFilter("balance", {
                operator: "gte",
                value: event.currentTarget.value,
              })
            }
          />
        </label>{" "}
        <label>
          <input
            type="checkbox"
            checked={balance()?.operator === "even"}
            onChange={(event) =>
              store.setColumnFilter(
                "balance",
                event.currentTarget.checked ? { operator: "even" } : undefined,
              )
            }
          />{" "}
          {dataGridFiltersNames.even}
        </label>
      </p>
      <Readout
        label={dataGridFiltersNames.counts}
        value={`${counts().filtered} of ${counts().total}, page ${store.pagination.pageIndex + 1}`}
      />
      <DataGrid<Person>
        store={store}
        withScrollArea={false}
        emptyState={({ rowCount }) => `None of ${rowCount} people match`}
      />
      <p>
        <button
          type="button"
          disabled={!store.table.getCanNextPage()}
          onClick={() => store.table.nextPage()}
        >
          {dataGridFiltersNames.nextPage}
        </button>
      </p>
    </section>
  );
}

placeOnPage(DataGridFiltersSection, 137.6);
