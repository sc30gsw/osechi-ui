import { drag } from "../../tests/support/file-events.ts";

export { nativeDialogs } from "../../tests/support/file-events.ts";

export const photo = new File(["x"], "photo.png", { type: "image/png" });

export const pdf = new File(["x"], "report.pdf", { type: "application/pdf" });

const settled = () => new Promise((done) => setTimeout(done));

function partIn(container: ParentNode, className: string): HTMLElement {
  const found = container.querySelector<HTMLElement>(`.${className}`);
  if (found === null) throw new Error(`The story renders no .${className}.`);
  return found;
}

export const rootIn = (container: ParentNode) => partIn(container, "osechi-Dropzone-root");

export const coverOnThePage = () => partIn(document, "osechi-DropzoneFullScreen-root");

export async function afterDragging(
  container: ParentNode,
  files: readonly File[],
): Promise<() => Promise<void>> {
  const root = rootIn(container);
  drag(root, "dragenter", files);
  await settled();
  return async () => {
    drag(root, "dragleave", files);
    await settled();
  };
}

export async function dropOn(root: HTMLElement, files: readonly File[]): Promise<void> {
  drag(root, "drop", files);
  await settled();
}
