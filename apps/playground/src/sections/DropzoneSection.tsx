import { Dropzone, type FileRejection } from "@osechi/dropzone";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Images only",
  "One file at most",
  "Filled colours",
  "Loading",
  "Uploading",
  "Disabled",
  "Cover the page",
] as const;

type Toggle = (typeof toggles)[number];

const listed = (names: readonly string[]) => names.join(", ") || "none";

export function DropzoneSection() {
  const { has, flip } = createToggles<Toggle>([]);
  const [added, setAdded] = createSignal<string[]>([]);
  const [refused, setRefused] = createSignal<string[]>([]);
  const receive = (files: File[], rejections: FileRejection[]) => {
    setAdded(files.map(({ name }) => name));
    setRefused(rejections.map(({ file, errors }) => `${file.name} (${errors[0]?.message})`));
  };
  const rules = () => ({
    accept: has("Images only") ? ["image/*"] : undefined,
    maxFiles: has("One file at most") ? 1 : undefined,
  });
  return (
    <section id="dropzone" aria-label="Dropzone">
      <h2>Dropzone</h2>
      <Dropzone
        ref={refOf("Dropzone")}
        data-testid="dropzone-live"
        {...rules()}
        variant={has("Filled colours") ? "filled" : "light"}
        loading={has("Loading")}
        progress={has("Uploading") ? 40 : undefined}
        progressProps={{ "aria-label": "Upload of the files" }}
        preventDropOnDocument={false}
        disabled={has("Disabled")}
        onDrop={() => undefined}
        onDropAny={receive}
      >
        <Dropzone.Accept>Drop to add the files</Dropzone.Accept>
        <Dropzone.Reject>These files cannot be added</Dropzone.Reject>
        <Dropzone.Idle>Drag files here, or press to pick them</Dropzone.Idle>
        <Dropzone.Uploading>Uploading the files</Dropzone.Uploading>
      </Dropzone>
      <p data-testid="dropzone-added">Added: {listed(added())}</p>
      <p data-testid="dropzone-refused">Refused: {listed(refused())}</p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <Dropzone.FullScreen
        ref={refOf("DropzoneFullScreen")}
        id="dropzone-cover"
        active={has("Cover the page")}
        preventDropOnDocument={false}
        portalProps={{ reuseTargetNode: false }}
        inputProps={{ "aria-label": "Files to add anywhere" }}
        onDrop={() => undefined}
        onDropAny={receive}
      >
        Drop the files anywhere
      </Dropzone.FullScreen>
    </section>
  );
}

placeOnPage(DropzoneSection, 62);
