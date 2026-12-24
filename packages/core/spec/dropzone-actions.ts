import type { DropzoneEntry } from "#/spec/dropzone-reference.ts";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Node, Props, Rendered } from "#/spec/format.ts";

export { drag, png } from "../../../tests/support/file-events.ts";

type Named = { readonly name: string };

const names = (files: readonly Named[]) => files.map(({ name }) => name).join("+");

const rejected = (rejections: readonly { readonly file: Named }[]) =>
  names(rejections.map(({ file }) => file));

const recorded = (calls: string[]): Props => ({
  onDropAny: (files: Named[], rejections: { file: Named }[]) =>
    calls.push(`any ${names(files)}/${rejected(rejections)}`),
  onDrop: (files: Named[]) => calls.push(`drop ${names(files)}`),
  onReject: (rejections: { file: Named }[]) => calls.push(`reject ${rejected(rejections)}`),
  onDragEnter: () => calls.push("enter"),
  onDragLeave: () => calls.push("leave"),
  onFileDialogOpen: () => calls.push("open"),
  onFileDialogCancel: () => calls.push("cancel"),
});

export const statusParts = [
  fixture("DropzoneAccept", {}, "accept"),
  fixture("DropzoneReject", {}, "reject"),
  fixture("DropzoneIdle", {}, "idle"),
];

export const dropzone = (props: Props = {}): Node<"Dropzone"> =>
  unbuilt("Dropzone", { onDrop: () => undefined, ...props }, statusParts);

export const fullScreen = (props: Props = {}): Node<"DropzoneFullScreen"> =>
  unbuilt(
    "DropzoneFullScreen",
    { onDrop: () => undefined, withinPortal: false, ...props },
    "Drop files here",
  );

export type Zone = Rendered & {
  readonly zone: HTMLElement;
  readonly input: HTMLInputElement;
  readonly calls: string[];
  readonly shown: () => string;
};

type Acted = Pick<DropzoneEntry, "id" | "says" | "about" | "decision"> & {
  readonly given?: Props;
  readonly act: (zone: Zone) => void | Promise<void>;
};

export function inputIn(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector("input");
  if (input === null) throw new Error("The Dropzone renders no input.");
  return input;
}

function actedOn(
  given: (props: Props) => Fixture,
  zoneOf: (rendered: Rendered) => HTMLElement,
): (entry: Acted) => DropzoneEntry {
  return ({ given: props = {}, act, ...entry }) => {
    const calls: string[] = [];
    return {
      ...entry,
      fixture: given({ ...recorded(calls), ...props }),
      assert: async (rendered) => {
        calls.length = 0;
        const zone = zoneOf(rendered);
        await act({
          ...rendered,
          zone,
          input: inputIn(rendered.container),
          calls,
          shown: () =>
            ["idle", "accept", "reject"]
              .filter((status) => zone.hasAttribute(`data-${status}`))
              .join("+"),
        });
      },
      status: "holds",
    };
  };
}

export const onDropzone = actedOn(dropzone, ({ root }) => root);

export const onFullScreen = actedOn(fullScreen, ({ at }) => at({ part: "dropzone" }));

export async function settledEvents(): Promise<void> {
  await new Promise((done) => setTimeout(done));
}
