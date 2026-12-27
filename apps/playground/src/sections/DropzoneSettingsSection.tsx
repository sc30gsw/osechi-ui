import {
  Dropzone,
  ErrorCode,
  type FileError,
  type FileRejection,
  IMAGE_MIME_TYPE,
} from "@osechi/dropzone";
import { Button, Group, Image, NativeSelect, SimpleGrid, Stack } from "@osechi/core";
import { createMemo, createSignal, For, onCleanup, Show } from "solid-js";
import {
  dropzoneSettingsId,
  type FileKind,
  fileKinds,
  isFileKind,
} from "#/src/sections/dropzone-settings-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const megabyte = 1024 ** 2;

const reasonsOf = (rejections: readonly FileRejection[]) =>
  rejections.map(({ file, errors }) => `${file.name} (${errors[0]?.message})`).join(", ");

const refuseEmpty = (file: File): FileError | null =>
  file.size === 0 ? { code: ErrorCode.FileTooSmall, message: "The file is empty" } : null;

function Preview(props: { file: File }) {
  const address = createMemo(() => {
    const made = URL.createObjectURL(props.file);
    onCleanup(() => URL.revokeObjectURL(made));
    return made;
  });
  return <Image src={address()} alt={props.file.name} h={96} radius="md" fit="contain" />;
}

function PicturesDropzone() {
  const [pictures, setPictures] = createSignal<readonly File[]>([]);
  const [message, setMessage] = createSignal("No file yet");
  let openDialog: (() => void) | undefined;
  return (
    <Stack gap="sm">
      <Dropzone
        data-testid="dropzone-pictures"
        radius="lg"
        acceptColor="teal"
        rejectColor="orange"
        accept={IMAGE_MIME_TYPE}
        maxSize={5 * megabyte}
        preventDropOnDocument={false}
        name="pictures"
        inputProps={{ "aria-label": "Pictures to add" }}
        openRef={(open) => {
          openDialog = open;
        }}
        onDragEnter={() => setMessage("Files are over it")}
        onDragLeave={() => setMessage("The files left")}
        onFileDialogOpen={() => setMessage("The dialog is open")}
        onFileDialogCancel={() => setMessage("The dialog closed with no file")}
        onDrop={(files) => setPictures((shown) => [...shown, ...files])}
        onDropAny={(files) => setMessage(`Added ${files.length}`)}
        onReject={(rejections) =>
          setMessage((added) => `${added}. Refused: ${reasonsOf(rejections)}`)
        }
      >
        <Dropzone.Accept>Drop to see the pictures</Dropzone.Accept>
        <Dropzone.Reject>Only pictures can be shown</Dropzone.Reject>
        <Dropzone.Idle>Drag pictures here. Each one can be up to 5 MB</Dropzone.Idle>
      </Dropzone>
      <p data-testid="dropzone-pictures-message">{message()}</p>
      <SimpleGrid cols={{ base: 2, sm: 4 }} role="group" aria-label="Added pictures">
        <For each={pictures()}>{(file) => <Preview file={file} />}</For>
      </SimpleGrid>
      <Group>
        <Button onClick={() => openDialog?.()}>Choose pictures</Button>
        <Button variant="default" onClick={() => setPictures([])}>
          Remove the pictures
        </Button>
      </Group>
    </Stack>
  );
}

const settings = [
  "Press opens the dialog",
  "Keys open the dialog",
  "Takes drags",
  "Drags reach the page",
  "Several files at once",
  "Keeps the page on a drop beside it",
  "File system dialog",
  "Content takes presses",
  "Refuses empty files",
  "Renamed by the app",
  "Loading dots",
  "Comes with focus",
  "Covers this box only",
] as const;

type Setting = (typeof settings)[number];

function filesIn(event: Event): FileList | null | undefined {
  if (event instanceof DragEvent) return event.dataTransfer?.files;
  if (event instanceof ClipboardEvent) return event.clipboardData?.files;
  return event.target instanceof HTMLInputElement ? event.target.files : null;
}

const typesUnderway = ({ dataTransfer }: DragEvent) =>
  Array.from(dataTransfer?.items ?? []).filter(({ kind }) => kind === "file");

async function renamed(
  source: Event | readonly FileSystemFileHandle[],
): Promise<(File | DataTransferItem)[]> {
  if (source instanceof DragEvent && source.type !== "drop") return typesUnderway(source);
  const files =
    source instanceof Event
      ? Array.from(filesIn(source) ?? [])
      : await Promise.all(source.map((handle) => handle.getFile()));
  return files.map((file) => new File([file], `my-${file.name}`, file));
}

function SettingsDropzone() {
  const { has, flip } = createToggles<Setting>([
    "Press opens the dialog",
    "Keys open the dialog",
    "Takes drags",
    "Drags reach the page",
    "Several files at once",
    "Keeps the page on a drop beside it",
  ]);
  const [kind, setKind] = createSignal<FileKind>("Images");
  const [added, setAdded] = createSignal("none");
  const [refused, setRefused] = createSignal("none");
  const [heard, setHeard] = createSignal(0);
  const [held, setHeld] = createSignal(false);
  const add = (files: File[]) => setAdded(files.map(({ name }) => name).join(", "));
  const tell = (_: File[], rejections: FileRejection[]) => {
    setHeld(false);
    setRefused(reasonsOf(rejections) || "none");
  };
  return (
    <Stack gap="sm">
      <NativeSelect
        label="Files to take"
        data={Object.keys(fileKinds)}
        value={kind()}
        onChange={({ currentTarget: { value } }) => {
          if (isFileKind(value)) setKind(value);
        }}
      />
      <div
        data-testid="dropzone-around"
        style={{ position: "relative", display: "grid", "min-height": "96px" }}
        onDragEnter={() => setHeard((count) => count + 1)}
      >
        <Show when={has("Comes with focus") ? "focused" : "at rest"} keyed>
          {(start) => (
            <Dropzone
              data-testid="kind-live"
              role="group"
              aria-label="Files of one kind"
              autoFocus={start === "focused"}
              accept={fileKinds[kind()]}
              activateOnClick={has("Press opens the dialog")}
              activateOnKeyboard={has("Keys open the dialog")}
              activateOnDrag={has("Takes drags")}
              dragEventsBubbling={has("Drags reach the page")}
              multiple={has("Several files at once")}
              preventDropOnDocument={has("Keeps the page on a drop beside it")}
              useFsAccessApi={has("File system dialog")}
              enablePointerEvents={has("Content takes presses")}
              validator={has("Refuses empty files") ? refuseEmpty : undefined}
              getFilesFromEvent={has("Renamed by the app") ? renamed : undefined}
              loading={has("Loading dots")}
              loaderProps={{ type: "dots" }}
              inputProps={{ "aria-label": "Files of one kind to add" }}
              onDragOver={() => setHeld(true)}
              onDragLeave={() => setHeld(false)}
              onDrop={add}
              onDropAny={tell}
            >
              <Group>
                {kind()} go here
                <Button
                  variant="default"
                  onClick={(event) => {
                    event.stopPropagation();
                    setAdded("none");
                  }}
                >
                  Forget the files
                </Button>
              </Group>
            </Dropzone>
          )}
        </Show>
        <Dropzone.FullScreen
          id="kind-cover"
          active={has("Covers this box only")}
          withinPortal={false}
          preventDropOnDocument={false}
          zIndex={1}
          style={{ position: "absolute" }}
          accept={fileKinds[kind()]}
          multiple={has("Several files at once")}
          validator={has("Refuses empty files") ? refuseEmpty : undefined}
          getFilesFromEvent={has("Renamed by the app") ? renamed : undefined}
          inputProps={{ "aria-label": "Files to add to the box" }}
          onDrop={add}
          onDropAny={tell}
        >
          Drop the files in this box
        </Dropzone.FullScreen>
      </div>
      <p data-testid="kind-report">
        Added: {added()}. Refused: {refused()}. Drags the page heard: {heard()}. Files over it:{" "}
        {held() ? "yes" : "no"}
      </p>
      <ToggleButtons names={settings} has={has} flip={flip} />
    </Stack>
  );
}

export function DropzoneSettingsSection() {
  return (
    <section id={dropzoneSettingsId} aria-label="Dropzone settings">
      <h2>Dropzone settings</h2>
      <Stack gap="xl">
        <PicturesDropzone />
        <SettingsDropzone />
      </Stack>
    </section>
  );
}

placeOnPage(DropzoneSettingsSection, 62.5);
