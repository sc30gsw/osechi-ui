import { Button, Group, Stack } from "@osechi/core";
import { createClipboard } from "@osechi/primitives";
import { Readout } from "#/src/Readout.tsx";

const picture =
  "iVBORw0KGgoAAAANSUhEUgAAAGAAAAAwAgMAAACTeJdcAAAABlBMVEX////CQQwnPaM/AAAATUlEQVR42mNgGAW4AWNoaABWCdHQ0FCsEqGhoaEO2E3CbhYrSCIEhxVYLQGLY7MElwQjRCJgVIKCQMQdHzhjEGec40wluNMVzpQ4wgAAvvgzxOU+3v0AAAAASUVORK5CYII=";

function pictureBlob(): Blob {
  const bytes = Uint8Array.from(atob(picture), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
}

export function ClipboardExample() {
  const link = createClipboard({ timeout: 4000 });
  const image = createClipboard({ timeout: 4000 });

  return (
    <Stack gap="sm">
      <Group>
        <Button onClick={() => link.copy("https://example.com/shared")}>
          {link.copied() ? "Copied" : "Copy the link"}
        </Button>
        <Button variant="default" onClick={link.reset}>
          Clear the copy
        </Button>
      </Group>
      <Readout label="Copy error" value={link.error()?.message ?? "none"} />
      <img
        src={`data:image/png;base64,${picture}`}
        alt="A red sun on white"
        width={96}
        height={48}
        style={{ border: "1px solid currentColor", width: "96px" }}
      />
      <Group>
        <Button disabled={!image.supported()} onClick={() => image.copy(pictureBlob())}>
          {image.copied() ? "Picture copied" : "Copy the picture"}
        </Button>
      </Group>
      <Readout label="Picture error" value={image.error()?.message ?? "none"} />
      <Readout label="Copies pictures" value={image.supported() ? "yes" : "no"} />
    </Stack>
  );
}
