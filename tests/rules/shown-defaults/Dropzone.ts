import type * as Library from "#/packages/dropzone/src/index.ts";

export const dropzoneDefaults = {
  Dropzone: {
    activateOnClick: "true",
    activateOnDrag: "true",
    activateOnKeyboard: "true",
    dragEventsBubbling: "true",
    multiple: "true",
    preventDropOnDocument: "true",
    rejectColor: '"red"',
    useFsAccessApi: "false",
    variant: '"light"',
  },
  DropzoneFullScreen: {
    activateOnClick: "false",
    active: "true",
    withinPortal: "true",
    zIndex: "9999",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
