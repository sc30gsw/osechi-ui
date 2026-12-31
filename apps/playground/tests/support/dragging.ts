import type { Locator } from "playwright";

export interface GivenFile {
  name: string;
  type: string;
  content?: string;
}

export function drag(target: Locator, steps: readonly string[], files: readonly GivenFile[]) {
  return target.evaluate(
    (element, given) => {
      const dataTransfer = new DataTransfer();
      for (const { name, type, content = "file" } of given.files) {
        dataTransfer.items.add(new File([content], name, { type }));
      }
      const taken = given.steps.map(
        (step) =>
          !element.dispatchEvent(
            new DragEvent(step, { bubbles: true, cancelable: true, composed: true, dataTransfer }),
          ),
      );
      return taken.at(-1) ?? false;
    },
    { steps, files },
  );
}
