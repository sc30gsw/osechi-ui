import { FileSize, formatBytes } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  fileSizeAtFirst,
  fileSizeNames,
  fileSizeSectionId,
  fileSizeSettings,
} from "#/src/sections/file-size-setups.ts";

export function FileSizeSection() {
  const [bytes, setBytes] = createSignal<number>(fileSizeAtFirst.value);
  const [shown, setShown] = createSignal("");
  const given = () => fileSizeSettings.find(({ name }) => name === shown())?.given;
  const spoken = () => formatBytes(bytes(), { unitDisplay: "long", locale: "en-US" });
  return (
    <section id={fileSizeSectionId} aria-label="FileSize">
      <h2>FileSize</h2>
      <p role="status" aria-label={fileSizeNames.written}>
        <FileSize value={bytes()} locale="en-US" {...given()} />
      </p>
      <button type="button" aria-label={`Download, ${spoken()}`}>
        Download
      </button>
      <label>
        {fileSizeNames.bytes}{" "}
        <input
          type="number"
          value={bytes()}
          onInput={(event) => setBytes(event.currentTarget.valueAsNumber)}
        />
      </label>
      <div role="group" aria-label={fileSizeNames.settings}>
        <For each={fileSizeSettings}>
          {({ name }) => (
            <label>
              <input
                type="checkbox"
                checked={shown() === name}
                onChange={(event) => setShown(event.currentTarget.checked ? name : "")}
              />
              {name}
            </label>
          )}
        </For>
      </div>
    </section>
  );
}

placeOnPage(FileSizeSection, 509);
