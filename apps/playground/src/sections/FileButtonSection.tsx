import { Button, FileButton, Group, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["More than one photo", "Uploads closed"] as const;

export function FileButtonSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [names, setNames] = createSignal<readonly string[]>([]);
  let forget = () => {};
  return (
    <section id="file-button" aria-label="FileButton">
      <h2>FileButton</h2>
      <Group>
        <FileButton<boolean>
          accept="image/png,image/jpeg"
          multiple={has("More than one photo")}
          disabled={has("Uploads closed")}
          resetRef={(reset) => {
            forget = reset;
          }}
          inputProps={{ "aria-label": "Photo of your box" }}
          onChange={(picked) => {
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
          }}
        >
          Remove
        </Button>
      </Group>
      <Text role="status">{names().length === 0 ? "No photo yet" : names().join(", ")}</Text>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(FileButtonSection, 71);
