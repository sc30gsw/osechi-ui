import { Button, FileButton, Group, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["More than one photo", "Straight from the camera", "Uploads closed"] as const;

export function FileButtonSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [names, setNames] = createSignal<readonly string[]>([]);
  const [sent, setSent] = createSignal(false);
  let forget = () => {};
  let photoInput: HTMLInputElement | undefined;
  const send = () => {
    const form = photoInput?.form;
    if (!form) return;
    const photos = new FormData(form).getAll("photo");
    setNames(photos.flatMap((photo) => (photo instanceof File ? [photo.name] : [])));
    setSent(true);
  };
  const told = () => {
    if (names().length === 0) return "No photo yet";
    return `${sent() ? "Sent " : ""}${names().join(", ")}`;
  };
  return (
    <section id="file-button" aria-label="FileButton">
      <h2>FileButton</h2>
      <Group>
        <FileButton<boolean>
          accept="image/png,image/jpeg"
          capture={has("Straight from the camera") ? "environment" : undefined}
          form="box-photos"
          name="photo"
          ref={(input) => {
            photoInput = input;
          }}
          multiple={has("More than one photo")}
          disabled={has("Uploads closed")}
          resetRef={(reset) => {
            forget = reset;
          }}
          inputProps={{ "aria-label": "Photo of your box" }}
          onChange={(picked) => {
            setSent(false);
            const files = Array.isArray(picked) ? picked : [picked];
            setNames(files.flatMap((file) => (file === null ? [] : [file.name])));
          }}
        >
          {({ onClick }) => (
            <Button onClick={onClick} disabled={has("Uploads closed")}>
              Upload a photo of your box
            </Button>
          )}
        </FileButton>
        <Button
          variant="default"
          disabled={names().length === 0}
          onClick={() => {
            forget();
            setNames([]);
            setSent(false);
          }}
        >
          Remove the photo
        </Button>
        <form id="box-photos">
          <Button variant="default" disabled={names().length === 0} onClick={send}>
            Send
          </Button>
        </form>
      </Group>
      <Text role="status">{told()}</Text>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(FileButtonSection, 71);
