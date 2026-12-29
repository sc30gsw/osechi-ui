import {
  Button,
  FileInput,
  type FileInputValueProps,
  Group,
  Pill,
  Stack,
  Text,
} from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  fileInputSectionId,
  fileNames,
  menuFormId,
  photoLimit,
  photoToggles,
} from "#/src/sections/file-input-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

function PhotoPills(props: FileInputValueProps) {
  return (
    <Pill.Group>
      <For each={[props.value ?? []].flat()}>{(file) => <Pill>{file.name}</Pill>}</For>
    </Pill.Group>
  );
}

export function FileInputSection() {
  const { has, flip } = createToggles<(typeof photoToggles)[number]>([]);
  const [photos, setPhotos] = createSignal<File[]>([]);
  let forgetTheMenu = () => {};
  const [hasNewMenu, setHasNewMenu] = createSignal(false);
  const [sent, setSent] = createSignal("Nothing sent yet");
  return (
    <section id={fileInputSectionId} aria-label="FileInput">
      <h2>FileInput</h2>
      <Stack maw={360}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const receipt = new FormData(event.currentTarget).get("receipt");
            setSent(receipt instanceof File && receipt.name !== "" ? receipt.name : "No receipt");
          }}
        >
          <Stack>
            <FileInput
              rootRef={refOf("FileInput")}
              label={fileNames.receipt}
              description="One file, up to 5 MB"
              placeholder={fileNames.none}
              accept="image/*,application/pdf"
              capture="environment"
              name="receipt"
              clearable
              clearButtonProps={{ "aria-label": fileNames.removeReceipt }}
            />
            <Group>
              <Button type="submit">{fileNames.send}</Button>
              <Button type="reset" variant="default">
                {fileNames.reset}
              </Button>
            </Group>
          </Stack>
        </form>
        <Text role="status">{sent()}</Text>
        <FileInput
          label={fileNames.photos}
          placeholder={fileNames.noPhotos}
          multiple
          value={photos()}
          onChange={(next) => {
            if (next.length <= photoLimit) setPhotos(next);
          }}
          valueComponent={PhotoPills}
          clearable
          clearSectionMode={has("Clear button only") ? "clear" : "both"}
          rightSection={`${photos().length}/${photoLimit}`}
          readOnly={has("Photos sent")}
          disabled={has("Photos closed")}
          fileInputProps={{ "aria-label": "Hidden photos" }}
        />
        <form id={menuFormId} />
        <FileInput
          label={fileNames.menu}
          defaultValue={new File(["menu"], fileNames.lastMenu, { type: "text/plain" })}
          component="button"
          renderRoot={(field) => <button {...field} />}
          form={menuFormId}
          name="menu"
          resetRef={(reset) => {
            forgetTheMenu = reset;
          }}
          onChange={(next) => setHasNewMenu(next !== null)}
        />
        <Button variant="default" disabled={!hasNewMenu()} onClick={() => forgetTheMenu()}>
          {fileNames.leaveTheMenuOut}
        </Button>
      </Stack>
      <ToggleButtons names={photoToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(FileInputSection, 142);
