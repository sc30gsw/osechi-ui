import type { DropzoneFullScreenProps } from "@osechi/dropzone";
import { expect, fn, mocked } from "storybook/test";
import { drag, nativeDialogs, press, withPicker } from "../../tests/support/file-events.ts";

export { nativeDialogs };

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

export type Zone = { readonly root: HTMLElement; readonly args: Partial<DropzoneFullScreenProps> };

const inputIn = (root: HTMLElement) => {
  const input = root.querySelector<HTMLInputElement>("input[type=file]");
  if (input === null) throw new Error("The dropzone renders no file input.");
  return input;
};

const pressed = (root: HTMLElement) => {
  root.click();
  press(root, "Enter");
};

const openGivenTo = ({ openRef }: Zone["args"]) => {
  const open = openRef && mocked(openRef).mock.lastCall?.[0];
  if (open === undefined) throw new Error("The dropzone gave openRef no function.");
  return open;
};

const pointerEventsOfTheContent = (root: HTMLElement) =>
  getComputedStyle(partIn(root, "osechi-Dropzone-inner")).pointerEvents;

function dragsHeardAround(root: HTMLElement): number {
  const heard = fn();
  const around = root.parentElement;
  around?.addEventListener("dragover", heard);
  drag(root, "dragover", [photo]);
  around?.removeEventListener("dragover", heard);
  return heard.mock.calls.length;
}

async function pickedThrough(root: HTMLElement) {
  const dialogs = nativeDialogs(inputIn(root));
  const picker = fn(async () => [{ kind: "file", getFile: async () => photo }]);
  await withPicker(picker, async () => {
    root.click();
    await settled();
  });
  return { picker: picker.mock.calls.length, input: dialogs.opened };
}

export const dropzoneStories = {
  TakesFiles: {
    args: { disabled: false, loading: false, onDropAny: fn() },
    play: async ({ root, args }: Zone) => {
      await dropOn(root, [photo]);
      await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([photo]);
      await expect(args.onDropAny).toHaveBeenCalledExactlyOnceWith([photo], []);
    },
  },
  LightVariant: {
    args: { variant: "light" },
    play: async ({ root }: Zone) => {
      await expect(root).toHaveAttribute("data-variant", "light");
    },
  },
  SeveralFiles: {
    args: { multiple: true, maxFiles: 2 },
    play: async ({ root, args }: Zone) => {
      await dropOn(root, [photo, pdf]);
      await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([photo, pdf]);
    },
  },
  OneFileAtATime: {
    args: { multiple: false },
    play: async ({ root, args }: Zone) => {
      await dropOn(root, [photo, pdf]);
      await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([photo]);
      await expect(args.onReject).toHaveBeenCalledOnce();
    },
  },
  CheckedByTheApp: {
    args: {
      validator: fn((file: File) =>
        file.name.startsWith("report")
          ? { code: "a-report", message: "Reports go elsewhere" }
          : null,
      ),
    },
    play: async ({ root, args }: Zone) => {
      await dropOn(root, [photo, pdf]);
      await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([photo]);
      await expect(args.onReject).toHaveBeenCalledExactlyOnceWith([
        { file: pdf, errors: [{ code: "a-report", message: "Reports go elsewhere" }] },
      ]);
    },
  },
  FilesReadByTheApp: {
    args: { getFilesFromEvent: fn(async () => [pdf]) },
    play: async ({ root, args }: Zone) => {
      await dropOn(root, [photo]);
      await expect(args.onDrop).toHaveBeenCalledExactlyOnceWith([pdf]);
    },
  },
  OpensByPressAndKey: {
    args: {
      activateOnClick: true,
      activateOnKeyboard: true,
      onFileDialogOpen: fn(),
      onFileDialogCancel: fn(),
      name: "photos",
      inputProps: { "aria-label": "Photos to add" },
    },
    play: async ({ root, args }: Zone) => {
      const input = inputIn(root);
      const dialogs = nativeDialogs(input);
      await expect(input).toHaveAttribute("name", "photos");
      await expect(input).toHaveAttribute("aria-label", "Photos to add");
      pressed(root);
      await expect(dialogs.opened).toBe(2);
      await expect(args.onFileDialogOpen).toHaveBeenCalledTimes(2);
      input.dispatchEvent(new Event("cancel"));
      await expect(args.onFileDialogCancel).toHaveBeenCalledOnce();
    },
  },
  OpensOnlyFromCode: {
    args: { activateOnClick: false, activateOnKeyboard: false, openRef: fn() },
    play: async ({ root, args }: Zone) => {
      const dialogs = nativeDialogs(inputIn(root));
      pressed(root);
      await expect(dialogs.opened).toBe(0);
      openGivenTo(args)();
      await expect(dialogs.opened).toBe(1);
    },
  },
  TellsOfDrags: {
    args: { activateOnDrag: true, onDragEnter: fn(), onDragOver: fn(), onDragLeave: fn() },
    play: async ({ root, args }: Zone) => {
      drag(root, "dragenter", [photo]);
      await expect(args.onDragEnter).toHaveBeenCalledOnce();
      drag(root, "dragover", [photo]);
      await expect(args.onDragOver).toHaveBeenCalledOnce();
      drag(root, "dragleave", [photo]);
      await expect(args.onDragLeave).toHaveBeenCalledOnce();
      await dropOn(root, [photo]);
      await expect(args.onDrop).toHaveBeenCalledOnce();
    },
  },
  TakesNoDrags: {
    args: { activateOnDrag: false },
    play: async ({ root, args }: Zone) => {
      await dropOn(root, [photo]);
      await expect(args.onDrop).not.toHaveBeenCalled();
    },
  },
  DragsReachThePage: {
    args: { dragEventsBubbling: true },
    play: async ({ root }: Zone) => {
      await expect(dragsHeardAround(root)).toBe(1);
    },
  },
  DragsStayInside: {
    args: { dragEventsBubbling: false },
    play: async ({ root }: Zone) => {
      await expect(dragsHeardAround(root)).toBe(0);
    },
  },
  KeepsThePageOnADropBeside: {
    args: { preventDropOnDocument: true },
    play: async () => {
      await expect(drag(document.body, "drop", [photo]).defaultPrevented).toBe(true);
    },
  },
  LeavesADropBesideToTheBrowser: {
    args: { preventDropOnDocument: false },
    play: async () => {
      await expect(drag(document.body, "drop", [photo]).defaultPrevented).toBe(false);
    },
  },
  OpensTheFileSystemPicker: {
    args: { useFsAccessApi: true, activateOnClick: true },
    play: async ({ root }: Zone) => {
      await expect(await pickedThrough(root)).toEqual({ picker: 1, input: 0 });
    },
  },
  OpensTheInputsDialog: {
    args: { useFsAccessApi: false, activateOnClick: true },
    play: async ({ root }: Zone) => {
      await expect(await pickedThrough(root)).toEqual({ picker: 0, input: 1 });
    },
  },
  ContentTakesPresses: {
    args: { enablePointerEvents: true },
    play: async ({ root }: Zone) => {
      await expect(pointerEventsOfTheContent(root)).toBe("auto");
    },
  },
  ContentTakesNoPresses: {
    args: { enablePointerEvents: false },
    play: async ({ root }: Zone) => {
      await expect(pointerEventsOfTheContent(root)).toBe("none");
    },
  },
} as const satisfies Record<string, { args: Zone["args"]; play: (zone: Zone) => Promise<void> }>;
