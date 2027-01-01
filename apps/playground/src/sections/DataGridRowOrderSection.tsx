import { createDataGrid, createDataGridColumnHelper, DataGrid } from "@osechi/data-grid";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dataGridRowOrderId,
  dataGridRowOrderNames,
  type Song,
  songs,
} from "#/src/sections/data-grid-row-order-setups.ts";

const songColumn = createDataGridColumnHelper<Song>();

const songColumns = songColumn.columns([
  songColumn.accessor("title", { header: "Song", size: 200 }),
  songColumn.accessor("minutes", { header: "Length", size: 90, meta: { align: "end" } }),
]);

export function DataGridRowOrderSection() {
  const [queue, setQueue] = createSignal(songs);
  const store = createDataGrid<Song>({
    data: queue,
    columns: songColumns,
    getRowId: (song) => song.id,
    onRowOrderChange: setQueue,
    withRowNumbers: true,
  });

  return (
    <section id={dataGridRowOrderId} aria-label="Data grid row order">
      <h2>Data grid row order</h2>
      <p>
        Drag a song by its handle to play it earlier or later. Alt with Up or Down moves the song
        that has focus.
      </p>
      <div role="group" aria-label={dataGridRowOrderNames.songs}>
        <DataGrid<Song> store={store} />
      </div>
    </section>
  );
}

placeOnPage(DataGridRowOrderSection, 137.7);
