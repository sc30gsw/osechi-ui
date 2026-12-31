import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridRowSelection,
  type DataGridSize,
} from "@osechi/data-grid";
import { createSignal, createStore, For } from "solid-js";
import { Readout } from "#/src/Readout.tsx";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dataGridComponentId,
  dataGridComponentNames,
  gridSizes,
  type Invoice,
  invoices,
  pageSizes,
  peopleCounts,
  peopleOf,
  type Person,
} from "#/src/sections/data-grid-component-setups.ts";

const column = createDataGridColumnHelper<Person>();

const columns = column.columns([
  column.accessor("name", { header: "Name", size: 180, enableSorting: true }),
  column.accessor("city", { header: "City", size: 140, enableSorting: true }),
  column.accessor("balance", { header: "Balance", enableSorting: true, meta: { align: "end" } }),
]);

const invoiceColumn = createDataGridColumnHelper<Invoice>();

const invoiceColumns = invoiceColumn.columns([
  invoiceColumn.accessor("number", { header: "Number", size: 110, enableSorting: true }),
  invoiceColumn.accessor("note", { header: "Note", size: 160 }),
  invoiceColumn.accessor("total", {
    header: "Total",
    size: 110,
    enableSorting: true,
    meta: { align: "end" },
  }),
]);

const choiceColumns = invoiceColumn.columns([
  invoiceColumn.accessor("number", { header: "Number", size: 110 }),
  invoiceColumn.accessor("total", { header: "Total" }),
]);

const initialCount = peopleCounts[1];
const initialSize = gridSizes[1];

export function DataGridComponentSection() {
  const [people, setPeople] = createStore(peopleOf(Number(initialCount)));
  const [size, setSize] = createSignal<DataGridSize>(initialSize);
  const [striped, setStriped] = createSignal(false);
  const [columnBorders, setColumnBorders] = createSignal(false);
  const [pressed, setPressed] = createSignal("none");
  const [plain, setPlain] = createSignal(false);
  const [touched, setTouched] = createSignal("none");
  const [oneRow, setOneRow] = createSignal(false);
  const [rowSelection, setRowSelection] = createSignal<DataGridRowSelection>({});
  const store = createDataGrid<Person>({
    data: people,
    columns,
    getRowId: (person) => person.id,
    get size() {
      return size();
    },
  });
  const invoiceStore = createDataGrid<Invoice>({
    data: invoices,
    columns: choiceColumns,
    getRowId: (invoice) => invoice.number,
    withRowNumbers: true,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: (row) => row.original.total > 10,
    get enableMultiRowSelection() {
      return !oneRow();
    },
    get rowSelection() {
      return rowSelection();
    },
  });
  const [staff, setStaff] = createSignal<readonly Person[]>(peopleOf(12));
  const [pageSize, setPageSize] = createSignal<number>(pageSizes[0]);
  const pagedStore = createDataGrid<Person>({
    data: staff,
    columns,
    getRowId: (person) => person.id,
    withRowNumbers: true,
    withRowSelection: true,
    get pageSize() {
      return pageSize();
    },
  });
  const pay = () =>
    setPeople((draft) => {
      const third = draft[2];
      if (third) third.balance += 100;
    });

  const remove = (id: string) =>
    setPeople((draft) => {
      const place = draft.findIndex((person) => person.id === id);
      if (place !== -1) draft.splice(place, 1);
    });

  return (
    <section id={dataGridComponentId} aria-label="Data grid component">
      <h2>Data grid component</h2>
      <p>
        <label for="grid-of-people-people">{dataGridComponentNames.people}</label>{" "}
        <select
          id="grid-of-people-people"
          onChange={(event) => {
            const count = Number(event.currentTarget.value);
            setPeople(() => peopleOf(count));
          }}
        >
          <For each={peopleCounts}>
            {(count) => <option selected={count === initialCount}>{count}</option>}
          </For>
        </select>{" "}
        <label for="grid-of-people-size">{dataGridComponentNames.size}</label>{" "}
        <select
          id="grid-of-people-size"
          onChange={(event) => {
            const chosen = gridSizes.find((each) => each === event.currentTarget.value);
            setSize(chosen ?? initialSize);
          }}
        >
          <For each={gridSizes}>
            {(each) => <option selected={each === initialSize}>{each}</option>}
          </For>
        </select>{" "}
        <label>
          <input type="checkbox" onChange={(event) => setStriped(event.currentTarget.checked)} />{" "}
          {dataGridComponentNames.striped}
        </label>{" "}
        <label>
          <input
            type="checkbox"
            onChange={(event) => setColumnBorders(event.currentTarget.checked)}
          />{" "}
          {dataGridComponentNames.columnBorders}
        </label>{" "}
        <button type="button" onClick={pay}>
          {dataGridComponentNames.pay}
        </button>
      </p>
      <p>
        A press on a header sorts the people, and Shift with a press adds a column. Tab enters the
        rows. The arrow keys, Home and End move over them, Enter presses one, Delete removes it and
        Escape leaves.
      </p>
      <Readout label={dataGridComponentNames.pressed} value={pressed()} />
      <DataGrid<Person>
        store={store}
        height={240}
        highlightOnHover
        striped={striped()}
        withColumnBorders={columnBorders()}
        emptyState="No people yet"
        getRowProps={(row) => ({
          onKeyDown: (event) => {
            if (event.key === "Delete" && event.target === event.currentTarget) remove(row.id);
          },
        })}
        onRowClick={(row) => setPressed(row.original.name)}
      />
      <h3>{dataGridComponentNames.invoices}</h3>
      <p>
        <label>
          <input type="checkbox" onChange={(event) => setPlain(event.currentTarget.checked)} />{" "}
          {dataGridComponentNames.plain}
        </label>
      </p>
      <Readout label={dataGridComponentNames.touched} value={touched()} />
      <DataGrid<Invoice>
        ref={refOf("DataGrid")}
        data={invoices}
        columns={invoiceColumns}
        size="md"
        radius="md"
        borderColor="teal.4"
        striped="even"
        stripedColor="teal.1"
        highlightOnHover
        highlightOnHoverColor="teal.2"
        tableLayout="auto"
        textOverflow="wrap"
        tabularNums
        minHeight={180}
        sortIndicator="always"
        sortIndicatorPosition="inline"
        sortedIcon="▼"
        unsortedIcon={() => <span>↕</span>}
        withTableBorder={!plain()}
        withRowBorders={plain() ? false : "subtle"}
        withScrollArea={!plain()}
        scrollAreaProps={{ type: "auto" }}
        getRowProps={(row) => ({ title: row.original.note })}
        onCellClick={(cell) => setTouched(`cell ${cell.column.id}`)}
        onRowDoubleClick={(row) => setTouched(`twice ${row.original.number}`)}
      />
      <h3>{dataGridComponentNames.choice}</h3>
      <p>
        A press on a row selects it, with Ctrl or Command it joins the others, and with Shift every
        row up to it does. An invoice below 10 cannot be selected.
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            onChange={(event) => {
              setOneRow(event.currentTarget.checked);
              setRowSelection({});
            }}
          />{" "}
          {dataGridComponentNames.oneRow}
        </label>
      </p>
      <Readout
        label={dataGridComponentNames.selected}
        value={Object.keys(rowSelection()).toSorted().join(", ") || "none"}
      />
      <DataGrid<Invoice>
        store={invoiceStore}
        labels={{ selectAll: "Select all invoices", selectRow: "Select invoice", rowNumber: "Nr" }}
        selectOnRowClick
        selectionHitArea={10}
        withColumnBorders="data"
        withScrollArea={false}
      />
      <h3>{dataGridComponentNames.pages}</h3>
      <p>
        The box of the header selects the rows of the page. A sort or a new person shows the first
        page again, and another number of rows keeps the first row in view.
      </p>
      <p>
        <label for="grid-of-people-page-size">{dataGridComponentNames.pageSize}</label>{" "}
        <select
          id="grid-of-people-page-size"
          onChange={(event) => setPageSize(Number(event.currentTarget.value))}
        >
          <For each={pageSizes}>
            {(each) => <option selected={each === pageSizes[0]}>{each}</option>}
          </For>
        </select>{" "}
        <button
          type="button"
          disabled={!pagedStore.table.getCanPreviousPage()}
          onClick={() => pagedStore.table.previousPage()}
        >
          {dataGridComponentNames.previousPage}
        </button>{" "}
        <button
          type="button"
          disabled={!pagedStore.table.getCanNextPage()}
          onClick={() => pagedStore.table.nextPage()}
        >
          {dataGridComponentNames.nextPage}
        </button>{" "}
        <button type="button" onClick={() => setStaff((before) => peopleOf(before.length + 1))}>
          {dataGridComponentNames.hire}
        </button>
      </p>
      <Readout
        label={dataGridComponentNames.page}
        value={`${pagedStore.pagination.pageIndex + 1} of ${pagedStore.table.getPageCount()}, ${pagedStore.getRowCounts().selected} of ${pagedStore.getRowCounts().total} selected`}
      />
      <DataGrid<Person> store={pagedStore} withScrollArea={false} />
    </section>
  );
}

placeOnPage(DataGridComponentSection, 137);
