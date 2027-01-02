import {
  createDataGrid,
  createDataGridColumnFilter,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridSize,
  numberFilterFn,
  numberOperators,
  selectFilterFn,
  stringOperators,
  textFilterFn,
} from "@osechi/data-grid";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { gridSizes } from "#/src/sections/data-grid-component-setups.ts";
import {
  dataGridConditionsId,
  dataGridConditionsNames,
  type Member,
  members,
} from "#/src/sections/data-grid-conditions-setups.ts";

const column = createDataGridColumnHelper<Member>();

const columns = column.columns([
  column.accessor("name", { header: "Name", filterFn: textFilterFn }),
  column.accessor("city", { header: dataGridConditionsNames.city, filterFn: selectFilterFn }),
  column.accessor("balance", {
    header: dataGridConditionsNames.owing,
    meta: { align: "end" },
    filterFn: numberFilterFn,
  }),
  column.accessor("paid", {
    header: dataGridConditionsNames.paid,
    filterFn: "equals",
    cell: ({ getValue }) => (getValue() ? "Yes" : "No"),
  }),
]);

function CityTold() {
  const city = createDataGridColumnFilter<string[]>(() => "city");
  return <span>{city.active ? `${city.label}: ${city.value?.join(" or ")}` : "Every town"}</span>;
}

export function DataGridConditionsSection() {
  const [size, setSize] = createSignal<DataGridSize>("sm");
  const [owner, setOwner] = createSignal<string | undefined>("Ada");
  const store = createDataGrid<Member>({
    data: members,
    columns,
    getRowId: (member) => member.id,
    withFaceting: true,
    get size() {
      return size();
    },
  });
  const paying = createDataGrid<Member>({
    data: members.slice(0, 2),
    columns,
    getRowId: (member) => member.id,
    tableOptions: { initialState: { columnFilters: [{ id: "paid", value: true }] } },
  });
  return (
    <section id={dataGridConditionsId} aria-label="Data grid with filter chips">
      <h2>Data grid with filter chips</h2>
      <p>Press a chip, then type a name or choose towns. The cross of a chip clears it.</p>
      <p>
        <label>
          {dataGridConditionsNames.size}{" "}
          <select onChange={(event) => setSize(event.currentTarget.value as DataGridSize)}>
            <For each={gridSizes}>
              {(each) => (
                <option value={each} selected={each === size()}>
                  {each}
                </option>
              )}
            </For>
          </select>
        </label>
      </p>
      <div role="group" aria-label={dataGridConditionsNames.grid}>
        <DataGrid<Member> store={store} withScrollArea={false}>
          <DataGrid.Toolbar>
            <DataGrid.TextFilter
              ref={refOf("DataGridTextFilter")}
              column="name"
              operators={stringOperators}
              popoverProps={{
                portalProps: { id: dataGridConditionsNames.names, reuseTargetNode: false },
              }}
            />
            <DataGrid.SelectFilter
              ref={refOf("DataGridSelectFilter")}
              column="city"
              popoverProps={{
                portalProps: { id: dataGridConditionsNames.cities, reuseTargetNode: false },
              }}
              searchable
            />
            <DataGrid.NumberFilter
              ref={refOf("DataGridNumberFilter")}
              column="balance"
              popoverProps={{
                portalProps: { id: dataGridConditionsNames.owings, reuseTargetNode: false },
              }}
            />
            <DataGrid.ToggleFilter ref={refOf("DataGridToggleFilter")} column="paid" />
            <DataGrid.ClearFilters />
          </DataGrid.Toolbar>
          <CityTold />
        </DataGrid>
      </div>
      <p>A chip alone holds what you give it, and every part of a chip takes props of its own.</p>
      <div role="group" aria-label={dataGridConditionsNames.kinds}>
        <DataGrid<Member> data={members.slice(0, 2)} columns={columns} withScrollArea={false}>
          <DataGrid.Toolbar>
            <DataGrid.FilterChip
              ref={refOf("DataGridFilterChip")}
              active={Boolean(owner())}
              clearButtonProps={{ "aria-label": "Forget the owner" }}
              controlProps={{ title: "Who owns the grid" }}
              label="Owner"
              leftSection="@"
              operator="is"
              value={owner()}
              popoverProps={{ width: 220 }}
              onClear={() => setOwner(undefined)}
            >
              <button type="button" onClick={() => setOwner("Bo")}>
                Give it to Bo
              </button>
            </DataGrid.FilterChip>
            <DataGrid.TextFilter
              column="name"
              defaultOperator="startsWith"
              label="Starts"
              placeholder="First letters"
              textInputProps={{ maxlength: 9 }}
            />
            <DataGrid.SelectFilter
              column="city"
              data={["Osaka", { value: "Leeds", label: "Leeds, England" }]}
              clearButtonProps={{ title: "Show every town" }}
              controlProps={{ title: "The town to keep" }}
              label="One town"
              leftSection={null}
              maxDisplayedValues={1}
              multiple={false}
              popoverProps={{
                portalProps: { id: dataGridConditionsNames.oneCity, reuseTargetNode: false },
              }}
              withCounts={false}
            />
            <DataGrid.NumberFilter
              column="balance"
              defaultOperator="gte"
              formatValue={(owing) => `$${owing}`}
              label="At least"
              numberInputProps={{ min: 0 }}
              operators={numberOperators.filter(({ value }) => value === "gte")}
              placeholder="In dollars"
              popoverProps={{
                portalProps: { id: dataGridConditionsNames.dollars, reuseTargetNode: false },
              }}
            />
            <DataGrid.ToggleFilter column="paid" label="Unpaid" value={false} />
            <DataGrid.ToggleFilter column="paid" disabled label="Closed" />
            <DataGrid.FilterChip
              disabled
              label="Locked"
              popoverProps={{ defaultOpened: true, withinPortal: false }}
            >
              <button type="button">Unlock</button>
            </DataGrid.FilterChip>
          </DataGrid.Toolbar>
        </DataGrid>
      </div>
      <DataGrid<Member> store={paying} withScrollArea={false}>
        <DataGrid.Toolbar>
          <DataGrid.ClearFilters ref={refOf("DataGridClearFilters")}>
            Show both members
          </DataGrid.ClearFilters>
        </DataGrid.Toolbar>
      </DataGrid>
    </section>
  );
}

placeOnPage(DataGridConditionsSection, 137.77);
